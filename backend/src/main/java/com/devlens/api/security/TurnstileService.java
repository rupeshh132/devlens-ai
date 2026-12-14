package com.devlens.api.security;

import jakarta.annotation.PostConstruct;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;

import java.util.Arrays;
import java.util.Map;

@Slf4j
@Service
public class TurnstileService {

    private static final String SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

    @Value("${app.turnstile.enabled:false}")
    private boolean enabled;

    @Value("${app.turnstile.secret-key:}")
    private String secretKey;

    private final Environment environment;
    private final RestTemplate restTemplate = new RestTemplate();

    public TurnstileService(Environment environment) {
        this.environment = environment;
    }

    @PostConstruct
    public void validateProdConfig() {
        boolean isProd = Arrays.asList(environment.getActiveProfiles()).contains("prod");
        if (isProd && enabled && (secretKey == null || secretKey.isBlank() || secretKey.startsWith("1x0000"))) {
            throw new IllegalStateException("TURNSTILE_SECRET_KEY must be configured with a live secret in prod when app.turnstile.enabled=true");
        }
    }

    public void verifyOrThrow(String token, String remoteIp) {
        if (!enabled) {
            return;
        }
        if (token == null || token.isBlank()) {
            throw new AccessDeniedException("Bot verification token is required");
        }
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
            MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
            form.add("secret", secretKey);
            form.add("response", token.trim());
            if (remoteIp != null && !remoteIp.isBlank()) {
                form.add("remoteip", remoteIp);
            }
            ResponseEntity<Map> resp = restTemplate.postForEntity(SITEVERIFY_URL, new HttpEntity<>(form, headers), Map.class);
            Map<?, ?> body = resp.getBody();
            boolean success = body != null && Boolean.TRUE.equals(body.get("success"));
            if (!success) {
                throw new AccessDeniedException("Bot verification failed");
            }
        } catch (AccessDeniedException ex) {
            throw ex;
        } catch (Exception ex) {
            log.warn("Turnstile siteverify unavailable (failing open while rate limits remain active): {}", ex.getMessage());
        }
    }
}
