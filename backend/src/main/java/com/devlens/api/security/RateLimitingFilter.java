package com.devlens.api.security;

import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Filter to limit API requests per IP address using Bucket4j with bounded memory eviction.
 * Standard endpoints: 100 requests / minute
 * AI/Auth/OTP endpoints: 10 requests / minute
 */
@Component
@Slf4j
public class RateLimitingFilter extends OncePerRequestFilter {

    private static final int MAX_BUCKET_CACHE_SIZE = 10_000;
    private static final long BUCKET_IDLE_EVICT_MS = Duration.ofMinutes(15).toMillis();

    private record BucketEntry(Bucket bucket, long lastAccessMs) {}

    private final Map<String, BucketEntry> standardBuckets = new ConcurrentHashMap<>();
    private final Map<String, BucketEntry> strictBuckets = new ConcurrentHashMap<>();

    private Bucket createNewStandardBucket() {
        Bandwidth limit = Bandwidth.builder()
                .capacity(100)
                .refillGreedy(100, Duration.ofMinutes(1))
                .build();
        return Bucket.builder().addLimit(limit).build();
    }

    private Bucket createNewStrictBucket() {
        Bandwidth limit = Bandwidth.builder()
                .capacity(10)
                .refillGreedy(10, Duration.ofMinutes(1))
                .build();
        return Bucket.builder().addLimit(limit).build();
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain) throws ServletException, IOException {
        String uri = request.getRequestURI();

        // Skip rate limiting for static assets or non-API routes
        if (uri == null || !uri.startsWith("/api/")) {
            filterChain.doFilter(request, response);
            return;
        }

        String clientIp = getClientIP(request);
        boolean isStrictEndpoint = isStrictEndpoint(uri);
        long now = System.currentTimeMillis();

        Map<String, BucketEntry> targetMap = isStrictEndpoint ? strictBuckets : standardBuckets;
        if (targetMap.size() >= MAX_BUCKET_CACHE_SIZE) {
            evictStaleEntries(targetMap, now);
        }

        BucketEntry entry = targetMap.compute(clientIp, (k, existing) -> {
            if (existing == null) {
                return new BucketEntry(isStrictEndpoint ? createNewStrictBucket() : createNewStandardBucket(), now);
            }
            return new BucketEntry(existing.bucket(), now);
        });

        if (entry.bucket().tryConsume(1)) {
            filterChain.doFilter(request, response);
        } else {
            log.warn("Rate limit exceeded for IP: {} on endpoint: {}", clientIp, uri);
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setContentType("application/json");
            response.getWriter().write("{\"error\": \"Too many requests. Please try again later.\"}");
        }
    }

    private void evictStaleEntries(Map<String, BucketEntry> map, long now) {
        map.entrySet().removeIf(e -> (now - e.getValue().lastAccessMs()) > BUCKET_IDLE_EVICT_MS);
        if (map.size() >= MAX_BUCKET_CACHE_SIZE) {
            map.clear();
        }
    }

    boolean isStrictEndpoint(String uri) {
        return uri.contains("/auth/request-otp") ||
               uri.contains("/auth/forgot-password") ||
               uri.contains("/auth/reset-password") ||
               uri.contains("/auth/login") ||
               uri.contains("/analysis") ||
               uri.contains("/llm") ||
               uri.contains("/interview") ||
               uri.contains("/learn/ai") ||
               uri.contains("/resume") ||
               uri.contains("/roadmap") ||
               uri.contains("/skill-gap");
    }

    String getClientIP(HttpServletRequest request) {
        String xfHeader = request.getHeader("X-Forwarded-For");
        String candidate = null;
        if (xfHeader != null && !xfHeader.isBlank()) {
            candidate = xfHeader.split(",")[0].trim();
        } else {
            String realIp = request.getHeader("X-Real-IP");
            if (realIp != null && !realIp.isBlank()) {
                candidate = realIp.trim();
            }
        }
        if (candidate != null && !candidate.isBlank() && candidate.length() <= 64 && candidate.matches("[0-9a-fA-F.:]+")) {
            return candidate;
        }
        String remote = request.getRemoteAddr();
        return remote != null ? remote : "unknown";
    }
}
