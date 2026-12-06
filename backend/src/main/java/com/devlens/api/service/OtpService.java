package com.devlens.api.service;

import com.devlens.api.entity.OtpVerification;
import com.devlens.api.repository.OtpVerificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.Random;

@Service
@RequiredArgsConstructor
@Slf4j
public class OtpService {

    private final OtpVerificationRepository otpRepository;
    private final MailService mailService;
    private final Random random = new Random();

    @Transactional
    public String generateAndSendOtp(String email) {
        return createAndSendOtp(email, false);
    }

    @Transactional
    public String generateAndSendPasswordResetOtp(String email) {
        return createAndSendOtp(email, true);
    }

    private String createAndSendOtp(String email, boolean isPasswordReset) {
        String cleanEmail = email != null ? email.trim().toLowerCase() : "";
        if (cleanEmail.isBlank() || !cleanEmail.contains("@")) {
            throw new IllegalArgumentException("Please enter a valid email address.");
        }
        String otp = String.format("%06d", random.nextInt(1_000_000));

        // Save new OTP without immediately invalidating an in-flight OTP from a few seconds earlier;
        // verifyOtp() checks expiration per code and clears all OTPs for the email upon first successful use.
        OtpVerification verification = OtpVerification.builder()
                .email(cleanEmail)
                .otpCode(otp)
                .expiresAt(LocalDateTime.now().plusMinutes(10))
                .build();

        otpRepository.saveAndFlush(verification);

        log.info("Generated 6-digit {} OTP for {}", isPasswordReset ? "password reset" : "verification", cleanEmail);

        if (isPasswordReset) {
            mailService.sendStudentPasswordResetOtpEmail(cleanEmail, otp);
        } else {
            mailService.sendOtpEmail(cleanEmail, otp);
        }

        return otp;
    }

    @Transactional
    public boolean verifyOtp(String email, String otp) {
        String cleanEmail = email != null ? email.trim().toLowerCase() : "";
        String cleanOtp = otp != null ? otp.trim() : "";
        if (cleanEmail.isBlank() || cleanOtp.isBlank()) {
            return false;
        }
        Optional<OtpVerification> verificationOpt = otpRepository
                .findTopByEmailAndOtpCodeOrderByCreatedAtDesc(cleanEmail, cleanOtp);

        if (verificationOpt.isEmpty()) {
            verificationOpt = otpRepository.findTopByEmailOrderByCreatedAtDesc(cleanEmail)
                    .filter(v -> cleanOtp.equals(v.getOtpCode()));
        }

        if (verificationOpt.isPresent()) {
            OtpVerification verification = verificationOpt.get();
            if (!verification.isExpired()) {
                otpRepository.deleteByEmail(cleanEmail); // Single-use across all codes for this email
                otpRepository.flush();
                return true;
            }
        }
        return false;
    }
}
