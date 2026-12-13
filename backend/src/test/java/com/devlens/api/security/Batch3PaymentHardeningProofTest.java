package com.devlens.api.security;

import com.devlens.api.controller.WebhookController;
import com.devlens.api.controller.payment.PaymentController;
import com.devlens.api.controller.payment.PaymentWebhookController;
import com.devlens.api.dto.payment.VerifyPaymentRequestDto;
import com.devlens.api.entity.User;
import com.devlens.api.entity.lms.Course;
import com.devlens.api.entity.payment.PaymentTransaction;
import com.devlens.api.entity.payment.PaymentTransactionStatus;
import com.devlens.api.repository.RepositoryRepository;
import com.devlens.api.repository.UserRepository;
import com.devlens.api.repository.lms.CourseRepository;
import com.devlens.api.repository.lms.EnrollmentRepository;
import com.devlens.api.repository.payment.PaymentTransactionRepository;
import com.devlens.api.service.AnalysisJobService;
import com.devlens.api.service.payment.PaymentService;
import com.devlens.learn.entity.LearnTransaction;
import com.devlens.learn.entity.LearnUser;
import com.devlens.learn.repository.LearnPromoCodeRepository;
import com.devlens.learn.repository.LearnTransactionRepository;
import com.devlens.learn.repository.LearnUserRepository;
import com.devlens.learn.service.LeaderboardService;
import com.devlens.learn.service.LearnAffiliateService;
import com.devlens.learn.service.LearnPaymentService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class Batch3PaymentHardeningProofTest {

    private static final String TEST_WEBHOOK_SECRET = "whsec_test_secret_1234567890";
    private static final String TEST_KEY_ID = "rzp_test_key123";
    private static final String TEST_KEY_SECRET = "rzp_test_secret_1234567890";

    @Mock private UserRepository userRepository;
    @Mock private CourseRepository courseRepository;
    @Mock private PaymentTransactionRepository paymentTransactionRepository;
    @Mock private EnrollmentRepository enrollmentRepository;
    @Mock private LearnTransactionRepository learnTransactionRepository;
    @Mock private LearnUserRepository learnUserRepository;
    @Mock private LearnAffiliateService affiliateService;
    @Mock private LeaderboardService leaderboardService;
    @Mock private LearnPromoCodeRepository promoCodeRepository;
    @Mock private RepositoryRepository repositoryRepository;
    @Mock private AnalysisJobService analysisJobService;

    private LearnPaymentService learnPaymentService;
    private PaymentService paymentService;
    private MockMvc webhookMockMvc;

    @BeforeEach
    void setUp() {
        learnPaymentService = new LearnPaymentService(
                learnTransactionRepository, learnUserRepository, affiliateService, leaderboardService, promoCodeRepository
        );
        ReflectionTestUtils.setField(learnPaymentService, "razorpayKeyId", TEST_KEY_ID);
        ReflectionTestUtils.setField(learnPaymentService, "razorpayKeySecret", TEST_KEY_SECRET);
        ReflectionTestUtils.setField(learnPaymentService, "environment", new MockEnvironment().withProperty("spring.profiles.active", "test"));

        paymentService = new PaymentService(
                userRepository, courseRepository, paymentTransactionRepository, enrollmentRepository,
                learnTransactionRepository, learnPaymentService
        );
        ReflectionTestUtils.setField(paymentService, "razorpayKeyId", TEST_KEY_ID);
        ReflectionTestUtils.setField(paymentService, "razorpayKeySecret", TEST_KEY_SECRET);
        ReflectionTestUtils.setField(paymentService, "razorpayWebhookSecret", TEST_WEBHOOK_SECRET);
        ReflectionTestUtils.setField(paymentService, "environment", new MockEnvironment().withProperty("spring.profiles.active", "test"));

        webhookMockMvc = MockMvcBuilders.standaloneSetup(new PaymentWebhookController(paymentService)).build();
    }

    private String hmacSha256Hex(String payload, String secret) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        byte[] bytes = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));
        StringBuilder sb = new StringBuilder();
        for (byte b : bytes) sb.append(String.format("%02x", b));
        return sb.toString();
    }

    @Test
    void missingOrInvalidWebhookSignatureReturns401() throws Exception {
        String payload = "{\"event\":\"payment.captured\"}";

        webhookMockMvc.perform(post("/api/v1/webhooks/razorpay")
                        .content(payload))
                .andExpect(status().isUnauthorized());

        webhookMockMvc.perform(post("/api/v1/webhooks/razorpay")
                        .header("X-Razorpay-Signature", "bad_signature")
                        .content(payload))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void discountedOrderWebhookActivatesOnceAndDuplicateAndVerifyAreIdempotent() throws Exception {
        UUID buyerId = UUID.randomUUID();
        UUID referrerId = UUID.randomUUID();
        String orderId = "order_disc_12345";
        String paymentId = "pay_disc_999";

        LearnUser buyer = new LearnUser();
        buyer.setId(buyerId);
        buyer.setEmail("buyer@preplens.in");
        buyer.setSubscriptionPlan("FREE");
        buyer.setReferredBy(referrerId);

        LearnUser referrer = new LearnUser();
        referrer.setId(referrerId);
        referrer.setEmail("ref@preplens.in");

        // Discounted order: 999 -> 10% off = 899 INR -> 89900 paise
        LearnTransaction tx = new LearnTransaction();
        tx.setId(UUID.randomUUID());
        tx.setUserId(buyerId);
        tx.setRazorpayOrderId(orderId);
        tx.setAmount(899);
        tx.setPlanName("Boards Prep (Class 9 & 10)");
        tx.setPromoCode("SAVE10");
        tx.setStatus("PENDING");

        when(learnTransactionRepository.findByRazorpayOrderId(orderId)).thenReturn(Optional.of(tx));
        when(learnUserRepository.findById(buyerId)).thenReturn(Optional.of(buyer));
        when(learnUserRepository.findById(referrerId)).thenReturn(Optional.of(referrer));
        when(learnTransactionRepository.findByUserIdOrderByCreatedAtDesc(buyerId)).thenReturn(List.of(tx));

        String rawPayload = "{\"event\":\"payment.captured\",\"payload\":{\"payment\":{\"entity\":{\"id\":\""
                + paymentId + "\",\"order_id\":\"" + orderId + "\",\"amount\":89900,\"currency\":\"INR\"}}}}";
        String sig = hmacSha256Hex(rawPayload, TEST_WEBHOOK_SECRET);

        // 1. First webhook activates subscription
        webhookMockMvc.perform(post("/api/v1/webhooks/razorpay")
                        .header("X-Razorpay-Signature", sig)
                        .content(rawPayload))
                .andExpect(status().isOk());

        assertEquals("SUCCESS", tx.getStatus());
        assertEquals(paymentId, tx.getRazorpayPaymentId());
        assertNotNull(buyer.getSubscribedUntil());
        LocalDateTime firstExpiry = buyer.getSubscribedUntil();

        // 2. Duplicate webhook must be idempotent (no second expiry extension or referral XP)
        webhookMockMvc.perform(post("/api/v1/webhooks/razorpay")
                        .header("X-Razorpay-Signature", sig)
                        .content(rawPayload))
                .andExpect(status().isOk());
        assertEquals(firstExpiry, buyer.getSubscribedUntil());

        // 3. Subsequent /verify from client must also return true idempotently without extending expiry
        assertTrue(learnPaymentService.verifyPayment(buyerId, orderId, paymentId, "any_sig_after_success"));
        assertEquals(firstExpiry, buyer.getSubscribedUntil());
        verify(affiliateService, times(1)).recordSale(eq(buyerId), eq("SAVE10"), eq(tx.getId()), eq(new BigDecimal("899")));

        // 4. Referral-attributed order awards +200 XP exactly once across webhook + duplicate webhook + /verify
        String refOrderId = "order_ref_777";
        LearnTransaction refTx = new LearnTransaction();
        refTx.setId(UUID.randomUUID());
        refTx.setUserId(buyerId);
        refTx.setRazorpayOrderId(refOrderId);
        refTx.setAmount(999);
        refTx.setPlanName("Boards Prep (Class 9 & 10)");
        refTx.setStatus("PENDING");

        when(learnTransactionRepository.findByRazorpayOrderId(refOrderId)).thenReturn(Optional.of(refTx));
        when(learnTransactionRepository.findByUserIdOrderByCreatedAtDesc(buyerId)).thenReturn(List.of(refTx));

        String refPayload = "{\"event\":\"payment.captured\",\"payload\":{\"payment\":{\"entity\":{\"id\":\"pay_ref_777\",\"order_id\":\""
                + refOrderId + "\",\"amount\":99900,\"currency\":\"INR\"}}}}";
        String refSig = hmacSha256Hex(refPayload, TEST_WEBHOOK_SECRET);
        webhookMockMvc.perform(post("/api/v1/webhooks/razorpay").header("X-Razorpay-Signature", refSig).content(refPayload))
                .andExpect(status().isOk());
        webhookMockMvc.perform(post("/api/v1/webhooks/razorpay").header("X-Razorpay-Signature", refSig).content(refPayload))
                .andExpect(status().isOk());
        assertTrue(learnPaymentService.verifyPayment(buyerId, refOrderId, "pay_ref_777", "any_sig"));
        verify(leaderboardService, times(1)).awardXp(eq(referrerId), any(), eq(200));
    }

    @Test
    void amountOrCurrencyMismatchReturns200WithoutActivating() throws Exception {
        String orderId = "order_mismatch_1";
        LearnTransaction tx = new LearnTransaction();
        tx.setId(UUID.randomUUID());
        tx.setUserId(UUID.randomUUID());
        tx.setRazorpayOrderId(orderId);
        tx.setAmount(999);
        tx.setStatus("PENDING");

        when(learnTransactionRepository.findByRazorpayOrderId(orderId)).thenReturn(Optional.of(tx));

        // Wrong amount (100 paise instead of 99900 paise)
        String badAmountPayload = "{\"event\":\"payment.captured\",\"payload\":{\"payment\":{\"entity\":{\"id\":\"pay_1\",\"order_id\":\""
                + orderId + "\",\"amount\":100,\"currency\":\"INR\"}}}}";
        webhookMockMvc.perform(post("/api/v1/webhooks/razorpay")
                        .header("X-Razorpay-Signature", hmacSha256Hex(badAmountPayload, TEST_WEBHOOK_SECRET))
                        .content(badAmountPayload))
                .andExpect(status().isOk());
        assertEquals("PENDING", tx.getStatus());

        // Wrong currency (USD instead of INR)
        String badCurrencyPayload = "{\"event\":\"payment.captured\",\"payload\":{\"payment\":{\"entity\":{\"id\":\"pay_2\",\"order_id\":\""
                + orderId + "\",\"amount\":99900,\"currency\":\"USD\"}}}}";
        webhookMockMvc.perform(post("/api/v1/webhooks/razorpay")
                        .header("X-Razorpay-Signature", hmacSha256Hex(badCurrencyPayload, TEST_WEBHOOK_SECRET))
                        .content(badCurrencyPayload))
                .andExpect(status().isOk());
        assertEquals("PENDING", tx.getStatus());
    }

    @Test
    void unknownOrderAndWrongOwnerReturnSameFalseWithoutMarkingFailed() {
        UUID ownerId = UUID.randomUUID();
        UUID otherId = UUID.randomUUID();
        User owner = User.builder().id(ownerId).email("o@test.com").build();
        Course course = new Course();
        course.setId(UUID.randomUUID());
        course.setPrice(99900);

        PaymentTransaction lmsTx = new PaymentTransaction();
        lmsTx.setUser(owner);
        lmsTx.setCourse(course);
        lmsTx.setRazorpayOrderId("order_lms_1");
        lmsTx.setAmount(99900);
        lmsTx.setStatus(PaymentTransactionStatus.PENDING);

        when(paymentTransactionRepository.findByRazorpayOrderId("order_missing")).thenReturn(Optional.empty());
        when(paymentTransactionRepository.findByRazorpayOrderId("order_lms_1")).thenReturn(Optional.of(lmsTx));

        assertFalse(paymentService.verifyPayment(otherId, "order_missing", "pay_1", "bad"));
        assertFalse(paymentService.verifyPayment(otherId, "order_lms_1", "pay_1", "bad"));
        assertEquals(PaymentTransactionStatus.PENDING, lmsTx.getStatus());

        // Invalid signature by real owner must also NOT mutate PENDING -> FAILED
        assertFalse(paymentService.verifyPayment(ownerId, "order_lms_1", "pay_1", "bad_sig"));
        assertEquals(PaymentTransactionStatus.PENDING, lmsTx.getStatus());
    }

    @Test
    void prodProfileFailsFastOnDummySecrets() {
        MockEnvironment prodEnv = new MockEnvironment().withProperty("spring.profiles.active", "prod");
        prodEnv.setActiveProfiles("prod");

        PaymentService prodPayment = new PaymentService(
                userRepository, courseRepository, paymentTransactionRepository, enrollmentRepository,
                learnTransactionRepository, learnPaymentService
        );
        ReflectionTestUtils.setField(prodPayment, "razorpayKeyId", "dummy_key_id");
        ReflectionTestUtils.setField(prodPayment, "razorpayKeySecret", "dummy_key_secret");
        ReflectionTestUtils.setField(prodPayment, "razorpayWebhookSecret", "dummy_webhook_secret");
        ReflectionTestUtils.setField(prodPayment, "environment", prodEnv);
        assertThrows(IllegalStateException.class, prodPayment::validateProdConfiguration);

        WebhookController prodGithub = new WebhookController(repositoryRepository, analysisJobService, new ObjectMapper(), prodEnv);
        ReflectionTestUtils.setField(prodGithub, "githubWebhookSecret", "dummy_webhook_secret");
        assertThrows(IllegalStateException.class, prodGithub::validateProdWebhookSecret);
    }
}
