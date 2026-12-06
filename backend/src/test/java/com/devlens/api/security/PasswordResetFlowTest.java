package com.devlens.api.security;

import com.devlens.api.entity.PasswordResetToken;
import com.devlens.api.entity.User;
import com.devlens.api.entity.UserStatus;
import com.devlens.api.repository.PasswordResetTokenRepository;
import com.devlens.api.repository.UserRepository;
import com.devlens.api.service.MailService;
import com.devlens.api.service.OtpService;
import com.devlens.learn.entity.LearnUser;
import com.devlens.learn.repository.LearnUserRepository;
import com.devlens.learn.service.LearnAuthService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PasswordResetFlowTest {

    @Mock private AuthenticationManager authenticationManager;
    @Mock private JwtService jwtService;
    @Mock private RefreshTokenService refreshTokenService;
    @Mock private UserRepository userRepository;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private PasswordResetTokenRepository passwordResetTokenRepository;
    @Mock private MailService mailService;
    @Mock private LearnUserRepository learnUserRepository;
    @Mock private OtpService otpService;

    @Test
    void developerForgotPasswordNormalizesEmailFlushesDeleteAndEmailsToken() {
        User user = User.builder()
                .id(UUID.randomUUID())
                .email("dev@example.com")
                .firstName("Dev")
                .lastName("User")
                .status(UserStatus.ACTIVE)
                .build();

        when(userRepository.findByEmailAndStatusNot("dev@example.com", UserStatus.DELETED))
                .thenReturn(Optional.of(user));

        AuthenticationService authService = new AuthenticationService(
                authenticationManager,
                jwtService,
                refreshTokenService,
                userRepository,
                passwordEncoder,
                passwordResetTokenRepository,
                mailService
        );

        authService.forgotPassword("  Dev@Example.com  ");

        InOrder order = inOrder(passwordResetTokenRepository, mailService);
        order.verify(passwordResetTokenRepository).deleteByUser(user);
        order.verify(passwordResetTokenRepository).flush();
        order.verify(passwordResetTokenRepository).save(any(PasswordResetToken.class));
        order.verify(mailService).sendPasswordResetEmail(eq("dev@example.com"), anyString());
    }

    @Test
    void developerResetPasswordUpdatesPasswordAndRevokesSessions() {
        User user = User.builder()
                .id(UUID.randomUUID())
                .email("dev@example.com")
                .activeJwtId("old-jti")
                .status(UserStatus.ACTIVE)
                .build();

        PasswordResetToken resetToken = new PasswordResetToken();
        resetToken.setToken("valid-token-123");
        resetToken.setUser(user);
        resetToken.setExpiryDate(LocalDateTime.now().plusMinutes(30));

        when(passwordResetTokenRepository.findByToken("valid-token-123"))
                .thenReturn(Optional.of(resetToken));
        when(passwordEncoder.encode("StrongPass!1")).thenReturn("hashed-pw");

        AuthenticationService authService = new AuthenticationService(
                authenticationManager,
                jwtService,
                refreshTokenService,
                userRepository,
                passwordEncoder,
                passwordResetTokenRepository,
                mailService
        );

        authService.resetPassword("valid-token-123", "StrongPass!1");

        assertEquals("hashed-pw", user.getPassword());
        assertNull(user.getActiveJwtId());
        verify(userRepository).save(user);
        verify(refreshTokenService).deleteByUser(user);
        verify(passwordResetTokenRepository).delete(resetToken);
    }

    @Test
    void developerResetPasswordRejectsExpiredToken() {
        PasswordResetToken expired = new PasswordResetToken();
        expired.setToken("expired-token");
        expired.setExpiryDate(LocalDateTime.now().minusMinutes(5));

        when(passwordResetTokenRepository.findByToken("expired-token"))
                .thenReturn(Optional.of(expired));

        AuthenticationService authService = new AuthenticationService(
                authenticationManager,
                jwtService,
                refreshTokenService,
                userRepository,
                passwordEncoder,
                passwordResetTokenRepository,
                mailService
        );

        assertThrows(IllegalArgumentException.class,
                () -> authService.resetPassword("expired-token", "StrongPass!1"));
        verify(passwordResetTokenRepository).delete(expired);
        verify(userRepository, never()).save(any());
    }

    @Test
    void studentForgotAndResetPasswordUsesOtpSafely() {
        LearnUser student = new LearnUser();
        student.setId(UUID.randomUUID());
        student.setEmail("student@gmail.com");
        student.setPasswordHash("old-hash");
        student.setActiveJwtId("old-learn-jti");
        student.setActive(true);

        when(learnUserRepository.findByEmailAndIsActiveTrue("student@gmail.com"))
                .thenReturn(Optional.of(student));
        when(learnUserRepository.findByEmailAndIsActiveTrue("unknown@gmail.com"))
                .thenReturn(Optional.empty());
        when(otpService.verifyOtp("student@gmail.com", "482910")).thenReturn(true);
        when(passwordEncoder.encode("newPass123")).thenReturn("new-hash");

        LearnAuthService learnAuthService = new LearnAuthService(
                learnUserRepository,
                passwordEncoder,
                jwtService,
                otpService
        );

        learnAuthService.requestPasswordResetOtp("unknown@gmail.com");
        verify(otpService, never()).generateAndSendPasswordResetOtp("unknown@gmail.com");

        learnAuthService.requestPasswordResetOtp("  Student@Gmail.com ");
        verify(otpService).generateAndSendPasswordResetOtp("student@gmail.com");

        learnAuthService.resetPasswordWithOtp("student@gmail.com", "482910", "newPass123");
        assertEquals("new-hash", student.getPasswordHash());
        assertNull(student.getActiveJwtId());
        verify(learnUserRepository).save(student);
    }
}
