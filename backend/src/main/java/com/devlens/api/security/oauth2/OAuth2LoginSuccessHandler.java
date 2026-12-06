package com.devlens.api.security.oauth2;

import com.devlens.api.dto.AuthResponse;
import com.devlens.api.security.AuthenticationService;
import com.devlens.api.security.UserPrincipal;
import com.devlens.learn.dto.LearnAuthResponse;
import com.devlens.learn.security.LearnUserPrincipal;
import com.devlens.learn.service.LearnAuthService;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.context.annotation.Lazy;
import org.springframework.http.ResponseCookie;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;

@Component
public class OAuth2LoginSuccessHandler extends SimpleUrlAuthenticationSuccessHandler {

    private final AuthenticationService authenticationService;
    private final LearnAuthService learnAuthService;
    private final OAuthProperties oAuthProperties;

    public OAuth2LoginSuccessHandler(
            @Lazy AuthenticationService authenticationService,
            @Lazy LearnAuthService learnAuthService,
            OAuthProperties oAuthProperties
    ) {
        this.authenticationService = authenticationService;
        this.learnAuthService = learnAuthService;
        this.oAuthProperties = oAuthProperties;
    }

    @Override
    public void onAuthenticationSuccess(
            HttpServletRequest request,
            HttpServletResponse response,
            Authentication authentication
    ) throws IOException, ServletException {
        OAuthPortalContextFilter.clearCookies(response);

        Object principal = authentication.getPrincipal();
        if (principal instanceof LearnUserPrincipal learnPrincipal) {
            LearnAuthResponse learnAuth = learnAuthService.completeOAuthLogin(learnPrincipal.getId());
            String targetUrl = UriComponentsBuilder.fromUriString(oAuthProperties.getRedirectUri())
                    .queryParam("portal", "learn")
                    .queryParam("token", learnAuth.getToken())
                    .build()
                    .toUriString();
            getRedirectStrategy().sendRedirect(request, response, targetUrl);
            return;
        }

        UserPrincipal userPrincipal = (UserPrincipal) principal;

        String deviceId = request.getHeader("User-Agent");
        if (deviceId == null || deviceId.isBlank()) {
            deviceId = "OAuth2-Device";
        } else if (deviceId.length() > 250) {
            deviceId = deviceId.substring(0, 250);
        }

        AuthResponse authResponse = authenticationService.loginWithOAuth(userPrincipal, deviceId);

        ResponseCookie cookie = authenticationService.createHttpOnlyCookie(authResponse.getRefreshToken());
        response.addHeader("Set-Cookie", cookie.toString());

        String targetUrl = UriComponentsBuilder.fromUriString(oAuthProperties.getRedirectUri())
                .queryParam("portal", "dev")
                .queryParam("token", authResponse.getAccessToken())
                .build()
                .toUriString();

        getRedirectStrategy().sendRedirect(request, response, targetUrl);
    }
}
