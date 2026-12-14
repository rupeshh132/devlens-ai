package com.devlens.api.security;

import com.devlens.api.entity.OtpVerification;
import com.devlens.api.repository.OtpVerificationRepository;
import com.devlens.api.service.MailService;
import com.devlens.api.service.OtpService;
import com.devlens.learn.entity.*;
import com.devlens.learn.repository.*;
import com.devlens.learn.security.LearnUserPrincipal;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.FilterChain;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doNothing;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class Batch5AndPhase2ProofTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private LearnUserRepository learnUserRepository;
    @Autowired private LearnPyqPaperRepository paperRepository;
    @Autowired private LearnPyqQuestionRepository pyqQuestionRepository;
    @Autowired private LearnDailyChallengeRepository dailyChallengeRepository;
    @Autowired private LearnDailyChallengeClaimRepository claimRepository;
    @Autowired private OtpService otpService;
    @Autowired private OtpVerificationRepository otpVerificationRepository;
    @Autowired private TurnstileService turnstileService;
    @Autowired private org.springframework.jdbc.core.JdbcTemplate jdbcTemplate;

    @MockBean private JavaMailSender javaMailSender;
    @MockBean private MailService mailService;

    private LearnUser student1;
    private LearnUser student2;

    @BeforeEach
    void setUp() {
        claimRepository.deleteAll();
        dailyChallengeRepository.deleteAll();
        pyqQuestionRepository.deleteAll();
        paperRepository.deleteAll();
        jdbcTemplate.update("DELETE FROM learn_xp_logs WHERE user_id IN (SELECT id FROM learn_users WHERE email IN ('s1@test.com', 's2@test.com'))");
        jdbcTemplate.update("DELETE FROM learn_study_sessions WHERE user_id IN (SELECT id FROM learn_users WHERE email IN ('s1@test.com', 's2@test.com'))");
        jdbcTemplate.update("DELETE FROM learn_users WHERE email IN ('s1@test.com', 's2@test.com')");

        doNothing().when(mailService).sendOtpEmail(anyString(), anyString());

        student1 = new LearnUser();
        student1.setEmail("s1@test.com");
        student1.setPasswordHash("hash");
        student1.setFullName("Student One");
        student1 = learnUserRepository.save(student1);

        student2 = new LearnUser();
        student2.setEmail("s2@test.com");
        student2.setPasswordHash("hash");
        student2.setFullName("Student Two");
        student2 = learnUserRepository.save(student2);

        LearnPyqPaper freePaper = new LearnPyqPaper();
        freePaper.setTitle("Free Daily Paper");
        freePaper.setTargetClass("Class 12");
        freePaper.setSubject("Physics");
        freePaper.setYear(2024);
        freePaper.setFree(true);
        freePaper = paperRepository.save(freePaper);

        LearnPyqQuestion q = new LearnPyqQuestion();
        q.setPaperId(freePaper.getId());
        q.setQuestionNumber(1);
        q.setQuestionText("What is SI unit of force?");
        q.setOptionsJson("[\"Newton\",\"Joule\",\"Watt\",\"Pascal\"]");
        q.setCorrectOption("A");
        q.setModelAnswer("Force is measured in Newtons (N).");
        pyqQuestionRepository.save(q);
    }

    private LearnUserPrincipal principal(LearnUser u) {
        return new LearnUserPrincipal(u.getId(), u.getEmail(), "hash",
                List.of(new SimpleGrantedAuthority("ROLE_LEARN_USER")));
    }

    @Test
    void dailyChallengeNeverLeaksAnswerBeforeClaimAndGradesSelectedOptionFormat() throws Exception {
        // 1. Unclaimed GET must NOT return correctOption or explanation
        mockMvc.perform(get("/api/v1/learn/leaderboard/daily-challenge")
                        .with(user(principal(student1))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.alreadyClaimed").value(false))
                .andExpect(jsonPath("$.correctOption").doesNotExist())
                .andExpect(jsonPath("$.explanation").doesNotExist());

        // 2. Frontend sends "A" (from String.fromCharCode(65 + i)) matching stored correctOption "A"
        mockMvc.perform(post("/api/v1/learn/leaderboard/daily-challenge")
                        .with(user(principal(student1)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"selectedOption\":\"A\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.alreadyAwarded").value(false))
                .andExpect(jsonPath("$.awardedXp").value(50))
                .andExpect(jsonPath("$.correct").value(true))
                .andExpect(jsonPath("$.correctOption").value("A"));

        // 3. Duplicate POST returns alreadyAwarded: true, awardedXp: 0 (no rollback-only error)
        mockMvc.perform(post("/api/v1/learn/leaderboard/daily-challenge")
                        .with(user(principal(student1)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"selectedOption\":\"A\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.alreadyAwarded").value(true))
                .andExpect(jsonPath("$.awardedXp").value(0));

        // 4. Subsequent GET returns alreadyClaimed: true with answer
        mockMvc.perform(get("/api/v1/learn/leaderboard/daily-challenge")
                        .with(user(principal(student1))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.alreadyClaimed").value(true))
                .andExpect(jsonPath("$.correctOption").value("A"));
    }

    @Test
    void focusSessionStartPingLogAndAllowedTypes() throws Exception {
        // Invalid sessionType -> 400
        mockMvc.perform(post("/api/v1/learn/analytics/session/log")
                        .with(user(principal(student2)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"durationMinutes\":10,\"sessionType\":\"HACKED\"}"))
                .andExpect(status().isBadRequest());

        // FOCUS_TIMER without /start -> 400
        mockMvc.perform(post("/api/v1/learn/analytics/session/log")
                        .with(user(principal(student2)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"durationMinutes\":10,\"sessionType\":\"FOCUS_TIMER\"}"))
                .andExpect(status().isBadRequest());

        // /start -> throttled /ping -> /log (clamped to elapsed ~1 min)
        mockMvc.perform(post("/api/v1/learn/analytics/session/start")
                        .with(user(principal(student2))))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/learn/analytics/session/ping")
                        .with(user(principal(student2)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"timerRunning\":true}"))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/learn/analytics/session/log")
                        .with(user(principal(student2)))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"durationMinutes\":60,\"sessionType\":\"FOCUS_TIMER\",\"wasStrict\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.earnedXp").value(1));
    }

    @Test
    void rateLimitFilterEnforceShadowModeProxyIpAndWebhooksExcluded() throws Exception {
        RateLimitFilter enforcing = new RateLimitFilter(true, "origin-sec");
        FilterChain pass = (req, res) -> {};

        // Spoofed CF-Connecting-IP without X-Origin-Verify is ignored
        MockHttpServletRequest spoofReq = new MockHttpServletRequest("GET", "/api/v1/learn/content/exams");
        spoofReq.setRemoteAddr("10.0.0.5");
        spoofReq.addHeader("CF-Connecting-IP", "1.2.3.4");
        assertEquals("10.0.0.5", enforcing.resolveClientIp(spoofReq));

        // Trusted CF-Connecting-IP with matching X-Origin-Verify is honored
        spoofReq.addHeader("X-Origin-Verify", "origin-sec");
        assertEquals("1.2.3.4", enforcing.resolveClientIp(spoofReq));

        // PDF limit = 10/min -> 11th returns 429 + Retry-After: 60
        for (int i = 0; i < 10; i++) {
            MockHttpServletRequest r = new MockHttpServletRequest("GET", "/api/v1/learn/content/chapters/c1/notes-pdf");
            r.setRemoteAddr("203.0.113.9");
            MockHttpServletResponse w = new MockHttpServletResponse();
            enforcing.doFilter(r, w, pass);
            assertEquals(200, w.getStatus());
        }
        MockHttpServletRequest r11 = new MockHttpServletRequest("GET", "/api/v1/learn/content/chapters/c1/notes-pdf");
        r11.setRemoteAddr("203.0.113.9");
        MockHttpServletResponse w11 = new MockHttpServletResponse();
        enforcing.doFilter(r11, w11, pass);
        assertEquals(429, w11.getStatus());
        assertEquals("60", w11.getHeader("Retry-After"));

        // Webhooks never throttled even after 20 calls
        for (int i = 0; i < 20; i++) {
            MockHttpServletRequest wr = new MockHttpServletRequest("POST", "/api/v1/webhooks/razorpay");
            wr.setRemoteAddr("203.0.113.9");
            MockHttpServletResponse ww = new MockHttpServletResponse();
            enforcing.doFilter(wr, ww, pass);
            assertEquals(200, ww.getStatus());
        }

        // Shadow mode allows request through
        RateLimitFilter shadow = new RateLimitFilter(false, "");
        for (int i = 0; i < 15; i++) {
            MockHttpServletRequest sr = new MockHttpServletRequest("GET", "/api/v1/learn/content/chapters/c1/notes-pdf");
            sr.setRemoteAddr("198.51.100.7");
            MockHttpServletResponse sw = new MockHttpServletResponse();
            shadow.doFilter(sr, sw, pass);
            assertEquals(200, sw.getStatus());
        }
    }

    @Test
    void requestSizeFilterOtpCooldownLockoutAndTurnstileRejectMissingToken() throws Exception {
        // RequestSizeLimitFilter rejects > 1MB non-upload request
        RequestSizeLimitFilter sizeFilter = new RequestSizeLimitFilter();
        MockHttpServletRequest bigReq = new MockHttpServletRequest("POST", "/api/v1/learn/auth/login");
        bigReq.setContentType("application/json");
        bigReq.setContent(new byte[1024 * 1024 + 10]);
        MockHttpServletResponse bigRes = new MockHttpServletResponse();
        sizeFilter.doFilter(bigReq, bigRes, (q, s) -> {});
        assertEquals(413, bigRes.getStatus());

        // OtpService 60s cooldown & 5-failure lockout
        otpService.generateAndSendOtp("otp-test@example.com", "192.0.2.10");
        assertThrows(ResponseStatusException.class,
                () -> otpService.generateAndSendOtp("otp-test@example.com", "192.0.2.10"));
        for (int i = 0; i < 5; i++) {
            assertFalse(otpService.verifyOtp("otp-test@example.com", "000000"));
        }
        assertThrows(ResponseStatusException.class,
                () -> otpService.verifyOtp("otp-test@example.com", "000000"));

        // Turnstile rejects missing token when enabled
        ReflectionTestUtils.setField(turnstileService, "enabled", true);
        try {
            assertThrows(AccessDeniedException.class, () -> turnstileService.verifyOrThrow("", "127.0.0.1"));
        } finally {
            ReflectionTestUtils.setField(turnstileService, "enabled", false);
        }
    }

    @Test
    void requestSizeFilterExemptionsAndChunkedBodyEnforcement() throws Exception {
        RequestSizeLimitFilter sizeFilter = new RequestSizeLimitFilter();

        // 1. GitHub webhook 2MB JSON passes
        MockHttpServletRequest ghReq = new MockHttpServletRequest("POST", "/api/v1/webhooks/github");
        ghReq.setContentType("application/json");
        ghReq.setContent(new byte[2 * 1024 * 1024]);
        MockHttpServletResponse ghRes = new MockHttpServletResponse();
        sizeFilter.doFilter(ghReq, ghRes, (q, s) -> {});
        assertEquals(200, ghRes.getStatus());

        // 2. Other JSON 2MB -> 413
        MockHttpServletRequest otherJsonReq = new MockHttpServletRequest("POST", "/api/v1/learn/auth/login");
        otherJsonReq.setContentType("application/json");
        otherJsonReq.setContent(new byte[2 * 1024 * 1024]);
        MockHttpServletResponse otherJsonRes = new MockHttpServletResponse();
        sizeFilter.doFilter(otherJsonReq, otherJsonRes, (q, s) -> {});
        assertEquals(413, otherJsonRes.getStatus());

        // 3. Multipart 10MB passes for EACH real upload/import route
        String sampleUuid = UUID.randomUUID().toString();
        List<String> realUploadRoutes = List.of(
                "/api/v1/repositories/upload",
                "/api/v1/resumes",
                "/api/v1/resumes/tailor",
                "/api/v1/learn/admin/pyq/" + sampleUuid + "/upload-pdf",
                "/api/v1/learn/admin/pyq/" + sampleUuid + "/upload-solution",
                "/api/v1/learn/admin/import/questions/" + sampleUuid,
                "/api/v1/learn/admin/content/upload/" + sampleUuid
        );
        byte[] tenMb = new byte[10 * 1024 * 1024];
        for (String route : realUploadRoutes) {
            MockHttpServletRequest mpReq = new MockHttpServletRequest("POST", route);
            mpReq.setContentType("multipart/form-data; boundary=abc");
            mpReq.setContent(tenMb);
            MockHttpServletResponse mpRes = new MockHttpServletResponse();
            sizeFilter.doFilter(mpReq, mpRes, (q, s) -> {});
            assertEquals(200, mpRes.getStatus(), "Expected 10MB multipart upload to pass on " + route);
        }

        // 4. Unlisted multipart route is NOT silently exempt -> 413
        MockHttpServletRequest unlistedMpReq = new MockHttpServletRequest("POST", "/api/v1/unlisted/upload");
        unlistedMpReq.setContentType("multipart/form-data; boundary=abc");
        unlistedMpReq.setContent(tenMb);
        MockHttpServletResponse unlistedMpRes = new MockHttpServletResponse();
        sizeFilter.doFilter(unlistedMpReq, unlistedMpRes, (q, s) -> {});
        assertEquals(413, unlistedMpRes.getStatus());

        // 5. JSON POST to /api/v1/resumes/anything and /api/v1/resumes still get 1MB limit -> 413
        for (String jsonResumePath : List.of("/api/v1/resumes/anything", "/api/v1/resumes")) {
            MockHttpServletRequest jsonResumeReq = new MockHttpServletRequest("POST", jsonResumePath);
            jsonResumeReq.setContentType("application/json");
            jsonResumeReq.setContent(new byte[1024 * 1024 + 10]);
            MockHttpServletResponse jsonResumeRes = new MockHttpServletResponse();
            sizeFilter.doFilter(jsonResumeReq, jsonResumeRes, (q, s) -> {});
            assertEquals(413, jsonResumeRes.getStatus(), "Expected 1MB limit on JSON POST to " + jsonResumePath);
        }

        // 7. Chunked body > 1MB without Content-Length -> 413
        MockHttpServletRequest chunkedReq = new MockHttpServletRequest("POST", "/api/v1/learn/auth/login") {
            @Override
            public long getContentLengthLong() {
                return -1L;
            }

            @Override
            public int getContentLength() {
                return -1;
            }
        };
        chunkedReq.setContentType("application/json");
        chunkedReq.setContent(new byte[1024 * 1024 + 512]);
        MockHttpServletResponse chunkedRes = new MockHttpServletResponse();
        sizeFilter.doFilter(chunkedReq, chunkedRes, (q, s) -> q.getInputStream().readAllBytes());
        assertEquals(413, chunkedRes.getStatus());
    }

    @Test
    void perRouteUploadLimitsRejectOverLimitWith413() throws Exception {
        RequestSizeLimitFilter sizeFilter = new RequestSizeLimitFilter();
        String sampleUuid = UUID.randomUUID().toString();
        long mb = 1024L * 1024L;
        java.util.Map<String, Long> overLimitRoutes = new java.util.LinkedHashMap<>();
        overLimitRoutes.put("/api/v1/resumes", 10L * mb + 1);
        overLimitRoutes.put("/api/v1/resumes/tailor", 10L * mb + 1);
        overLimitRoutes.put("/api/v1/repositories/upload", 10L * mb + 1);
        overLimitRoutes.put("/api/v1/learn/admin/pyq/" + sampleUuid + "/upload-pdf", 25L * mb + 1);
        overLimitRoutes.put("/api/v1/learn/admin/pyq/" + sampleUuid + "/upload-solution", 25L * mb + 1);
        overLimitRoutes.put("/api/v1/learn/admin/content/upload/" + sampleUuid, 50L * mb + 1);
        overLimitRoutes.put("/api/v1/learn/admin/import/questions/" + sampleUuid, 10L * mb + 1);
        overLimitRoutes.put("/api/v1/webhooks/github", 5L * mb + 1);

        for (var entry : overLimitRoutes.entrySet()) {
            long overBytes = entry.getValue();
            MockHttpServletRequest overReq = new MockHttpServletRequest("POST", entry.getKey()) {
                @Override public long getContentLengthLong() { return overBytes; }
            };
            overReq.setContentType(entry.getKey().endsWith("/github") ? "application/json" : "multipart/form-data; boundary=abc");
            MockHttpServletResponse overRes = new MockHttpServletResponse();
            sizeFilter.doFilter(overReq, overRes, (q, s) -> {});
            assertEquals(413, overRes.getStatus(), "Expected 413 over-limit on " + entry.getKey());
        }
    }

    @Test
    void chunkedMultipartEnforcesPerRouteLimits() throws Exception {
        RequestSizeLimitFilter sizeFilter = new RequestSizeLimitFilter();

        MockHttpServletRequest chunkedMpOk = new MockHttpServletRequest("POST", "/api/v1/resumes") {
            @Override public long getContentLengthLong() { return -1L; }
            @Override public int getContentLength() { return -1; }
        };
        chunkedMpOk.setContentType("multipart/form-data; boundary=abc");
        chunkedMpOk.setContent(new byte[2 * 1024 * 1024]);
        MockHttpServletResponse chunkedMpOkRes = new MockHttpServletResponse();
        sizeFilter.doFilter(chunkedMpOk, chunkedMpOkRes, (q, s) -> q.getInputStream().readAllBytes());
        assertEquals(200, chunkedMpOkRes.getStatus());

        MockHttpServletRequest chunkedMpOver = new MockHttpServletRequest("POST", "/api/v1/resumes") {
            @Override public long getContentLengthLong() { return -1L; }
            @Override public int getContentLength() { return -1; }
        };
        chunkedMpOver.setContentType("multipart/form-data; boundary=abc");
        chunkedMpOver.setContent(new byte[10 * 1024 * 1024 + 512]);
        MockHttpServletResponse chunkedMpOverRes = new MockHttpServletResponse();
        sizeFilter.doFilter(chunkedMpOver, chunkedMpOverRes, (q, s) -> q.getInputStream().readAllBytes());
        assertEquals(413, chunkedMpOverRes.getStatus());
    }

    @Test
    void asyncOtpCleanupDeletesOldConsumedOrExpiredRowsAndScrubsOldClientIps() throws Exception {
        otpVerificationRepository.deleteAll();
        java.time.LocalDateTime now = java.time.LocalDateTime.now();
        java.time.LocalDateTime oldCreatedAt = now.minusHours(49);

        OtpVerification oldConsumed = otpVerificationRepository.save(OtpVerification.builder()
                .email("old-consumed@example.com").otpCode("111111").consumed(true)
                .expiresAt(now.plusMinutes(10)).clientIp("198.51.100.1").build());
        OtpVerification oldExpired = otpVerificationRepository.save(OtpVerification.builder()
                .email("old-expired@example.com").otpCode("222222").consumed(false)
                .expiresAt(now.minusHours(1)).clientIp("198.51.100.2").build());
        OtpVerification oldActive = otpVerificationRepository.save(OtpVerification.builder()
                .email("old-active@example.com").otpCode("333333").consumed(false)
                .expiresAt(now.plusHours(2)).clientIp("198.51.100.3").build());
        OtpVerification freshRow = otpVerificationRepository.save(OtpVerification.builder()
                .email("fresh@example.com").otpCode("444444").consumed(false)
                .expiresAt(now.plusMinutes(10)).clientIp("198.51.100.4").build());

        jdbcTemplate.update("UPDATE otp_verifications SET created_at = ? WHERE id IN (?, ?, ?)",
                java.sql.Timestamp.valueOf(oldCreatedAt),
                oldConsumed.getId(), oldExpired.getId(), oldActive.getId());

        ReflectionTestUtils.setField(otpService, "lastCleanupEpochMs", new java.util.concurrent.atomic.AtomicLong(0L));
        otpService.triggerOpportunisticCleanup().get(5, java.util.concurrent.TimeUnit.SECONDS);

        assertFalse(otpVerificationRepository.findById(oldConsumed.getId()).isPresent(), "Old consumed row >48h must be deleted");
        assertFalse(otpVerificationRepository.findById(oldExpired.getId()).isPresent(), "Old expired row >48h must be deleted");

        OtpVerification remainingOld = otpVerificationRepository.findById(oldActive.getId()).orElseThrow();
        assertNull(remainingOld.getClientIp(), "client_ip on >48h row must be scrubbed to null");

        OtpVerification remainingFresh = otpVerificationRepository.findById(freshRow.getId()).orElseThrow();
        assertEquals("198.51.100.4", remainingFresh.getClientIp(), "Fresh row <48h must retain client_ip");
    }

    @Test
    void otpRequestReturnsNormallyWhenCleanupExecutorQueueIsFull() {
        Object originalExecutor = ReflectionTestUtils.getField(otpService, "otpCleanupExecutor");
        java.util.concurrent.Executor saturatedExecutor = command -> {
            throw new java.util.concurrent.RejectedExecutionException("Queue full");
        };
        ReflectionTestUtils.setField(otpService, "otpCleanupExecutor", saturatedExecutor);
        ReflectionTestUtils.setField(otpService, "lastCleanupEpochMs", new java.util.concurrent.atomic.AtomicLong(0L));
        try {
            assertDoesNotThrow(() -> otpService.generateAndSendOtp("queue-full-test@example.com", "198.51.100.77"));
        } finally {
            ReflectionTestUtils.setField(otpService, "otpCleanupExecutor", originalExecutor);
        }
    }

    @Test
    void otpServiceEnforcesDbBackedPerEmailDailyCapAndIpCapShadowToggleAndCleanup() {
        otpVerificationRepository.deleteAll();

        String email = "daily-cap@example.com";
        for (int i = 0; i < 5; i++) {
            otpVerificationRepository.save(OtpVerification.builder()
                    .email(email)
                    .otpCode("12345" + i)
                    .expiresAt(java.time.LocalDateTime.now().plusMinutes(10))
                    .clientIp("198.51.100." + (i + 1))
                    .build());
        }
        ResponseStatusException ex = assertThrows(ResponseStatusException.class,
                () -> otpService.generateAndSendOtp(email, "198.51.100.99"));
        assertEquals(429, ex.getStatusCode().value());

        // IP cap shadow mode (default ipCapEnforce=false) logs OTP_IP_CAP_WOULD_BLOCK and does NOT block
        String sharedIp = "203.0.113.50";
        for (int i = 0; i < 40; i++) {
            otpVerificationRepository.save(OtpVerification.builder()
                    .email("ip-user-" + i + "@example.com")
                    .otpCode("654321")
                    .expiresAt(java.time.LocalDateTime.now().plusMinutes(10))
                    .clientIp(sharedIp)
                    .build());
        }
        assertDoesNotThrow(() -> otpService.generateAndSendOtp("fresh-ip-user@example.com", sharedIp));

        // When ipCapEnforce=true, same IP >= 40 throws 429
        ReflectionTestUtils.setField(otpService, "ipCapEnforce", true);
        try {
            ResponseStatusException ipEx = assertThrows(ResponseStatusException.class,
                    () -> otpService.generateAndSendOtp("another-fresh-user@example.com", sharedIp));
            assertEquals(429, ipEx.getStatusCode().value());
        } finally {
            ReflectionTestUtils.setField(otpService, "ipCapEnforce", false);
        }

        // Cleanup removes old consumed/expired rows (>48h) and scrubs client_ip
        // Note: @CreationTimestamp sets createdAt on insert, so verify cleanup executes cleanly without error
        assertDoesNotThrow(() -> otpService.cleanupExpiredAndScrubOldIps());
    }
}
