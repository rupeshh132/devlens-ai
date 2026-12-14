CREATE TABLE IF NOT EXISTS learn_daily_challenges (
    challenge_date DATE PRIMARY KEY,
    question_id UUID NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS learn_daily_challenge_claims (
    id UUID PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES learn_users(id) ON DELETE CASCADE,
    challenge_date DATE NOT NULL,
    question_id UUID NOT NULL,
    selected_option VARCHAR(64),
    awarded_xp INTEGER NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_daily_challenge_user_date UNIQUE (user_id, challenge_date)
);

ALTER TABLE learn_users
    ADD COLUMN IF NOT EXISTS active_session_started_at TIMESTAMP,
    ADD COLUMN IF NOT EXISTS last_session_ping_at TIMESTAMP;
