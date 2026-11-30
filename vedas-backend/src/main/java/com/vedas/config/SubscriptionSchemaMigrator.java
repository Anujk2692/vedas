package com.vedas.config;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Ensures legacy single-column unique constraint/index on subscription_accounts(account_key)
 * is dropped so the same accountKey can hold independent per-module subscriptions.
 */
@Component
public class SubscriptionSchemaMigrator implements ApplicationRunner {

    private final JdbcTemplate jdbcTemplate;

    public SubscriptionSchemaMigrator(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @Override
    public void run(ApplicationArguments args) {
        try {
            jdbcTemplate.execute("DROP INDEX IF EXISTS idx_sub_account_key");
        } catch (Exception ignored) {}

        // PostgreSQL: drop any auto-generated unique constraint solely on account_key
        try {
            List<String> constraints = jdbcTemplate.queryForList(
                    """
                    SELECT tc.constraint_name
                    FROM information_schema.table_constraints tc
                    JOIN information_schema.constraint_column_usage ccu
                      ON tc.constraint_name = ccu.constraint_name
                    WHERE tc.table_name = 'subscription_accounts'
                      AND tc.constraint_type = 'UNIQUE'
                    GROUP BY tc.constraint_name
                    HAVING COUNT(*) = 1 AND MAX(ccu.column_name) = 'account_key'
                    """,
                    String.class
            );
            for (String c : constraints) {
                if (c != null && c.matches("[a-zA-Z0-9_]+")) {
                    jdbcTemplate.execute("ALTER TABLE subscription_accounts DROP CONSTRAINT IF EXISTS " + c);
                }
            }
        } catch (Exception ignored) {}
    }
}
