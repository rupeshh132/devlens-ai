package com.devlens.learn.controller;

import com.devlens.learn.dto.LearnAuthResponse;
import com.devlens.learn.dto.LearnForgotPasswordRequest;
import com.devlens.learn.dto.LearnLoginRequest;
import com.devlens.learn.dto.LearnRegisterRequest;
import com.devlens.learn.dto.LearnResetPasswordRequest;
import com.devlens.learn.service.LearnAuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/learn/auth")
@RequiredArgsConstructor
public class LearnAuthController {

    private final LearnAuthService learnAuthService;
    private final com.devlens.api.service.OtpService otpService;
    private final com.devlens.api.security.TurnstileService turnstileService;

    @PostMapping("/request-otp")
    public ResponseEntity<?> requestOtp(
            @Valid @RequestBody com.devlens.api.dto.OtpRequest request,
            @RequestHeader(value = "X-Turnstile-Token", required = false) String turnstileToken,
            jakarta.servlet.http.HttpServletRequest httpRequest) {
        turnstileService.verifyOrThrow(turnstileToken, httpRequest.getRemoteAddr());
        try {
            otpService.generateAndSendOtp(request.getEmail(), httpRequest.getRemoteAddr());
            return ResponseEntity.ok().body(java.util.Map.of(
                "message", "OTP sent successfully to " + request.getEmail(),
                "email", request.getEmail()
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(java.util.Map.of("message", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(503).body(java.util.Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/register")
    public ResponseEntity<?> register(
            @Valid @RequestBody LearnRegisterRequest request,
            @RequestHeader(value = "X-Turnstile-Token", required = false) String turnstileToken,
            jakarta.servlet.http.HttpServletRequest httpRequest) {
        turnstileService.verifyOrThrow(turnstileToken, httpRequest.getRemoteAddr());
        if (!otpService.verifyOtp(request.getEmail(), request.getOtp())) {
            return ResponseEntity.badRequest().body("Invalid or expired OTP");
        }
        return ResponseEntity.ok(learnAuthService.register(request));
    }

    @PostMapping("/login")
    public ResponseEntity<LearnAuthResponse> login(
            @Valid @RequestBody LearnLoginRequest request,
            @RequestHeader(value = "X-Turnstile-Token", required = false) String turnstileToken,
            jakarta.servlet.http.HttpServletRequest httpRequest) {
        turnstileService.verifyOrThrow(turnstileToken, httpRequest.getRemoteAddr());
        return ResponseEntity.ok(learnAuthService.login(request));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<?> forgotPassword(
            @Valid @RequestBody LearnForgotPasswordRequest request,
            @RequestHeader(value = "X-Turnstile-Token", required = false) String turnstileToken,
            jakarta.servlet.http.HttpServletRequest httpRequest) {
        turnstileService.verifyOrThrow(turnstileToken, httpRequest.getRemoteAddr());
        try {
            learnAuthService.requestPasswordResetOtp(request.getEmail());
            return ResponseEntity.ok(java.util.Map.of(
                    "message", "If a student account exists with that email, a 6-digit reset OTP has been sent."
            ));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(java.util.Map.of("message", e.getMessage()));
        } catch (IllegalStateException e) {
            return ResponseEntity.status(503).body(java.util.Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@Valid @RequestBody LearnResetPasswordRequest request) {
        learnAuthService.resetPasswordWithOtp(request.getEmail(), request.getOtp(), request.getNewPassword());
        return ResponseEntity.ok(java.util.Map.of(
                "message", "Password updated successfully. You can now sign in with your new password."
        ));
    }

    @GetMapping("/me")
    public ResponseEntity<?> me(org.springframework.security.core.Authentication auth) {
        if (auth == null || !auth.isAuthenticated() || "anonymousUser".equals(auth.getName())) {
            return ResponseEntity.status(401).body(java.util.Map.of("message", "Unauthorized"));
        }
        try {
            java.util.UUID userId = java.util.UUID.fromString(auth.getName());
            return ResponseEntity.ok(learnAuthService.getStudentSummaryById(userId));
        } catch (Exception e) {
            return ResponseEntity.status(401).body(java.util.Map.of("message", "Invalid student session"));
        }
    }

    @PostMapping("/logout")
    public ResponseEntity<?> logout() {
        org.springframework.security.core.Authentication auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getName() != null && !auth.getName().equals("anonymousUser")) {
            learnAuthService.clearActiveJwt(auth.getName());
        }
        return ResponseEntity.ok().body("Logged out successfully");
    }
}
