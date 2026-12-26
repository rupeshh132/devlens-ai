package com.devlens.api.controller.payment;

import com.devlens.api.dto.payment.CreateOrderRequestDto;
import com.devlens.api.dto.payment.VerifyPaymentRequestDto;
import com.devlens.api.security.UserPrincipal;
import com.devlens.api.service.payment.PaymentService;
import com.razorpay.RazorpayException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Collections;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/payments")
@RequiredArgsConstructor
@Slf4j
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping("/create-order")
    public ResponseEntity<Map<String, Object>> createOrder(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @RequestBody CreateOrderRequestDto dto) {
        try {
            Map<String, Object> payload = paymentService.createCourseOrderPayload(userPrincipal.getId(), dto.getCourseId());
            return ResponseEntity.ok(payload);
        } catch (RazorpayException e) {
            log.error("Payment gateway error creating order for user {}", userPrincipal.getId(), e);
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Collections.singletonMap("error", "Payment gateway temporarily unavailable."));
        } catch (IllegalStateException e) {
            String msg = e.getMessage() != null ? e.getMessage() : "";
            if (msg.contains("already enrolled")) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(Collections.singletonMap("error", "You are already enrolled in this course."));
            }
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Collections.singletonMap("error", "Payment service is currently unavailable."));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Collections.singletonMap("error", "Invalid course or user request."));
        }
    }

    @PostMapping("/dev-pro/create-order")
    public ResponseEntity<Map<String, Object>> createDevProOrder(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @RequestBody(required = false) Map<String, String> body) {
        try {
            String billingCycle = body != null ? body.get("billingCycle") : "monthly";
            Map<String, Object> payload = paymentService.createDevProOrderPayload(userPrincipal.getId(), billingCycle);
            return ResponseEntity.ok(payload);
        } catch (RazorpayException e) {
            log.error("Payment gateway error creating Dev Pro order for user {}", userPrincipal.getId(), e);
            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Collections.singletonMap("error", "Payment gateway temporarily unavailable."));
        } catch (IllegalStateException e) {
            String msg = e.getMessage() != null ? e.getMessage() : "";
            if (msg.contains("Already subscribed")) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(Collections.singletonMap("error", "Your Dev Pro plan is already active."));
            }
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(Collections.singletonMap("error", "Payment service is currently unavailable."));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Collections.singletonMap("error", "Invalid billing cycle or user request."));
        }
    }

    @PostMapping("/verify")
    public ResponseEntity<Map<String, String>> verifyPayment(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @RequestBody VerifyPaymentRequestDto dto) {
        boolean isValid = paymentService.verifyPayment(
                userPrincipal.getId(),
                dto.getRazorpayOrderId(),
                dto.getRazorpayPaymentId(),
                dto.getRazorpaySignature()
        );

        if (isValid) {
            return ResponseEntity.ok(Collections.singletonMap("status", "success"));
        } else {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Collections.singletonMap("status", "verification_failed"));
        }
    }
}
