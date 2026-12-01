package com.devlens.api.service;

import com.devlens.api.entity.OtpVerification;
import com.devlens.api.repository.OtpVerificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.Random;

import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Slf4j
public class OtpService {

    private final OtpVerificationRepository otpRepository;
    private final MailService mailService;
    private final Random random = new Random();

    @Transactional
    public String generateAndSendOtp(String email) {
        String cleanEmail = email != null ? email.trim().toLowerCase() : "";
        if (cleanEmail.isBlank() || !cleanEmail.contains("@")) {
            throw new IllegalArgumentException("Please enter a valid email address.");
        }
        // Generate a 6-digit OTP
        String otp = String.format("%06d", random.nextInt(1_000_000));
        
        // Remove existing OTPs for this email to prevent spam
        otpRepository.deleteByEmail(cleanEmail);
        
        OtpVerification verification = OtpVerification.builder()
                .email(cleanEmail)
                .otpCode(otp)
                .expiresAt(LocalDateTime.now().plusMinutes(10))
                .build();
                
        otpRepository.save(verification);
        
        // Log OTP in dev logs for local debugging
        log.info("Generated 6-digit verification OTP for {}", cleanEmail);
        log.debug("[DEV OTP CODE] Email: {}, OTP: {}", cleanEmail, otp);

        // Deliver OTP via MailService (surfaces real SMTP failures instead of falsely reporting success)
        mailService.sendOtpEmail(cleanEmail, otp);

        return otp;
    }

    public boolean verifyOtp(String email, String otp) {
        String cleanEmail = email != null ? email.trim().toLowerCase() : "";
        String cleanOtp = otp != null ? otp.trim() : "";
        Optional<OtpVerification> verificationOpt = otpRepository.findTopByEmailOrderByCreatedAtDesc(cleanEmail);
        
        if (verificationOpt.isPresent()) {
            OtpVerification verification = verificationOpt.get();
            if (!verification.isExpired() && verification.getOtpCode().equals(cleanOtp)) {
                otpRepository.deleteByEmail(cleanEmail); // OTP is single-use
                return true;
            }
        }
        return false;
    }
}
