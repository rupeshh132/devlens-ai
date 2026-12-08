package com.devlens.api.security.oauth2;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseCookie;
import org.springframework.security.oauth2.client.web.AuthorizationRequestRepository;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationRequest;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Base64;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;

/**
 * Stateless, SameSite=Lax cookie-backed OAuth2 AuthorizationRequestRepository.
 *
 * Spring Security's default HttpSessionOAuth2AuthorizationRequestRepository fails under
 * SessionCreationPolicy.STATELESS or when Render/browser cross-site redirects drop JSESSIONID.
 * Serializing the OAuth2AuthorizationRequest as Base64URL-encoded JSON avoids Java
 * deserialization vulnerabilities while keeping Google & GitHub OAuth2 callbacks reliable.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class HttpCookieOAuth2AuthorizationRequestRepository
        implements AuthorizationRequestRepository<OAuth2AuthorizationRequest> {

    public static final String OAUTH2_AUTH_REQUEST_COOKIE = "preplens_oauth2_auth_request";
    private static final int COOKIE_EXPIRE_SECONDS = 180;

    private final ObjectMapper objectMapper;

    @Override
    public OAuth2AuthorizationRequest loadAuthorizationRequest(HttpServletRequest request) {
        return readCookieValue(request, OAUTH2_AUTH_REQUEST_COOKIE)
                .map(this::deserialize)
                .orElse(null);
    }

    @Override
    public void saveAuthorizationRequest(
            OAuth2AuthorizationRequest authorizationRequest,
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        boolean secure = isSecureRequest(request);
        if (authorizationRequest == null) {
            expireCookie(response, secure);
            return;
        }

        String serialized = serialize(authorizationRequest);
        ResponseCookie cookie = ResponseCookie.from(OAUTH2_AUTH_REQUEST_COOKIE, serialized)
                .httpOnly(true)
                .secure(secure)
                .path("/")
                .maxAge(COOKIE_EXPIRE_SECONDS)
                .sameSite("Lax")
                .build();
        response.addHeader("Set-Cookie", cookie.toString());
    }

    @Override
    public OAuth2AuthorizationRequest removeAuthorizationRequest(
            HttpServletRequest request,
            HttpServletResponse response
    ) {
        OAuth2AuthorizationRequest authRequest = loadAuthorizationRequest(request);
        expireCookie(response, isSecureRequest(request));
        return authRequest;
    }

    public void clearAuthorizationRequestCookie(HttpServletRequest request, HttpServletResponse response) {
        expireCookie(response, isSecureRequest(request));
    }

    private void expireCookie(HttpServletResponse response, boolean secure) {
        ResponseCookie cookie = ResponseCookie.from(OAUTH2_AUTH_REQUEST_COOKIE, "")
                .httpOnly(true)
                .secure(secure)
                .path("/")
                .maxAge(0)
                .sameSite("Lax")
                .build();
        response.addHeader("Set-Cookie", cookie.toString());
    }

    private boolean isSecureRequest(HttpServletRequest request) {
        if (request == null) return false;
        if (request.isSecure()) return true;
        String forwardedProto = request.getHeader("X-Forwarded-Proto");
        return forwardedProto != null && forwardedProto.toLowerCase().contains("https");
    }

    private java.util.Optional<String> readCookieValue(HttpServletRequest request, String name) {
        if (request == null || request.getCookies() == null) {
            return java.util.Optional.empty();
        }
        return Arrays.stream(request.getCookies())
                .filter(c -> name.equals(c.getName()))
                .map(Cookie::getValue)
                .filter(v -> v != null && !v.isBlank())
                .findFirst();
    }

    private String serialize(OAuth2AuthorizationRequest authRequest) {
        try {
            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("authorizationUri", authRequest.getAuthorizationUri());
            payload.put("clientId", authRequest.getClientId());
            payload.put("redirectUri", authRequest.getRedirectUri());
            payload.put("scopes", authRequest.getScopes());
            payload.put("state", authRequest.getState());
            payload.put("additionalParameters", authRequest.getAdditionalParameters());
            payload.put("authorizationRequestUri", authRequest.getAuthorizationRequestUri());
            payload.put("attributes", authRequest.getAttributes());

            byte[] jsonBytes = objectMapper.writeValueAsBytes(payload);
            return Base64.getUrlEncoder().withoutPadding().encodeToString(jsonBytes);
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to serialize OAuth2AuthorizationRequest", ex);
        }
    }

    @SuppressWarnings("unchecked")
    private OAuth2AuthorizationRequest deserialize(String encoded) {
        try {
            byte[] jsonBytes = Base64.getUrlDecoder().decode(encoded);
            String json = new String(jsonBytes, StandardCharsets.UTF_8);
            Map<String, Object> payload = objectMapper.readValue(json, new TypeReference<>() {});

            String authorizationUri = (String) payload.get("authorizationUri");
            String clientId = (String) payload.get("clientId");
            if (authorizationUri == null || clientId == null) {
                return null;
            }

            OAuth2AuthorizationRequest.Builder builder = OAuth2AuthorizationRequest.authorizationCode()
                    .authorizationUri(authorizationUri)
                    .clientId(clientId);

            if (payload.get("redirectUri") instanceof String redirectUri) {
                builder.redirectUri(redirectUri);
            }
            if (payload.get("state") instanceof String state) {
                builder.state(state);
            }
            if (payload.get("authorizationRequestUri") instanceof String requestUri) {
                builder.authorizationRequestUri(requestUri);
            }
            if (payload.get("scopes") instanceof Collection<?> rawScopes) {
                Set<String> scopes = new LinkedHashSet<>();
                for (Object s : rawScopes) {
                    if (s != null) scopes.add(s.toString());
                }
                builder.scopes(scopes);
            }
            if (payload.get("additionalParameters") instanceof Map<?, ?> rawParams) {
                Map<String, Object> params = new LinkedHashMap<>();
                rawParams.forEach((k, v) -> {
                    if (k != null) params.put(k.toString(), v);
                });
                builder.additionalParameters(params);
            }
            if (payload.get("attributes") instanceof Map<?, ?> rawAttrs) {
                Map<String, Object> attrs = new LinkedHashMap<>();
                rawAttrs.forEach((k, v) -> {
                    if (k != null) attrs.put(k.toString(), v);
                });
                builder.attributes(attrs);
            }

            return builder.build();
        } catch (Exception ex) {
            log.warn("Ignoring malformed OAuth2 authorization request cookie: {}", ex.getMessage());
            return null;
        }
    }
}
