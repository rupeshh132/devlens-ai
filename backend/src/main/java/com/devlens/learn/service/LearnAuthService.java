package com.devlens.learn.service;

import com.devlens.api.exception.ResourceNotFoundException;
import com.devlens.api.security.JwtService;
import com.devlens.api.service.OtpService;
import com.devlens.learn.dto.LearnAuthResponse;
import com.devlens.learn.dto.LearnLoginRequest;
import com.devlens.learn.dto.LearnRegisterRequest;
import com.devlens.learn.entity.LearnUser;
import com.devlens.learn.repository.LearnUserRepository;
import com.devlens.learn.security.LearnUserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class LearnAuthService {

    private final LearnUserRepository learnUserRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final OtpService otpService;

    public LearnAuthResponse register(LearnRegisterRequest request) {
        String cleanEmail = request.getEmail() != null ? request.getEmail().trim().toLowerCase() : "";
        if (learnUserRepository.existsByEmail(cleanEmail)) {
            throw new com.devlens.api.exception.DuplicateResourceException("Email already registered in Learn platform. Please sign in instead.");
        }

        LearnUser user = new LearnUser();
        user.setEmail(cleanEmail);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setFullName(request.getFullName() != null ? request.getFullName().trim() : null);
        String cleanPhone = request.getPhone() != null && !request.getPhone().trim().isEmpty() ? request.getPhone().trim() : null;
        user.setPhone(cleanPhone);
        user.setExamGoal(request.getExamGoal());
        user.setTargetExamDate(request.getTargetExamDate());
        user.setLastLogin(LocalDateTime.now());

        if (request.getReferralCode() != null && !request.getReferralCode().trim().isEmpty()) {
            Optional<LearnUser> referrer = learnUserRepository.findByReferralCodeIgnoreCase(request.getReferralCode().trim());
            if (referrer.isPresent()) {
                user.setReferredBy(referrer.get().getId());
            }
        }

        LearnUser savedUser = learnUserRepository.save(user);

        return buildAuthResponse(savedUser);
    }

    public LearnAuthResponse login(LearnLoginRequest request) {
        String cleanEmail = request.getEmail() != null ? request.getEmail().trim().toLowerCase() : "";
        LearnUser user = learnUserRepository.findByEmailAndIsActiveTrue(cleanEmail)
                .orElseThrow(() -> new org.springframework.security.authentication.BadCredentialsException("Invalid email or password"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new org.springframework.security.authentication.BadCredentialsException("Invalid email or password");
        }

        user.setLastLogin(LocalDateTime.now());
        learnUserRepository.save(user);

        return buildAuthResponse(user);
    }

    @Transactional
    public void requestPasswordResetOtp(String rawEmail) {
        String cleanEmail = rawEmail != null ? rawEmail.trim().toLowerCase() : "";
        if (cleanEmail.isBlank() || !cleanEmail.contains("@")) {
            throw new IllegalArgumentException("Please enter a valid email address.");
        }
        learnUserRepository.findByEmailAndIsActiveTrue(cleanEmail).ifPresent(user -> {
            otpService.generateAndSendPasswordResetOtp(user.getEmail());
        });
    }

    @Transactional
    public void resetPasswordWithOtp(String rawEmail, String otp, String newPassword) {
        String cleanEmail = rawEmail != null ? rawEmail.trim().toLowerCase() : "";
        if (cleanEmail.isBlank() || !cleanEmail.contains("@")) {
            throw new IllegalArgumentException("Please enter a valid email address.");
        }
        if (newPassword == null || newPassword.length() < 6) {
            throw new IllegalArgumentException("Password must be at least 6 characters long.");
        }
        if (!otpService.verifyOtp(cleanEmail, otp)) {
            throw new IllegalArgumentException("Invalid or expired OTP code.");
        }

        LearnUser user = learnUserRepository.findByEmailAndIsActiveTrue(cleanEmail)
                .orElseThrow(() -> new ResourceNotFoundException("No active student account found for that email."));

        user.setPasswordHash(passwordEncoder.encode(newPassword));
        user.setActiveJwtId(null);
        learnUserRepository.save(user);
    }

    @Transactional
    public LearnUser loginOrRegisterWithOAuth(
            String email,
            String fullName,
            String examGoal,
            String referralCode
    ) {
        String cleanEmail = email != null ? email.trim().toLowerCase() : "";
        if (cleanEmail.isBlank()) {
            throw new IllegalArgumentException("Email is required for Google Learn sign-in.");
        }

        Optional<LearnUser> existingActive = learnUserRepository.findByEmailAndIsActiveTrue(cleanEmail);
        if (existingActive.isPresent()) {
            LearnUser user = existingActive.get();
            if ((user.getFullName() == null || user.getFullName().isBlank()) && fullName != null && !fullName.isBlank()) {
                user.setFullName(fullName.trim());
            }
            if ((user.getExamGoal() == null || user.getExamGoal().isBlank()) && examGoal != null && !examGoal.isBlank()) {
                user.setExamGoal(examGoal.trim());
            }
            user.setLastLogin(LocalDateTime.now());
            return learnUserRepository.saveAndFlush(user);
        }

        if (learnUserRepository.existsByEmail(cleanEmail)) {
            throw new IllegalStateException("This student account has been deactivated.");
        }

        LearnUser newUser = new LearnUser();
        newUser.setEmail(cleanEmail);
        newUser.setPasswordHash(passwordEncoder.encode(UUID.randomUUID().toString()));
        newUser.setFullName(fullName != null && !fullName.isBlank() ? fullName.trim() : cleanEmail.split("@")[0]);
        newUser.setExamGoal(examGoal != null && !examGoal.isBlank() ? examGoal.trim() : "Class 10");
        newUser.setActive(true);
        newUser.setLastLogin(LocalDateTime.now());

        if (referralCode != null && !referralCode.isBlank()) {
            learnUserRepository.findByReferralCodeIgnoreCase(referralCode.trim())
                    .ifPresent(referrer -> newUser.setReferredBy(referrer.getId()));
        }

        return learnUserRepository.saveAndFlush(newUser);
    }

    @Transactional
    public LearnAuthResponse completeOAuthLogin(UUID userId) {
        LearnUser user = learnUserRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Learn user not found"));
        if (!user.isActive()) {
            throw new IllegalStateException("Student account has been deactivated.");
        }
        user.setLastLogin(LocalDateTime.now());
        learnUserRepository.save(user);
        return buildAuthResponse(user);
    }

    @Transactional(readOnly = true)
    public LearnAuthResponse getStudentSummaryById(UUID userId) {
        LearnUser user = learnUserRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Learn user not found"));
        return LearnAuthResponse.builder()
                .email(user.getEmail())
                .fullName(user.getFullName())
                .subscriptionPlan(user.isPaidUser() ? user.getSubscriptionPlan() : "FREE")
                .isPaidUser(user.isPaidUser())
                .subscribedUntil(user.getSubscribedUntil())
                .examGoal(user.getExamGoal())
                .build();
    }

    public void clearActiveJwt(String email) {
        learnUserRepository.findByEmailAndIsActiveTrue(email).ifPresent(user -> {
            user.setActiveJwtId(null);
            learnUserRepository.save(user);
        });
    }

    private LearnAuthResponse buildAuthResponse(LearnUser user) {
        LearnUserPrincipal principal = LearnUserPrincipal.create(user);

        java.util.Map<String, Object> claims = new java.util.HashMap<>();
        claims.put("role", "LEARN_USER");

        String token = jwtService.generateToken(claims, principal);

        String jti = jwtService.extractJti(token);
        user.setActiveJwtId(jti);
        learnUserRepository.save(user);

        return LearnAuthResponse.builder()
                .token(token)
                .email(user.getEmail())
                .fullName(user.getFullName())
                .subscriptionPlan(user.isPaidUser() ? user.getSubscriptionPlan() : "FREE")
                .isPaidUser(user.isPaidUser())
                .subscribedUntil(user.getSubscribedUntil())
                .examGoal(user.getExamGoal())
                .build();
    }
}
