-- V504: Add topic/subtopic/quiz structure to LMS modules and dual-certificate support (Course Completion + Virtual Internship)

ALTER TABLE module
    ADD COLUMN IF NOT EXISTS topic_group VARCHAR(255),
    ADD COLUMN IF NOT EXISTS subtopics_json JSONB,
    ADD COLUMN IF NOT EXISTS quiz_data JSONB,
    ADD COLUMN IF NOT EXISTS estimated_minutes INTEGER DEFAULT 45;

ALTER TABLE certificates
    ADD COLUMN IF NOT EXISTS certificate_type VARCHAR(40) NOT NULL DEFAULT 'COURSE_COMPLETION',
    ADD COLUMN IF NOT EXISTS project_title VARCHAR(255),
    ADD COLUMN IF NOT EXISTS project_repo_url VARCHAR(1024),
    ADD COLUMN IF NOT EXISTS project_deploy_url VARCHAR(1024);

DO $$
DECLARE
    constraint_name_var text;
BEGIN
    -- Drop legacy single (user_id, course_id) unique constraint so dual certificates can exist per user+course
    FOR constraint_name_var IN
        SELECT conname
        FROM pg_constraint c
        JOIN pg_class t ON c.conrelid = t.oid
        WHERE t.relname = 'certificates'
          AND c.contype = 'u'
          AND pg_get_constraintdef(c.oid) ~* '\(user_id,\s*course_id\)'
          AND c.conname <> 'uq_certificates_user_course_type'
    LOOP
        EXECUTE format('ALTER TABLE certificates DROP CONSTRAINT IF EXISTS %I', constraint_name_var);
    END LOOP;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'uq_certificates_user_course_type'
    ) THEN
        ALTER TABLE certificates
            ADD CONSTRAINT uq_certificates_user_course_type UNIQUE (user_id, course_id, certificate_type);
    END IF;
END $$;
