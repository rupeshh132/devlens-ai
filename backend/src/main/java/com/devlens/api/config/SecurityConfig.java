package com.devlens.api.config;

import com.devlens.api.security.CustomUserDetailsService;
import com.devlens.api.security.JwtAuthenticationFilter;
import com.devlens.api.security.oauth2.CustomOidcUserService;
import com.devlens.api.security.oauth2.HttpCookieOAuth2AuthorizationRequestRepository;
import com.devlens.api.security.oauth2.OAuth2LoginSuccessHandler;
import com.devlens.api.security.oauth2.OAuth2UserService;
import com.devlens.api.security.oauth2.OAuthPortalContextFilter;
import com.devlens.api.security.oauth2.OAuthProperties;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.filter.CorsFilter;
import java.util.Arrays;

import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    @Value("${FRONTEND_URL:https://preplens.in,https://www.preplens.in}")
    private String frontendUrl;

    @Value("${app.cors.allowed-origins:}")
    private String extraCorsOrigins;

    @Value("${app.rate-limit.enforce:true}")
    private boolean rateLimitEnforce;

    @Value("${app.rate-limit.cloudflare-origin-secret:}")
    private String cloudflareOriginSecret;


    private final JwtAuthenticationFilter jwtAuthFilter;
    private final CustomUserDetailsService userDetailsService;
    private final OAuth2UserService oAuth2UserService;
    private final CustomOidcUserService customOidcUserService;
    private final OAuth2LoginSuccessHandler oAuth2LoginSuccessHandler;
    private final OAuthPortalContextFilter oAuthPortalContextFilter;
    private final HttpCookieOAuth2AuthorizationRequestRepository cookieAuthorizationRequestRepository;
    private final OAuthProperties oAuthProperties;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
            .csrf(AbstractHttpConfigurer::disable)
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .headers(headers -> headers
                .frameOptions(frame -> frame.disable())
                .contentSecurityPolicy(csp -> csp.policyDirectives("frame-ancestors 'self' https://preplens.in https://www.preplens.in"))
                .contentTypeOptions(org.springframework.security.config.Customizer.withDefaults())
                .referrerPolicy(ref -> ref.policy(org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN))
                .httpStrictTransportSecurity(hsts -> hsts.includeSubDomains(true).maxAgeInSeconds(31536000))
                .addHeaderWriter(new org.springframework.security.web.header.writers.StaticHeadersWriter("Permissions-Policy", "camera=(), microphone=(), geolocation=()"))
            )
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/v1/auth/**", "/api/v1/learn/auth/**", "/api/v1/learn/content/**", "/api/v1/learn/pyq/**", "/api/v1/certificates/verify/**", "/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html", "/actuator/health", "/actuator/info", "/api/v1/webhooks/**").permitAll()
                .requestMatchers("/api/v1/users/me").hasAnyRole("USER", "ADMIN")
                .requestMatchers("/api/v1/learn/admin/**", "/api/v1/admin/**", "/api/v1/users/**").hasRole("ADMIN")
                .requestMatchers("/api/v1/learn/**").hasAnyRole("LEARN_USER", "ADMIN")
                .requestMatchers(
                        "/api/v1/user/**",
                        "/api/v1/analyses/**",
                        "/api/v1/dashboard/**",
                        "/api/v1/repositories/**",
                        "/api/v1/courses/**",
                        "/api/v1/gamification/**",
                        "/api/v1/payments/**",
                        "/api/v1/interviews/**",
                        "/api/v1/resumes/**",
                        "/api/v1/roadmaps/**",
                        "/api/v1/skill-gap/**",
                        "/api/v1/certificates/**"
                ).hasAnyRole("USER", "ADMIN")
                .anyRequest().authenticated()
            )
            .exceptionHandling(exceptions -> exceptions
                .authenticationEntryPoint(new org.springframework.security.web.authentication.HttpStatusEntryPoint(org.springframework.http.HttpStatus.UNAUTHORIZED))
            )
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authenticationProvider(authenticationProvider())
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class)
            .addFilterAfter(new com.devlens.api.security.RequestSizeLimitFilter(), JwtAuthenticationFilter.class)
            .addFilterAfter(new com.devlens.api.security.RateLimitFilter(rateLimitEnforce, cloudflareOriginSecret), com.devlens.api.security.RequestSizeLimitFilter.class)
            .addFilterBefore(oAuthPortalContextFilter, org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestRedirectFilter.class)
            .oauth2Login(oauth2 -> oauth2
                .authorizationEndpoint(authEndpoint -> authEndpoint
                    .authorizationRequestRepository(cookieAuthorizationRequestRepository)
                )
                .userInfoEndpoint(userInfo -> userInfo
                    .userService(oAuth2UserService)
                    .oidcUserService(customOidcUserService)
                )
                .successHandler(oAuth2LoginSuccessHandler)
                .failureHandler((request, response, exception) -> {
                    String portal = OAuthPortalContextFilter.readPortal(request);
                    OAuthPortalContextFilter.clearCookies(response);
                    cookieAuthorizationRequestRepository.clearAuthorizationRequestCookie(request, response);
                    String rawMsg = exception != null && exception.getMessage() != null ? exception.getMessage() : "";
                    String errorCode = rawMsg.contains("access_denied") ? "access_denied" : "oauth_failed";
                    String failureUrl = org.springframework.web.util.UriComponentsBuilder
                            .fromUriString(oAuthProperties.getRedirectUri())
                            .queryParam("portal", portal)
                            .queryParam("error", errorCode)
                            .encode()
                            .build()
                            .toUriString();
                    response.sendRedirect(failureUrl);
                })
            );
            
        return http.build();
    }

    @Bean
    public AuthenticationProvider authenticationProvider() {
        DaoAuthenticationProvider authProvider = new DaoAuthenticationProvider();
        authProvider.setUserDetailsService(userDetailsService);
        authProvider.setPasswordEncoder(passwordEncoder());
        return authProvider;
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public org.springframework.web.cors.CorsConfigurationSource corsConfigurationSource() {
        org.springframework.web.cors.CorsConfiguration configuration = new org.springframework.web.cors.CorsConfiguration();
        
        java.util.List<String> allowedOrigins = new java.util.ArrayList<>();
        for (String raw : new String[]{frontendUrl, extraCorsOrigins}) {
            if (raw != null && !raw.isBlank()) {
                for (String origin : raw.split(",")) {
                    String trimmed = origin.trim();
                    if (!trimmed.isEmpty() && !allowedOrigins.contains(trimmed)) {
                        allowedOrigins.add(trimmed);
                    }
                }
            }
        }
        
        configuration.setAllowedOrigins(allowedOrigins);
        configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "OPTIONS", "PATCH"));
        configuration.setAllowedHeaders(Arrays.asList("*"));
        configuration.setExposedHeaders(Arrays.asList("Authorization", "Set-Cookie"));
        configuration.setAllowCredentials(true);
        configuration.setMaxAge(3600L);
        org.springframework.web.cors.UrlBasedCorsConfigurationSource source = new org.springframework.web.cors.UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }

    @Bean
    public CorsFilter corsFilter() {
        return new CorsFilter(corsConfigurationSource());
    }
}
