package com.devlens.api.security.oauth2;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.ResponseCookie;
import org.springframework.lang.NonNull;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;

/**
 * Captures optional portal ("learn" vs "dev"), exam goal, and referral code query parameters
 * when initiating /oauth2/authorization/{provider} and persists them in short-lived SameSite=Lax
 * cookies on the backend origin so they survive the external provider redirect safely.
 */
@Component
public class OAuthPortalContextFilter extends OncePerRequestFilter {

    public static final String PORTAL_COOKIE = "preplens_oauth_portal";
    public static final String GOAL_COOKIE = "preplens_oauth_goal";
    public static final String REF_COOKIE = "preplens_oauth_ref";

    @Override
    protected void doFilterInternal(
            @NonNull HttpServletRequest request,
            @NonNull HttpServletResponse response,
            @NonNull FilterChain filterChain
    ) throws ServletException, IOException {
        String uri = request.getRequestURI();
        if (uri != null && uri.startsWith("/oauth2/authorization/")) {
            String portalParam = request.getParameter("portal");
            String portal = "learn".equalsIgnoreCase(portalParam) ? "learn" : "dev";
            addTempCookie(response, PORTAL_COOKIE, portal, request.isSecure());

            String goalParam = request.getParameter("goal");
            if (goalParam != null && !goalParam.isBlank()) {
                addTempCookie(
                        response,
                        GOAL_COOKIE,
                        URLEncoder.encode(goalParam.trim(), StandardCharsets.UTF_8),
                        request.isSecure()
                );
            } else {
                expireCookie(response, GOAL_COOKIE);
            }

            String refParam = request.getParameter("ref");
            if (refParam != null && !refParam.isBlank()) {
                addTempCookie(
                        response,
                        REF_COOKIE,
                        URLEncoder.encode(refParam.trim(), StandardCharsets.UTF_8),
                        request.isSecure()
                );
            } else {
                expireCookie(response, REF_COOKIE);
            }
        }

        filterChain.doFilter(request, response);
    }

    public static String readPortal(HttpServletRequest request) {
        String value = readCookieValue(request, PORTAL_COOKIE);
        return "learn".equalsIgnoreCase(value) ? "learn" : "dev";
    }

    public static String readGoal(HttpServletRequest request) {
        String value = readCookieValue(request, GOAL_COOKIE);
        if (value == null || value.isBlank()) return null;
        return URLDecoder.decode(value, StandardCharsets.UTF_8);
    }

    public static String readReferralCode(HttpServletRequest request) {
        String value = readCookieValue(request, REF_COOKIE);
        if (value == null || value.isBlank()) return null;
        return URLDecoder.decode(value, StandardCharsets.UTF_8);
    }

    public static void clearCookies(HttpServletResponse response) {
        expireCookie(response, PORTAL_COOKIE);
        expireCookie(response, GOAL_COOKIE);
        expireCookie(response, REF_COOKIE);
    }

    private static String readCookieValue(HttpServletRequest request, String name) {
        if (request == null || request.getCookies() == null) return null;
        return Arrays.stream(request.getCookies())
                .filter(c -> name.equals(c.getName()))
                .map(Cookie::getValue)
                .findFirst()
                .orElse(null);
    }

    private static void addTempCookie(HttpServletResponse response, String name, String value, boolean secure) {
        ResponseCookie cookie = ResponseCookie.from(name, value)
                .httpOnly(true)
                .secure(secure)
                .path("/")
                .maxAge(300)
                .sameSite("Lax")
                .build();
        response.addHeader("Set-Cookie", cookie.toString());
    }

    private static void expireCookie(HttpServletResponse response, String name) {
        ResponseCookie cookie = ResponseCookie.from(name, "")
                .httpOnly(true)
                .path("/")
                .maxAge(0)
                .sameSite("Lax")
                .build();
        response.addHeader("Set-Cookie", cookie.toString());
    }
}
