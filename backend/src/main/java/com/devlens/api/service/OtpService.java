package com.devlens.api.service;

import com.devlens.api.entity.OtpVerification;
import com.devlens.api.repository.OtpVerificationRepository;
import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.Optional;
import java.util.Random;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executor;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.concurrent.atomic.AtomicLong;

@Service
@RequiredArgsConstructor
@Slf4j
public class OtpService {

    private static final ZoneId IST = ZoneId.of("Asia/Kolkata");

    private final OtpVerificationRepository otpRepository;
    private final MailService mailService;
    private final Random random = new Random();

    @Autowired(required = false)
    private OtpCleanupService otpCleanupService;

    @Autowired(required = false)
    @Qualifier("otpCleanupExecutor")
    private Executor otpCleanupExecutor;

    @Value("${app.otp.global-daily-cap:90}")
    private int globalDailyCap = 90;

    @Value("${app.otp.ip-cap-enforce:false}")
    private boolean ipCapEnforce = false;

    private final Cache<String, Boolean> emailCooldown = Caffeine.newBuilder().maximumSize(20_000).expireAfterWrite(Duration.ofSeconds(60)).build();
    private final Cache<String, AtomicInteger> verifyFailures = Caffeine.newBuilder().maximumSize(20_000).expireAfterWrite(Duration.ofMinutes(15)).build();
    private static final long CLEANUP_INTERVAL_MS = Duration.ofHours(1).toMillis();
    private final AtomicLong lastCleanupEpochMs = new AtomicLong(0L);

    @Transactional
    public String generateAndSendOtp(String email) {
        return createAndSendOtp(email, false, "unknown");
    }

    @Transactional
    public String generateAndSendOtp(String email, String clientIp) {
        return createAndSendOtp(email, false, clientIp);
    }

    @Transactional
    public String generateAndSendPasswordResetOtp(String email) {
        return createAndSendOtp(email, true, "unknown");
    }

    @Transactional
    public String generateAndSendPasswordResetOtp(String email, String clientIp) {
        return createAndSendOtp(email, true, clientIp);
    }

    private String createAndSendOtp(String email, boolean isPasswordReset, String clientIp) {
        String cleanEmail = email != null ? email.trim().toLowerCase() : "";
        if (cleanEmail.isBlank() || !cleanEmail.contains("@")) {
            throw new IllegalArgumentException("Please enter a valid email address.");
        }
        triggerOpportunisticCleanup();
        String safeIp = (clientIp != null && !clientIp.isBlank()) ? clientIp.trim() : "unknown";

        LocalDate todayIst = LocalDate.now(IST);
        ZoneId sysZone = ZoneId.systemDefault();
        LocalDateTime istDayStart = ZonedDateTime.of(todayIst, LocalTime.MIDNIGHT, IST).withZoneSameInstant(sysZone).toLocalDateTime();
        LocalDateTime istDayEnd = ZonedDateTime.of(todayIst.plusDays(1), LocalTime.MIDNIGHT, IST).withZoneSameInstant(sysZone).toLocalDateTime();

        if (emailCooldown.getIfPresent(cleanEmail) != null) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Please wait 60 seconds before requesting another OTP.");
        }
        if (otpRepository.countByEmailAndCreatedAtBetween(cleanEmail, istDayStart, istDayEnd) >= 5) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Daily OTP limit reached for this email.");
        }
        if (!"unknown".equals(safeIp)) {
            long ipCount = otpRepository.countByClientIpAndCreatedAtBetween(safeIp, istDayStart, istDayEnd);
            if (ipCount >= 40) {
                if (ipCapEnforce) {
                    throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many OTP requests from this network today.");
                }
                log.warn("[OTP_IP_CAP_WOULD_BLOCK] ip={} email={} count={} limit=40", safeIp, cleanEmail, ipCount);
            }
        }
        if (otpRepository.countByCreatedAtBetween(istDayStart, istDayEnd) >= globalDailyCap) {
            log.error("[OTP_GLOBAL_CAP] Global daily OTP cap ({}) exceeded", globalDailyCap);
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "OTP service temporarily busy. Please try again later.");
        }

        emailCooldown.put(cleanEmail, Boolean.TRUE);
        String otp = String.format("%06d", random.nextInt(1_000_000));

        OtpVerification verification = OtpVerification.builder()
                .email(cleanEmail)
                .otpCode(otp)
                .clientIp(safeIp)
                .consumed(false)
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
        AtomicInteger failures = verifyFailures.get(cleanEmail, k -> new AtomicInteger(0));
        if (failures.get() >= 5) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "Too many failed OTP attempts. Please request a new OTP after 15 minutes.");
        }
        Optional<OtpVerification> verificationOpt = otpRepository
                .findTopByEmailAndOtpCodeAndConsumedFalseOrderByCreatedAtDesc(cleanEmail, cleanOtp);

        if (verificationOpt.isEmpty()) {
            verificationOpt = otpRepository.findTopByEmailAndConsumedFalseOrderByCreatedAtDesc(cleanEmail)
                    .filter(v -> cleanOtp.equals(v.getOtpCode()));
        }

        if (verificationOpt.isPresent()) {
            OtpVerification verification = verificationOpt.get();
            if (!verification.isExpired()) {
                verifyFailures.invalidate(cleanEmail);
                otpRepository.markConsumedByEmail(cleanEmail);
                otpRepository.flush();
                return true;
            }
        }
        if (failures.incrementAndGet() >= 5) {
            otpRepository.markConsumedByEmail(cleanEmail);
            otpRepository.flush();
        }
        return false;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void cleanupOnStartup() {
        try {
            triggerOpportunisticCleanup();
        } catch (Exception ex) {
            log.warn("[OTP_CLEANUP] Startup cleanup skipped: {}", ex.getMessage());
        }
    }

    public CompletableFuture<Void> triggerOpportunisticCleanup() {
        long nowMs = System.currentTimeMillis();
        long prev = lastCleanupEpochMs.get();
        if (nowMs - prev >= CLEANUP_INTERVAL_MS && lastCleanupEpochMs.compareAndSet(prev, nowMs)) {
            if (otpCleanupService != null && otpCleanupExecutor != null) {
                try {
                    return CompletableFuture.runAsync(() -> {
                        try {
                            otpCleanupService.runCleanup();
                        } catch (Exception ex) {
                            log.warn("[OTP_CLEANUP] Async cleanup failed (non-blocking): {}", ex.getMessage());
                        }
                    }, otpCleanupExecutor);
                } catch (Exception ex) {
                    log.warn("[OTP_CLEANUP] Cleanup dispatch skipped (executor saturated/rejected): {}", ex.getMessage());
                }
            }
        }
        return CompletableFuture.completedFuture(null);
    }

    @Scheduled(cron = "0 15 3 * * *", zone = "Asia/Kolkata")
    public void cleanupExpiredAndScrubOldIps() {
        lastCleanupEpochMs.set(System.currentTimeMillis());
        if (otpCleanupService != null) {
            otpCleanupService.runCleanup();
        }
    }
}
