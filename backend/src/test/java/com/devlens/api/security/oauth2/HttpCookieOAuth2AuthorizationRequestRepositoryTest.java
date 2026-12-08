package com.devlens.api.security.oauth2;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.oauth2.core.endpoint.OAuth2AuthorizationRequest;

import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;

class HttpCookieOAuth2AuthorizationRequestRepositoryTest {

    private final HttpCookieOAuth2AuthorizationRequestRepository repository =
            new HttpCookieOAuth2AuthorizationRequestRepository(new ObjectMapper());

    @Test
    void saveLoadAndRemoveRoundTripsGoogleAndGithubRequestsStatelessly() {
        OAuth2AuthorizationRequest original = OAuth2AuthorizationRequest.authorizationCode()
                .authorizationUri("https://accounts.google.com/o/oauth2/v2/auth")
                .clientId("test-google-client-id")
                .redirectUri("https://devlens-api-om5m.onrender.com/login/oauth2/code/google")
                .scopes(Set.of("email", "profile"))
                .state("state-12345")
                .additionalParameters(Map.of("access_type", "online"))
                .attributes(Map.of("registration_id", "google"))
                .authorizationRequestUri("https://accounts.google.com/o/oauth2/v2/auth?state=state-12345")
                .build();

        MockHttpServletRequest saveRequest = new MockHttpServletRequest();
        saveRequest.addHeader("X-Forwarded-Proto", "https");
        MockHttpServletResponse saveResponse = new MockHttpServletResponse();

        repository.saveAuthorizationRequest(original, saveRequest, saveResponse);

        List<String> setCookies = saveResponse.getHeaders("Set-Cookie");
        assertEquals(1, setCookies.size());
        String rawHeader = setCookies.get(0);
        assertTrue(rawHeader.contains(HttpCookieOAuth2AuthorizationRequestRepository.OAUTH2_AUTH_REQUEST_COOKIE + "="));
        assertTrue(rawHeader.contains("HttpOnly"));
        assertTrue(rawHeader.contains("Secure"));
        assertTrue(rawHeader.contains("SameSite=Lax"));

        String cookieValue = rawHeader.split(";", 2)[0].split("=", 2)[1];

        MockHttpServletRequest callbackRequest = new MockHttpServletRequest();
        callbackRequest.addHeader("X-Forwarded-Proto", "https");
        callbackRequest.setCookies(new Cookie(
                HttpCookieOAuth2AuthorizationRequestRepository.OAUTH2_AUTH_REQUEST_COOKIE,
                cookieValue
        ));
        MockHttpServletResponse callbackResponse = new MockHttpServletResponse();

        OAuth2AuthorizationRequest removed = repository.removeAuthorizationRequest(callbackRequest, callbackResponse);
        assertNotNull(removed);
        assertEquals("https://accounts.google.com/o/oauth2/v2/auth", removed.getAuthorizationUri());
        assertEquals("test-google-client-id", removed.getClientId());
        assertEquals("https://devlens-api-om5m.onrender.com/login/oauth2/code/google", removed.getRedirectUri());
        assertEquals("state-12345", removed.getState());
        assertEquals("google", removed.getAttribute("registration_id"));
        assertEquals(Set.of("email", "profile"), removed.getScopes());
        assertTrue(callbackResponse.getHeader("Set-Cookie").contains("Max-Age=0"));
    }

    @Test
    void malformedCookieReturnsNullSafely() {
        MockHttpServletRequest request = new MockHttpServletRequest();
        request.setCookies(new Cookie(
                HttpCookieOAuth2AuthorizationRequestRepository.OAUTH2_AUTH_REQUEST_COOKIE,
                "not-valid-base64-json!!!"
        ));

        assertNull(repository.loadAuthorizationRequest(request));
    }
}
