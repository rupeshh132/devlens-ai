package com.devlens.api.security;

import com.devlens.api.repository.RefreshTokenRepository;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.Test;
import org.springframework.boot.autoconfigure.validation.ValidationAutoConfiguration;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.boot.env.YamlPropertySourceLoader;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.PropertySource;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;

class Batch2JwtHardeningProofTest {

    private static final String OLD_HARDCODED_DEFAULT =
            "defaultSecretKeyThatIsAtLeast32BytesLongForHS256Algorithm";

    @Configuration
    @EnableConfigurationProperties(JwtProperties.class)
    static class JwtPropsTestConfig {
    }

    @Test
    void startupFailsWhenJwtSecretMissingOrTooShort() {
        ApplicationContextRunner baseRunner = new ApplicationContextRunner()
                .withUserConfiguration(ValidationAutoConfiguration.class, JwtPropsTestConfig.class);

        // 1. Missing secret-key must fail context startup
        baseRunner.run(ctx -> assertThat(ctx).hasFailed());

        // 2. Short (<32 chars) secret-key must fail context startup
        baseRunner.withPropertyValues("security.jwt.secret-key=short-key")
                .run(ctx -> assertThat(ctx).hasFailed());

        // 3. >=32 chars succeeds
        baseRunner.withPropertyValues("security.jwt.secret-key=valid-test-secret-key-at-least-32-chars!!")
                .run(ctx -> assertThat(ctx).hasNotFailed());
    }

    @Test
    void tokenSignedWithOldDefaultKeyIsRejected() {
        JwtProperties props = new JwtProperties();
        props.setSecretKey("test-only-unique-secret-key-at-least-32-chars-long");
        JwtService jwtService = new JwtService(props);

        String forgedWithOldDefault = Jwts.builder()
                .subject(UUID.randomUUID().toString())
                .claim("role", "ADMIN")
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + 60_000))
                .signWith(Keys.hmacShaKeyFor(OLD_HARDCODED_DEFAULT.getBytes(StandardCharsets.UTF_8)))
                .compact();

        assertThrows(JwtException.class, () -> jwtService.extractUsername(forgedWithOldDefault));

        UserPrincipal principal = new UserPrincipal(
                UUID.randomUUID(), "u@test.com", "pw",
                List.of(new SimpleGrantedAuthority("ROLE_USER")),
                java.util.Collections.emptyMap()
        );
        String validToken = jwtService.generateToken(principal);
        assertThat(jwtService.isTokenValid(validToken, principal)).isTrue();
    }

    @Test
    void prodYmlBindsSecurityJwtAndRefreshExpirationAndTestProfileHasDistinctKey() throws Exception {
        YamlPropertySourceLoader loader = new YamlPropertySourceLoader();

        PropertySource<?> prod = loader.load("prod", new ClassPathResource("application-prod.yml")).get(0);
        PropertySource<?> dev = loader.load("dev", new ClassPathResource("application-dev.yml")).get(0);
        PropertySource<?> test = loader.load("test", new ClassPathResource("application-test.yml")).get(0);

        // Prod must bind security.jwt.secret-key to ${JWT_SECRET} (no fallback) and refresh-expiration
        assertThat(prod.getProperty("security.jwt.secret-key")).isEqualTo("${JWT_SECRET}");
        assertThat(prod.getProperty("security.jwt.refresh-expiration")).isEqualTo(604800000);

        // Test profile must define its own key distinct from old default, prod, and dev
        Object testKeyObj = test.getProperty("security.jwt.secret-key");
        assertThat(testKeyObj).isNotNull();
        String testKey = testKeyObj.toString();
        assertThat(testKey.length()).isGreaterThanOrEqualTo(32);
        assertThat(testKey).isNotEqualTo(OLD_HARDCODED_DEFAULT);
        assertThat(testKey).isNotEqualTo(String.valueOf(dev.getProperty("security.jwt.secret-key")));

        // Verify RefreshTokenService binds security.jwt.refresh-expiration
        new ApplicationContextRunner()
                .withBean(RefreshTokenRepository.class, () -> mock(RefreshTokenRepository.class))
                .withBean(RefreshTokenService.class)
                .withPropertyValues("security.jwt.refresh-expiration=604800000")
                .run(ctx -> {
                    RefreshTokenService rts = ctx.getBean(RefreshTokenService.class);
                    java.lang.reflect.Field f = RefreshTokenService.class.getDeclaredField("refreshTokenDurationMs");
                    f.setAccessible(true);
                    assertThat(f.getLong(rts)).isEqualTo(604800000L);
                });
    }
}
