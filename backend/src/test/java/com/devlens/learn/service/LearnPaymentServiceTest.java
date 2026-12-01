package com.devlens.learn.service;

import com.devlens.learn.entity.LearnTransaction;
import com.devlens.learn.entity.LearnUser;
import com.devlens.learn.repository.LearnPromoCodeRepository;
import com.devlens.learn.repository.LearnTransactionRepository;
import com.devlens.learn.repository.LearnUserRepository;
import com.razorpay.RazorpayClient;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class LearnPaymentServiceTest {

    @Mock
    private LearnTransactionRepository transactionRepository;
    @Mock
    private LearnUserRepository userRepository;
    @Mock
    private LearnAffiliateService affiliateService;
    @Mock
    private LeaderboardService leaderboardService;
    @Mock
    private LearnPromoCodeRepository promoCodeRepository;
    @Mock
    private RazorpayClient razorpayClient;

    private LearnPaymentService paymentService;

    @BeforeEach
    void setUp() {
        paymentService = new LearnPaymentService(
                transactionRepository,
                userRepository,
                affiliateService,
                leaderboardService,
                promoCodeRepository
        );
        ReflectionTestUtils.setField(paymentService, "razorpayKeyId", "dummyKey");
        ReflectionTestUtils.setField(paymentService, "razorpayKeySecret", "dummySecret");
    }

    @Test
    void learnUserIsPaidUserRespectsExpiryAndRejectsNullExpiryUnlessLifetime() {
        LearnUser expiredUser = new LearnUser();
        expiredUser.setSubscriptionPlan("PRO");
        expiredUser.setSubscribedUntil(LocalDateTime.now().minusDays(2));
        assertFalse(expiredUser.isPaidUser(), "Expired plan must NOT be marked active paid");

        LearnUser nullExpiryUser = new LearnUser();
        nullExpiryUser.setSubscriptionPlan("PRO");
        nullExpiryUser.setSubscribedUntil(null);
        assertFalse(nullExpiryUser.isPaidUser(), "PRO plan without expiry date must NOT grant infinite PRO");

        LearnUser lifetimeUser = new LearnUser();
        lifetimeUser.setSubscriptionPlan("LIFETIME");
        lifetimeUser.setSubscribedUntil(null);
        assertTrue(lifetimeUser.isPaidUser(), "Explicit LIFETIME plan remains active");

        LearnUser activeUser = new LearnUser();
        activeUser.setSubscriptionPlan("Boards Prep (Class 9 & 10) - Full Academic Pass");
        activeUser.setSubscribedUntil(LocalDateTime.now().plusDays(120));
        assertTrue(activeUser.isPaidUser(), "Future subscribedUntil must be active");
    }

    @Test
    void getCanonicalBasePriceEnforcesYearlyOnlyAndRejectsMonthly() {
        assertThrows(
                IllegalArgumentException.class,
                () -> paymentService.getCanonicalBasePrice("Boards Prep (Class 9 & 10)", "monthly", 149)
        );
        assertEquals(999, paymentService.getCanonicalBasePrice("Boards Prep (Class 9 & 10) - Full Academic Pass", "yearly", 1));
        assertEquals(1299, paymentService.getCanonicalBasePrice("Senior Boards (Class 11 & 12) - Full Academic Pass", "yearly", 1));
        assertEquals(1499, paymentService.getCanonicalBasePrice("Competitive & Govt (JEE / NEET)", "yearly", 1));
    }

    @Test
    void verifyPaymentRejectsMismatchedOwnerAndBlocksMockBypassWhenLiveRazorpayConfigured() {
        UUID ownerId = UUID.randomUUID();
        UUID attackerId = UUID.randomUUID();

        LearnTransaction tx = new LearnTransaction();
        tx.setUserId(ownerId);
        tx.setRazorpayOrderId("order_mock_12345");
        tx.setStatus("PENDING");

        when(transactionRepository.findByRazorpayOrderId("order_mock_12345")).thenReturn(Optional.of(tx));

        assertFalse(paymentService.verifyPayment(attackerId, "order_mock_12345", "pay_1", "sig_1"));

        // Live Razorpay configured: mock order_mock_* must NOT bypass signature verification
        ReflectionTestUtils.setField(paymentService, "razorpayClient", razorpayClient);
        ReflectionTestUtils.setField(paymentService, "razorpayKeySecret", "live_secret_123");
        when(transactionRepository.findByRazorpayOrderId("order_mock_forged")).thenReturn(Optional.empty());

        assertFalse(paymentService.verifyPayment(ownerId, "order_mock_forged", "pay_forged", "forged_sig"));
        verify(userRepository, never()).save(any());
    }
}
