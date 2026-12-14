package com.devlens.api.service;

import com.devlens.api.repository.OtpVerificationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Slf4j
public class OtpCleanupService {

    private final OtpVerificationRepository otpRepository;

    @Transactional
    public void runCleanup() {
        try {
            LocalDateTime now = LocalDateTime.now();
            LocalDateTime cutoff = now.minusHours(48);
            int scrubbed = otpRepository.scrubClientIpOlderThan(cutoff);
            int deleted = otpRepository.deleteOldConsumedOrExpired(cutoff, now);
            if (scrubbed > 0 || deleted > 0) {
                log.info("[OTP_CLEANUP] Scrubbed client_ip on {} rows and deleted {} old consumed/expired OTP rows (>48h)", scrubbed, deleted);
            }
        } catch (Exception ex) {
            log.warn("[OTP_CLEANUP] Non-blocking cleanup failed: {}", ex.getMessage());
        }
    }
}
