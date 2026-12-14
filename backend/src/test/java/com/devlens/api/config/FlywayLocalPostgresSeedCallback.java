package com.devlens.api.config;

import org.flywaydb.core.api.callback.Callback;
import org.flywaydb.core.api.callback.Context;
import org.flywaydb.core.api.callback.Event;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

import java.sql.Statement;

/**
 * Test-only Flyway callback for empty local PostgreSQL 5433 runs.
 * V43/V45/V60/V83 hardcode a Class 10 exam_type_id generated on the original Supabase DB;
 * aliasing it right after V41 lets V1..V516 run from scratch without altering production migration checksums.
 */
@Configuration
@Profile("test")
@ConditionalOnProperty(name = "spring.flyway.enabled", havingValue = "true")
public class FlywayLocalPostgresSeedCallback {

    @Bean
    public Callback localPostgresLegacyExamTypeAliasCallback() {
        return new Callback() {
            @Override
            public boolean supports(Event event, Context context) {
                return event == Event.AFTER_EACH_MIGRATE
                        && context.getMigrationInfo() != null
                        && "41".equals(context.getMigrationInfo().getVersion().getVersion());
            }

            @Override
            public boolean canHandleInTransaction(Event event, Context context) {
                return true;
            }

            @Override
            public void handle(Event event, Context context) {
                try (Statement st = context.getConnection().createStatement()) {
                    st.execute("""
                            INSERT INTO learn_exam_types (id, name, slug, full_name, category, required_plan, display_order)
                            VALUES
                            ('65d29b56-f973-43b6-9a6e-98a908c0940e', 'Class 10', 'class-10-seed-alias', 'CBSE / Foundation - Class 10', 'SCHOOL', 'SCHOOL', 10),
                            ('303d9917-55e9-4f81-8a0f-129ba4c01aef', 'Class 11', 'class-11-seed-alias', 'CBSE / State Boards - Class 11', 'SCHOOL', 'SCHOOL', 11),
                            ('e334760b-a4d0-4843-9234-a0ab75684ff3', 'Class 12', 'class-12-seed-alias', 'CBSE / State Boards - Class 12', 'SCHOOL', 'SCHOOL', 12)
                            ON CONFLICT (id) DO NOTHING
                            """);
                } catch (Exception ex) {
                    throw new IllegalStateException("Failed to seed legacy Class 10 exam_type_id alias after V41", ex);
                }
            }

            @Override
            public String getCallbackName() {
                return "localPostgresLegacyExamTypeAliasCallback";
            }
        };
    }
}
