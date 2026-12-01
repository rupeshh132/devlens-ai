-- V513__add_duration_seconds_to_learn_topics_and_content.sql
-- Adds exact duration tracking (in seconds) to syllabus topics and individual video/note content items,
-- and backfills existing timestamped YouTube segment URLs (e.g. &t=410s&end=555s).

ALTER TABLE learn_content_items
    ADD COLUMN IF NOT EXISTS duration_seconds INTEGER;

ALTER TABLE learn_topics
    ADD COLUMN IF NOT EXISTS duration_seconds INTEGER;

-- Backfill exact segment durations from URLs containing &end=<secs> (with optional &t= or &start=)
UPDATE learn_content_items
SET duration_seconds = (
    CAST(substring(content_url FROM '[?&]end=([0-9]+)s?(?:&|$)') AS INTEGER)
    - COALESCE(CAST(substring(content_url FROM '[?&](?:t|start)=([0-9]+)s?(?:&|$)') AS INTEGER), 0)
)
WHERE type = 'VIDEO'
  AND duration_seconds IS NULL
  AND substring(content_url FROM '[?&]end=([0-9]+)s?(?:&|$)') IS NOT NULL
  AND CAST(substring(content_url FROM '[?&]end=([0-9]+)s?(?:&|$)') AS INTEGER)
      > COALESCE(CAST(substring(content_url FROM '[?&](?:t|start)=([0-9]+)s?(?:&|$)') AS INTEGER), 0);

-- Propagate summed direct video durations to parent learn_topics
UPDATE learn_topics t
SET duration_seconds = agg.total_secs
FROM (
    SELECT topic_id, SUM(duration_seconds) AS total_secs
    FROM learn_content_items
    WHERE type = 'VIDEO' AND duration_seconds IS NOT NULL AND duration_seconds > 0
    GROUP BY topic_id
) agg
WHERE t.id = agg.topic_id
  AND t.duration_seconds IS NULL;
