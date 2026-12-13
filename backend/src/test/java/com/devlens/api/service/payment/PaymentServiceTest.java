package com.devlens.api.service.payment;

import com.devlens.api.entity.User;
import com.devlens.api.entity.lms.Course;
import com.devlens.api.entity.payment.PaymentTransaction;
import com.devlens.api.repository.UserRepository;
import com.devlens.api.repository.lms.CourseRepository;
import com.devlens.api.repository.lms.EnrollmentRepository;
import com.devlens.api.repository.payment.PaymentTransactionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import org.springframework.mock.env.MockEnvironment;

@ExtendWith(MockitoExtension.class)
class PaymentServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private CourseRepository courseRepository;
    @Mock
    private PaymentTransactionRepository paymentTransactionRepository;
    @Mock
    private EnrollmentRepository enrollmentRepository;

    @InjectMocks
    private PaymentService paymentService;

    @BeforeEach
    void setUp() {
        ReflectionTestUtils.setField(paymentService, "razorpayKeyId", "test_key_id");
        ReflectionTestUtils.setField(paymentService, "razorpayKeySecret", "test_key_secret");
    }

    @Test
    void testVerifyPayment_InvalidSignature() {
        String orderId = "order_test_123";
        String paymentId = "pay_test_456";
        String invalidSignature = "invalid_hash";

        UUID userId = UUID.randomUUID();
        User u = new User();
        u.setId(userId);
        PaymentTransaction tx = new PaymentTransaction();
        tx.setUser(u);
        tx.setCourse(new Course());
        tx.setRazorpayOrderId(orderId);

        when(paymentTransactionRepository.findByRazorpayOrderId(orderId)).thenReturn(Optional.of(tx));

        boolean result = paymentService.verifyPayment(userId, orderId, paymentId, invalidSignature);

        assertFalse(result);
        verify(enrollmentRepository, never()).save(any());
    }

    @Test
    void testCreateOrder_DevSandboxGeneratesMockOrderAndBlocksInProd() throws Exception {
        UUID userId = UUID.randomUUID();
        UUID courseId = UUID.randomUUID();
        User user = new User();
        user.setId(userId);
        Course course = new Course();
        course.setId(courseId);
        course.setTitle("Master in Full Stack Java Development");
        course.setPrice(99900);

        ReflectionTestUtils.setField(paymentService, "razorpayKeyId", "dummy_razorpay_key");
        ReflectionTestUtils.setField(paymentService, "razorpayKeySecret", "dummy_razorpay_secret");

        MockEnvironment prodEnv = new MockEnvironment().withProperty("dummy", "1");
        prodEnv.setActiveProfiles("prod");
        ReflectionTestUtils.setField(paymentService, "environment", prodEnv);
        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(courseRepository.findById(courseId)).thenReturn(Optional.of(course));
        when(enrollmentRepository.findByUserIdAndCourseId(userId, courseId)).thenReturn(Optional.empty());
        assertThrows(com.razorpay.RazorpayException.class, () -> paymentService.createOrder(userId, courseId));

        MockEnvironment devEnv = new MockEnvironment();
        devEnv.setActiveProfiles("dev");
        ReflectionTestUtils.setField(paymentService, "environment", devEnv);
        var payload = paymentService.createCourseOrderPayload(userId, courseId);
        String orderId = String.valueOf(payload.get("orderId"));
        assertTrue(orderId.startsWith("order_mock_"));
        assertEquals("demo", payload.get("mode"));
    }
}
