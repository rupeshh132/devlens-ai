package com.devlens.api.security;

import com.devlens.api.dto.AuthResponse;
import com.devlens.api.entity.RefreshToken;
import com.devlens.api.entity.User;
import com.devlens.api.exception.ResourceNotFoundException;
import com.devlens.api.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseCookie;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AuthenticationService {

    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;
    private final RefreshTokenService refreshTokenService;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final com.devlens.api.repository.PasswordResetTokenRepository passwordResetTokenRepository;
    private final com.devlens.api.service.MailService mailService;

    @Transactional
    public AuthResponse register(String fullName, String email, String password, String deviceId) {
        if (userRepository.existsByEmailAndStatusNot(email, com.devlens.api.entity.UserStatus.DELETED)) {
            throw new IllegalArgumentException("Email already in use");
        }

        String firstName = fullName.trim();
        String lastName = " ";
        int spaceIdx = firstName.indexOf(' ');
        if (spaceIdx > 0) {
            lastName = firstName.substring(spaceIdx + 1).trim();
            firstName = firstName.substring(0, spaceIdx).trim();
            if (lastName.isEmpty()) {
                lastName = " ";
            }
        }

        User user = User.builder()
                .firstName(firstName)
                .lastName(lastName)
                .email(email)
                .password(passwordEncoder.encode(password))
                .role(com.devlens.api.entity.UserRole.USER)
                .status(com.devlens.api.entity.UserStatus.ACTIVE)
                .build();
        
        user = userRepository.save(user);

        UserPrincipal userPrincipal = UserPrincipal.create(user);
        String accessToken = jwtService.generateToken(userPrincipal);
        String jti = jwtService.extractJti(accessToken);
        user.setActiveJwtId(jti);
        userRepository.save(user);
        
        RefreshToken refreshToken = refreshTokenService.createOrUpdateRefreshToken(user, deviceId);

        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken.getToken())
                .build();
    }

    public AuthResponse login(String email, String password, String deviceId) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(email, password)
        );
        UserPrincipal userPrincipal = (UserPrincipal) authentication.getPrincipal();
        
        User user = userRepository.findById(userPrincipal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        String accessToken = jwtService.generateToken(userPrincipal);
        String jti = jwtService.extractJti(accessToken);
        user.setActiveJwtId(jti);
        userRepository.save(user);
        
        // Single active refresh token per device - handled internally by createOrUpdateRefreshToken
        RefreshToken refreshToken = refreshTokenService.createOrUpdateRefreshToken(user, deviceId);

        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken.getToken())
                .build();
    }

    public AuthResponse loginWithOAuth(UserPrincipal userPrincipal, String deviceId) {
        User user = userRepository.findById(userPrincipal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        String accessToken = jwtService.generateToken(userPrincipal);
        String jti = jwtService.extractJti(accessToken);
        user.setActiveJwtId(jti);
        userRepository.save(user);
        
        RefreshToken refreshToken = refreshTokenService.createOrUpdateRefreshToken(user, deviceId);

        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken.getToken())
                .build();
    }

    public AuthResponse refreshToken(String requestRefreshToken, String deviceId) {
        return refreshTokenService.findByToken(requestRefreshToken)
                .map(refreshTokenService::verifyExpiration)
                .map(RefreshToken::getUser)
                .map(user -> {
                    // Refresh token rotation
                    RefreshToken newRefreshToken = refreshTokenService.createOrUpdateRefreshToken(user, deviceId);
                    
                    UserPrincipal userPrincipal = UserPrincipal.create(user);
                    String accessToken = jwtService.generateToken(userPrincipal);
                    String jti = jwtService.extractJti(accessToken);
                    user.setActiveJwtId(jti);
                    userRepository.save(user);
                    
                    return AuthResponse.builder()
                            .accessToken(accessToken)
                            .refreshToken(newRefreshToken.getToken())
                            .build();
                })
                .orElseThrow(() -> new RuntimeException("Refresh token is not in database!"));
    }

    public void logout(String refreshToken) {
        refreshTokenService.deleteByToken(refreshToken);
    }
    
    @Transactional
    public void clearActiveJwt(String email) {
        userRepository.findByEmailAndStatusNot(email, com.devlens.api.entity.UserStatus.DELETED).ifPresent(user -> {
            user.setActiveJwtId(null);
            userRepository.save(user);
        });
    }
    
    public void revokeAllUserTokens(UUID userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        refreshTokenService.deleteByUser(user);
    }

    public ResponseCookie createHttpOnlyCookie(String token) {
        return ResponseCookie.from("refresh_token", token)
                .httpOnly(true)
                .secure(true)
                .path("/")
                .maxAge(7 * 24 * 60 * 60) // 7 days
                .sameSite("None")
                .build();
    }

    public ResponseCookie clearHttpOnlyCookie() {
        return ResponseCookie.from("refresh_token", "")
                .httpOnly(true)
                .secure(true)
                .path("/")
                .maxAge(0)
                .sameSite("Strict")
                .build();
    }

    @Transactional
    public void forgotPassword(String email) {
        String cleanEmail = email != null ? email.trim().toLowerCase() : "";
        if (cleanEmail.isBlank()) {
            return;
        }
        userRepository.findByEmailAndStatusNot(cleanEmail, com.devlens.api.entity.UserStatus.DELETED).ifPresent(user -> {
            passwordResetTokenRepository.deleteByUser(user);
            passwordResetTokenRepository.flush();

            com.devlens.api.entity.PasswordResetToken resetToken = new com.devlens.api.entity.PasswordResetToken();
            resetToken.setUser(user);
            resetToken.setToken(java.util.UUID.randomUUID().toString());
            resetToken.setExpiryDate(java.time.LocalDateTime.now().plusHours(1));
            passwordResetTokenRepository.save(resetToken);

            mailService.sendPasswordResetEmail(user.getEmail(), resetToken.getToken());
        });
    }

    @Transactional
    public void resetPassword(String token, String newPassword) {
        String cleanToken = token != null ? token.trim() : "";
        if (cleanToken.isBlank()) {
            throw new IllegalArgumentException("Invalid or missing reset token");
        }
        com.devlens.api.entity.PasswordResetToken resetToken = passwordResetTokenRepository.findByToken(cleanToken)
                .orElseThrow(() -> new IllegalArgumentException("Invalid or expired reset link. Please request a new one."));

        if (resetToken.isExpired()) {
            passwordResetTokenRepository.delete(resetToken);
            throw new IllegalArgumentException("Reset link has expired. Please request a new one.");
        }

        User user = resetToken.getUser();
        user.setPassword(passwordEncoder.encode(newPassword));
        user.setActiveJwtId(null);
        userRepository.save(user);
        refreshTokenService.deleteByUser(user);
        passwordResetTokenRepository.delete(resetToken);
    }
}
