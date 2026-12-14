package com.devlens.api.config;

import com.devlens.api.entity.User;
import com.devlens.api.entity.UserRole;
import com.devlens.api.entity.UserStatus;
import com.devlens.api.repository.UserRepository;
import com.devlens.learn.entity.LearnUser;
import com.devlens.learn.repository.LearnUserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.net.URI;
import java.util.Arrays;
import java.util.Set;

@Slf4j
@Component
@Profile("fuzz")
@RequiredArgsConstructor
public class FuzzLocalPostgresGuardAndSeeder implements CommandLineRunner {

    private static final String FUZZ_PASSWORD = "FuzzTestPassword!123";
    private static final Set<String> ALLOWED_HOSTS = Set.of("localhost", "127.0.0.1");

    private final UserRepository userRepository;
    private final LearnUserRepository learnUserRepository;
    private final PasswordEncoder passwordEncoder;
    private final Environment environment;

    @Value("${spring.datasource.url:}")
    private String datasourceUrl;

    @Override
    public void run(String... args) {
        validateEnvironmentAndUrl(environment, datasourceUrl);

        seedCoreUser("fuzz-user@preplens.local", "Fuzz", "User", UserRole.USER);
        seedCoreUser("fuzz-admin@preplens.local", "Fuzz", "Admin", UserRole.ADMIN);
        seedLearnUser("fuzz-student@preplens.local", "Fuzz Student");

        log.info("[FUZZ_SEED] Verified local PostgreSQL 5433 guard and seeded USER, LEARN_USER, and ADMIN fuzz accounts.");
    }

    static void validateEnvironmentAndUrl(Environment env, String url) {
        if (env != null && Arrays.asList(env.getActiveProfiles()).contains("prod")) {
            throw new IllegalStateException("ABORTED: @Profile(\"fuzz\") cannot run alongside the prod profile.");
        }
        validateLocalPostgresJdbcUrl(url);
    }

    static void validateLocalPostgresJdbcUrl(String url) {
        if (url == null || !url.startsWith("jdbc:")) {
            throw new IllegalStateException("ABORTED: Invalid JDBC URL for fuzz profile: " + url);
        }
        String stripped = url.substring("jdbc:".length());
        URI uri = URI.create(stripped);
        String authority = uri.getRawAuthority();
        if (authority == null || authority.contains(",")) {
            throw new IllegalStateException("ABORTED: Multi-host or empty JDBC authority is forbidden in fuzz profile: " + url);
        }
        String query = uri.getRawQuery();
        if (query != null) {
            for (String param : query.split("&")) {
                String key = param.split("=", 2)[0].trim().toLowerCase();
                if ("host".equals(key)) {
                    throw new IllegalStateException("ABORTED: Query parameter host override is forbidden in fuzz profile: " + url);
                }
            }
        }
        String host = uri.getHost() != null ? uri.getHost().toLowerCase() : "";
        int port = uri.getPort();
        if (!"postgresql".equalsIgnoreCase(uri.getScheme()) || !ALLOWED_HOSTS.contains(host) || port != 5433) {
            throw new IllegalStateException(
                    "ABORTED: @Profile(\"fuzz\") requires PostgreSQL host in {localhost,127.0.0.1} and port 5433. Actual: " + url);
        }
    }

    private void seedCoreUser(String email, String firstName, String lastName, UserRole role) {
        if (userRepository.existsByEmailAndStatusNot(email, UserStatus.DELETED)) {
            return;
        }
        userRepository.save(User.builder()
                .email(email)
                .firstName(firstName)
                .lastName(lastName)
                .password(passwordEncoder.encode(FUZZ_PASSWORD))
                .role(role)
                .status(UserStatus.ACTIVE)
                .build());
    }

    private void seedLearnUser(String email, String fullName) {
        if (learnUserRepository.existsByEmail(email)) {
            return;
        }
        LearnUser student = new LearnUser();
        student.setEmail(email);
        student.setFullName(fullName);
        student.setPasswordHash(passwordEncoder.encode(FUZZ_PASSWORD));
        student.setSubscriptionPlan("FREE");
        learnUserRepository.save(student);
    }
}
