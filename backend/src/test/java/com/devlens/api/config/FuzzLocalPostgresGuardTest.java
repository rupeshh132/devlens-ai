package com.devlens.api.config;

import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertThrows;

class FuzzLocalPostgresGuardTest {

    @Test
    void fuzzGuardRejectsRemoteHostWrongPortMultiHostQueryOverrideAndProdProfile() {
        MockEnvironment fuzzEnv = new MockEnvironment().withProperty("spring.profiles.active", "fuzz");
        fuzzEnv.setActiveProfiles("fuzz");

        assertThrows(IllegalStateException.class,
                () -> FuzzLocalPostgresGuardAndSeeder.validateEnvironmentAndUrl(fuzzEnv, "jdbc:postgresql://evil.com:5433/x"));
        assertThrows(IllegalStateException.class,
                () -> FuzzLocalPostgresGuardAndSeeder.validateEnvironmentAndUrl(fuzzEnv, "jdbc:postgresql://localhost:5432/x"));
        assertThrows(IllegalStateException.class,
                () -> FuzzLocalPostgresGuardAndSeeder.validateEnvironmentAndUrl(fuzzEnv, "jdbc:postgresql://localhost:5433,evil.com:5433/x"));
        assertThrows(IllegalStateException.class,
                () -> FuzzLocalPostgresGuardAndSeeder.validateEnvironmentAndUrl(fuzzEnv, "jdbc:postgresql://localhost:5433/x?host=evil.com"));

        MockEnvironment prodEnv = new MockEnvironment();
        prodEnv.setActiveProfiles("fuzz", "prod");
        assertThrows(IllegalStateException.class,
                () -> FuzzLocalPostgresGuardAndSeeder.validateEnvironmentAndUrl(prodEnv, "jdbc:postgresql://localhost:5433/devlens_test"));
    }

    @Test
    void fuzzGuardAllowsLocalhostAnd127001OnPort5433WithoutProdProfile() {
        MockEnvironment fuzzEnv = new MockEnvironment();
        fuzzEnv.setActiveProfiles("fuzz");

        assertDoesNotThrow(() -> FuzzLocalPostgresGuardAndSeeder.validateEnvironmentAndUrl(fuzzEnv, "jdbc:postgresql://localhost:5433/devlens_test"));
        assertDoesNotThrow(() -> FuzzLocalPostgresGuardAndSeeder.validateEnvironmentAndUrl(fuzzEnv, "jdbc:postgresql://127.0.0.1:5433/devlens_test"));
    }
}
