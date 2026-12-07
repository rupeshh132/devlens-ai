package com.devlens.api.db;

import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.*;

class FlywayMigrationIntegrityTest {

    private static final Pattern VERSIONED_NAME = Pattern.compile("^V(\\d+)__.+\\.sql$");

    @Test
    void allFlywayMigrationsHaveUniqueVersionNumbersAndNonEmptySql() throws Exception {
        Path migrationDir = Path.of("src/main/resources/db/migration");
        assertTrue(Files.isDirectory(migrationDir), "Flyway migration directory must exist");

        List<Path> sqlFiles;
        try (Stream<Path> walk = Files.list(migrationDir)) {
            sqlFiles = walk.filter(p -> p.getFileName().toString().endsWith(".sql")).toList();
        }

        assertFalse(sqlFiles.isEmpty(), "Expected Flyway SQL migration files");

        Map<Integer, String> seenVersions = new HashMap<>();
        for (Path file : sqlFiles) {
            String name = file.getFileName().toString();
            Matcher m = VERSIONED_NAME.matcher(name);
            assertTrue(m.matches(), "Invalid Flyway migration filename format: " + name);

            int version = Integer.parseInt(m.group(1));
            String previous = seenVersions.putIfAbsent(version, name);
            assertNull(previous, "Duplicate Flyway version V" + version + ": " + previous + " and " + name);

            String content = Files.readString(file);
            assertFalse(content.isBlank(), "Migration SQL file must not be blank: " + name);
        }
    }
}
