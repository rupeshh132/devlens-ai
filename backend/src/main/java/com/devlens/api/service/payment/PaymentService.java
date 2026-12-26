package com.devlens.api.service.payment;

import com.devlens.api.entity.User;
import com.devlens.api.entity.lms.Course;
import com.devlens.api.entity.lms.Enrollment;
import com.devlens.api.entity.lms.EnrollmentStatus;
import com.devlens.api.entity.payment.PaymentTransaction;
import com.devlens.api.entity.payment.PaymentTransactionStatus;
import com.devlens.api.repository.UserRepository;
import com.devlens.api.repository.lms.CourseRepository;
import com.devlens.api.repository.lms.EnrollmentRepository;
import com.devlens.api.repository.payment.PaymentTransactionRepository;
import com.razorpay.Order;
import com.razorpay.RazorpayClient;
import com.razorpay.RazorpayException;
import com.razorpay.Utils;
import jakarta.annotation.PostConstruct;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.json.JSONObject;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentService {

    private final UserRepository userRepository;
    private final CourseRepository courseRepository;
    private final PaymentTransactionRepository paymentTransactionRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final com.devlens.learn.repository.LearnTransactionRepository learnTransactionRepository;
    private final com.devlens.learn.service.LearnPaymentService learnPaymentService;

    @Autowired(required = false)
    private Environment environment;

    @Value("${razorpay.key.id}")
    private String razorpayKeyId;

    @Value("${razorpay.key.secret}")
    private String razorpayKeySecret;

    @Value("${razorpay.webhook-secret}")
    private String razorpayWebhookSecret;

    @PostConstruct
    public void validateProdConfiguration() {
        boolean isProd = environment != null && environment.acceptsProfiles(Profiles.of("prod"));
        if (isProd && (isUnconfiguredKey(razorpayKeyId) || isUnconfiguredKey(razorpayKeySecret) || isUnconfiguredKey(razorpayWebhookSecret))) {
            throw new IllegalStateException("Razorpay key id, key secret, and webhook secret must be configured in prod profile.");
        }
    }

    public boolean isDevMockCheckoutEnabled() {
        boolean isProd = environment != null && environment.acceptsProfiles(Profiles.of("prod"));
        if (isProd) {
            return false;
        }
        return isUnconfiguredKey(razorpayKeyId) || isUnconfiguredKey(razorpayKeySecret);
    }

    private boolean isUnconfiguredKey(String val) {
        if (val == null || val.isBlank()) {
            return true;
        }
        String lower = val.trim().toLowerCase(Locale.ROOT);
        return lower.contains("dummy") || lower.contains("your_key") || lower.contains("placeholder");
    }

    @Transactional
    public Map<String, Object> createCourseOrderPayload(UUID userId, UUID courseId) throws RazorpayException {
        String orderId = createOrder(userId, courseId);
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new IllegalArgumentException("Course not found"));
        boolean demoMode = orderId.startsWith("order_mock_");
        Map<String, Object> resp = new HashMap<>();
        resp.put("orderId", orderId);
        resp.put("mode", demoMode ? "demo" : "razorpay");
        resp.put("amount", course.getPrice());
        resp.put("currency", "INR");
        if (!demoMode && !isUnconfiguredKey(razorpayKeyId)) {
            resp.put("keyId", razorpayKeyId);
        }
        return resp;
    }

    public static final int DEV_PRO_MONTHLY_PAISE = 39900; // ₹399/month
    public static final int DEV_PRO_YEARLY_PAISE = 319900; // ₹3,199/year

    /**
     * Creates a server-priced Razorpay order for Developer Pro (monthly or yearly).
     */
    @Transactional
    public Map<String, Object> createDevProOrderPayload(UUID userId, String billingCycle) throws RazorpayException {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        if (user.getSubscriptionPlan() != null && user.getSubscriptionPlan().toUpperCase(Locale.ROOT).contains("PRO")) {
            throw new IllegalStateException("Already subscribed to Dev Pro");
        }

        boolean isYearly = "yearly".equalsIgnoreCase(billingCycle != null ? billingCycle.trim() : "");
        int amountPaise = isYearly ? DEV_PRO_YEARLY_PAISE : DEV_PRO_MONTHLY_PAISE;
        String planType = isYearly ? "DEV_PRO_YEARLY" : "DEV_PRO_MONTHLY";

        String razorpayOrderId;
        if (isDevMockCheckoutEnabled()) {
            razorpayOrderId = "order_mock_devpro_" + UUID.randomUUID().toString().substring(0, 8);
        } else if (isUnconfiguredKey(razorpayKeyId) || isUnconfiguredKey(razorpayKeySecret)) {
            throw new IllegalStateException("Payment gateway is not configured");
        } else {
            RazorpayClient razorpay = new RazorpayClient(razorpayKeyId, razorpayKeySecret);
            JSONObject orderRequest = new JSONObject();
            orderRequest.put("amount", amountPaise);
            orderRequest.put("currency", "INR");
            orderRequest.put("receipt", "devpro_" + userId.toString().substring(0, 8) + "_" + System.currentTimeMillis());
            Order order = razorpay.orders.create(orderRequest);
            razorpayOrderId = order.get("id");
        }

        PaymentTransaction tx = new PaymentTransaction();
        tx.setUser(user);
        tx.setCourse(null);
        tx.setPlanType(planType);
        tx.setRazorpayOrderId(razorpayOrderId);
        tx.setAmount(amountPaise);
        tx.setStatus(PaymentTransactionStatus.PENDING);
        paymentTransactionRepository.save(tx);

        boolean demoMode = razorpayOrderId.startsWith("order_mock_");
        Map<String, Object> resp = new HashMap<>();
        resp.put("orderId", razorpayOrderId);
        resp.put("mode", demoMode ? "demo" : "razorpay");
        resp.put("amount", amountPaise);
        resp.put("currency", "INR");
        resp.put("planType", planType);
        if (!demoMode && !isUnconfiguredKey(razorpayKeyId)) {
            resp.put("keyId", razorpayKeyId);
        }
        return resp;
    }

    @Transactional
    public String createOrder(UUID userId, UUID courseId) throws RazorpayException {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new IllegalArgumentException("User not found"));
        Course course = courseRepository.findById(courseId)
                .orElseThrow(() -> new IllegalArgumentException("Course not found"));

        if (enrollmentRepository.findByUserIdAndCourseId(userId, courseId).isPresent()) {
            throw new IllegalStateException("User is already enrolled in this course");
        }

        String orderId;
        if (isDevMockCheckoutEnabled()) {
            orderId = "order_mock_" + UUID.randomUUID().toString().replace("-", "").substring(0, 14);
            log.info("Razorpay keys not configured in non-prod environment; generated sandbox order [{}] for course [{}]",
                    orderId, course.getTitle());
        } else {
            if (isUnconfiguredKey(razorpayKeyId) || isUnconfiguredKey(razorpayKeySecret)) {
                throw new RazorpayException("Payment gateway is not configured with live Razorpay keys.");
            }
            RazorpayClient client = new RazorpayClient(razorpayKeyId, razorpayKeySecret);

            JSONObject orderRequest = new JSONObject();
            orderRequest.put("amount", course.getPrice()); // amount in the smallest currency unit
            orderRequest.put("currency", "INR");
            orderRequest.put("receipt", "receipt_" + System.currentTimeMillis());

            Order order = client.orders.create(orderRequest);
            orderId = order.get("id");
        }

        PaymentTransaction tx = new PaymentTransaction();
        tx.setUser(user);
        tx.setCourse(course);
        tx.setRazorpayOrderId(orderId);
        tx.setAmount(course.getPrice());
        tx.setStatus(PaymentTransactionStatus.PENDING);
        paymentTransactionRepository.save(tx);

        return orderId;
    }

    @Transactional
    public boolean verifyPayment(UUID userId, String razorpayOrderId, String razorpayPaymentId, String razorpaySignature) {
        try {
            if (userId == null || razorpayOrderId == null || razorpayOrderId.isBlank()) {
                return false;
            }

            Optional<PaymentTransaction> txOpt = paymentTransactionRepository.findByRazorpayOrderId(razorpayOrderId);
            if (txOpt.isEmpty()) {
                return false;
            }
            PaymentTransaction tx = txOpt.get();
            if (tx.getUser() == null || !tx.getUser().getId().equals(userId)) {
                log.warn("Ownership mismatch for LMS order {}", razorpayOrderId);
                return false;
            }

            boolean isMockOrder = razorpayOrderId.startsWith("order_mock_");
            boolean isValid;
            if (isMockOrder && isDevMockCheckoutEnabled()) {
                isValid = true;
            } else {
                JSONObject options = new JSONObject();
                options.put("razorpay_order_id", razorpayOrderId);
                options.put("razorpay_payment_id", razorpayPaymentId);
                options.put("razorpay_signature", razorpaySignature);
                isValid = Utils.verifyPaymentSignature(options, razorpayKeySecret);
            }

            if (isValid) {
                if (tx.getStatus() == PaymentTransactionStatus.SUCCESS) {
                    return true; // Idempotency check: Already processed
                }
                activateTransaction(tx, razorpayPaymentId, razorpaySignature);
                return true;
            } else {
                return false;
            }
        } catch (RazorpayException e) {
            log.error("Error verifying payment signature", e);
            return false;
        }
    }

    @Transactional
    public void handleWebhook(String payload, String signature) {
        try {
            if (signature == null || signature.isBlank() || isUnconfiguredKey(razorpayWebhookSecret)) {
                throw new SecurityException("Missing signature or unconfigured webhook secret");
            }
            boolean isValid = Utils.verifyWebhookSignature(payload, signature, razorpayWebhookSecret);
            if (!isValid) {
                log.error("Invalid Razorpay webhook signature");
                throw new SecurityException("Invalid webhook signature");
            }

            JSONObject jsonPayload = new JSONObject(payload);
            String event = jsonPayload.getString("event");

            if ("payment.captured".equals(event)) {
                JSONObject paymentEntity = jsonPayload.getJSONObject("payload").getJSONObject("payment").getJSONObject("entity");
                String orderId = paymentEntity.optString("order_id", "");
                String paymentId = paymentEntity.optString("id", "");
                int capturedAmountPaise = paymentEntity.optInt("amount", -1);
                String currency = paymentEntity.optString("currency", "");

                // 1. Check & Process LMS Course Purchases
                Optional<PaymentTransaction> lmsTxOpt = paymentTransactionRepository.findByRazorpayOrderId(orderId);
                if (lmsTxOpt.isPresent()) {
                    PaymentTransaction tx = lmsTxOpt.get();
                    if (tx.getStatus() == PaymentTransactionStatus.SUCCESS) {
                        return;
                    }
                    if (!"INR".equalsIgnoreCase(currency) || tx.getAmount() == null || capturedAmountPaise != tx.getAmount()) {
                        // Manual reconciliation note: log ERROR with orderId/paymentId and return 200 to prevent Razorpay retry storm.
                        log.error("RECONCILIATION_REQUIRED: LMS webhook amount/currency mismatch for orderId={}, paymentId={}, expectedPaise={}, gotPaise={}, currency={}",
                                orderId, paymentId, tx.getAmount(), capturedAmountPaise, currency);
                        return;
                    }
                    activateTransaction(tx, paymentId, null);
                    return;
                }

                // 2. Check & Process PrepLens Learn Subscriptions
                Optional<com.devlens.learn.entity.LearnTransaction> learnTxOpt = learnTransactionRepository.findByRazorpayOrderId(orderId);
                if (learnTxOpt.isPresent()) {
                    com.devlens.learn.entity.LearnTransaction learnTx = learnTxOpt.get();
                    if ("SUCCESS".equalsIgnoreCase(learnTx.getStatus())) {
                        return;
                    }
                    int expectedPaise = (learnTx.getAmount() != null ? learnTx.getAmount() : 0) * 100;
                    if (!"INR".equalsIgnoreCase(currency) || expectedPaise <= 0 || capturedAmountPaise != expectedPaise) {
                        // Manual reconciliation note: log ERROR with orderId/paymentId and return 200 to prevent Razorpay retry storm.
                        log.error("RECONCILIATION_REQUIRED: Learn webhook amount/currency mismatch for orderId={}, paymentId={}, expectedPaise={}, gotPaise={}, currency={}",
                                orderId, paymentId, expectedPaise, capturedAmountPaise, currency);
                        return;
                    }
                    learnPaymentService.activateFromVerifiedWebhook(orderId, paymentId);
                    log.info("Activated PrepLens Learn subscription via Razorpay Webhook for Order: {}", orderId);
                    return;
                }

                log.warn("Razorpay Webhook orderId [{}] not found in LMS or Learn transactions", orderId);
            }
        } catch (SecurityException e) {
            throw e;
        } catch (RazorpayException e) {
            log.error("Failed to verify Razorpay webhook signature", e);
            throw new SecurityException("Webhook verification failed", e);
        } catch (Exception e) {
            log.error("Error processing webhook payload", e);
            throw new RuntimeException("Error processing webhook", e);
        }
    }

    private void activateTransaction(PaymentTransaction tx, String paymentId, String signature) {
        tx.setRazorpayPaymentId(paymentId);
        if (signature != null) {
            tx.setRazorpaySignature(signature);
        }
        tx.setStatus(PaymentTransactionStatus.SUCCESS);
        paymentTransactionRepository.save(tx);

        if (tx.getCourse() != null) {
            if (enrollmentRepository.findByUserIdAndCourseId(tx.getUser().getId(), tx.getCourse().getId()).isEmpty()) {
                Enrollment enrollment = new Enrollment();
                enrollment.setUser(tx.getUser());
                enrollment.setCourse(tx.getCourse());
                enrollment.setStatus(EnrollmentStatus.ACTIVE);
                enrollmentRepository.save(enrollment);
            }
        } else if (tx.getPlanType() != null && tx.getPlanType().startsWith("DEV_PRO")) {
            User user = tx.getUser();
            user.setSubscriptionPlan("PRO");
            userRepository.save(user);
            log.info("Activated Dev Pro ({}) for user {}", tx.getPlanType(), user.getEmail());
        }
    }
}
