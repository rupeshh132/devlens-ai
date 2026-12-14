package com.devlens.api.security;

import com.devlens.learn.security.LearnUserPrincipal;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ReadListener;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletInputStream;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.BufferedReader;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicInteger;

@Slf4j
public class RateLimitFilter extends OncePerRequestFilter {

    private final boolean enforce;
    private final String cloudflareOriginSecret;
    private final ObjectMapper objectMapper = new ObjectMapper();

    private final Cache<String, AtomicInteger> minuteCounters = Caffeine.newBuilder()
            .maximumSize(20_000)
            .expireAfterWrite(Duration.ofMinutes(1))
            .build();
    private final Cache<String, Boolean> ipSampleLog = Caffeine.newBuilder()
            .maximumSize(1_000)
            .expireAfterWrite(Duration.ofMinutes(5))
            .build();

    public RateLimitFilter(boolean enforce, String cloudflareOriginSecret) {
        this.enforce = enforce;
        this.cloudflareOriginSecret = cloudflareOriginSecret;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        String path = request.getRequestURI();
        if (path == null || path.startsWith("/api/v1/webhooks") || path.startsWith("/actuator")) {
            filterChain.doFilter(request, response);
            return;
        }

        HttpServletRequest effectiveRequest = request;
        String emailKey = null;
        if (isEmailAuthEndpoint(path) && "POST".equalsIgnoreCase(request.getMethod())) {
            CachedBodyRequestWrapper wrapped = new CachedBodyRequestWrapper(request, 64 * 1024);
            effectiveRequest = wrapped;
            emailKey = extractEmail(wrapped.getCachedBody());
        }

        String clientIp = resolveClientIp(effectiveRequest);
        if (!enforce && ipSampleLog.getIfPresent("sampled") == null) {
            ipSampleLog.put("sampled", Boolean.TRUE);
            log.info("[RATE_LIMIT_SHADOW_IP] remoteAddr={} resolvedIp={} hasXff={} hasCfIp={}",
                    request.getRemoteAddr(), clientIp,
                    request.getHeader("X-Forwarded-For") != null,
                    request.getHeader("CF-Connecting-IP") != null);
        }
        String actorKey = resolveActorKey(clientIp);

        int limit;
        String bucketKey;
        if (path.startsWith("/api/v1/auth") || path.startsWith("/api/v1/learn/auth")) {
            if (emailKey != null) {
                limit = 10;
                bucketKey = "auth-email-ip:" + emailKey + ":" + clientIp;
            } else {
                limit = 30;
                bucketKey = "auth-ip:" + clientIp;
            }
        } else if (path.endsWith("/notes-pdf") || path.endsWith("/meta-pdf") || path.contains("/mock-tests/") && path.endsWith("/pdf")) {
            limit = 10;
            bucketKey = "pdf:" + actorKey;
        } else if (path.endsWith("/check") || path.endsWith("/access-url")) {
            limit = 30;
            bucketKey = "check-url:" + actorKey;
        } else if (path.startsWith("/api/v1/learn/ai")) {
            limit = 10;
            bucketKey = "ai:" + actorKey;
        } else if (path.startsWith("/api/v1/learn/content") || path.startsWith("/api/v1/learn/pyq")) {
            limit = 300;
            bucketKey = "catalog:" + actorKey;
        } else {
            filterChain.doFilter(effectiveRequest, response);
            return;
        }

        AtomicInteger counter = minuteCounters.get(bucketKey, k -> new AtomicInteger(0));
        int current = counter.incrementAndGet();
        if (current > limit) {
            if (!enforce) {
                log.warn("[RATE_LIMIT_SHADOW] WOULD_BLOCK key={} path={} count={} limit={}", bucketKey, path, current, limit);
            } else {
                log.warn("[RATE_LIMIT_BLOCK] key={} path={} count={} limit={}", bucketKey, path, current, limit);
                response.setStatus(429);
                response.setHeader("Retry-After", "60");
                response.setContentType("application/json");
                response.getWriter().write("{\"status\":429,\"error\":\"Too Many Requests\",\"message\":\"Rate limit exceeded. Please try again shortly.\"}");
                return;
            }
        }

        filterChain.doFilter(effectiveRequest, response);
    }

    public String resolveClientIp(HttpServletRequest request) {
        if (cloudflareOriginSecret != null && !cloudflareOriginSecret.isBlank()) {
            String originHeader = request.getHeader("X-Origin-Verify");
            String cfIp = request.getHeader("CF-Connecting-IP");
            if (cloudflareOriginSecret.equals(originHeader) && cfIp != null && !cfIp.isBlank()) {
                return cfIp.trim();
            }
        }
        return request.getRemoteAddr() != null ? request.getRemoteAddr() : "unknown";
    }

    private String resolveActorKey(String clientIp) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.isAuthenticated() && !(auth instanceof AnonymousAuthenticationToken)) {
            Object principal = auth.getPrincipal();
            if (principal instanceof UserPrincipal up) {
                return "user:" + up.getId();
            }
            if (principal instanceof LearnUserPrincipal lp) {
                return "learn:" + lp.getId();
            }
            return "auth:" + auth.getName();
        }
        return "ip:" + clientIp;
    }

    private boolean isEmailAuthEndpoint(String path) {
        return path.endsWith("/login") || path.endsWith("/request-otp") || path.endsWith("/forgot-password");
    }

    private String extractEmail(byte[] body) {
        if (body == null || body.length == 0) return null;
        try {
            JsonNode node = objectMapper.readTree(body);
            if (node != null && node.hasNonNull("email")) {
                String e = node.get("email").asText("").trim().toLowerCase();
                return e.isEmpty() ? null : e;
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    static class CachedBodyRequestWrapper extends HttpServletRequestWrapper {
        private final byte[] cachedBody;

        CachedBodyRequestWrapper(HttpServletRequest request, int maxBytes) throws IOException {
            super(request);
            this.cachedBody = request.getInputStream().readNBytes(maxBytes);
        }

        byte[] getCachedBody() {
            return cachedBody;
        }

        @Override
        public ServletInputStream getInputStream() {
            ByteArrayInputStream bais = new ByteArrayInputStream(cachedBody);
            return new ServletInputStream() {
                @Override public boolean isFinished() { return bais.available() == 0; }
                @Override public boolean isReady() { return true; }
                @Override public void setReadListener(ReadListener readListener) {}
                @Override public int read() { return bais.read(); }
            };
        }

        @Override
        public BufferedReader getReader() {
            return new BufferedReader(new InputStreamReader(getInputStream(), StandardCharsets.UTF_8));
        }
    }
}
