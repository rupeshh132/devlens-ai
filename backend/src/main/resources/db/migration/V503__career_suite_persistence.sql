ALTER TABLE resumes
    ADD COLUMN IF NOT EXISTS verified_skills_match DOUBLE PRECISION,
    ADD COLUMN IF NOT EXISTS github_languages VARCHAR(500);

ALTER TABLE interview_sessions
    ADD COLUMN IF NOT EXISTS evaluation_data JSONB;
