-- Phase 5: Ownership column on learn_mock_tests for private student Custom Mini-Tests
ALTER TABLE learn_mock_tests
    ADD COLUMN IF NOT EXISTS created_by_user_id UUID REFERENCES learn_users(id) ON DELETE CASCADE;

CREATE INDEX IF NOT EXISTS idx_learn_mock_tests_owner_created
    ON learn_mock_tests (created_by_user_id, created_at);
