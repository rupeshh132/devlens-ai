-- V500: Seed verified YouTube VIDEO lectures for all Class 9 chapters/topics
-- and ensure every chapter across all courses has a Master Notes PDF link.

INSERT INTO learn_content_items (id, topic_id, type, title, content_url, is_free, order_index)
SELECT
    md5('v500-vid-' || lt.id::text)::uuid,
    lt.id,
    'VIDEO',
    ch.title || ' — ' || lt.title || ' (Video Lecture)',
    CASE
        -- Class 9 Science
        WHEN ch.subject_id = '99999999-1111-0000-0000-000000000009' THEN
            CASE
                WHEN lower(ch.title) LIKE '%matter in our%' THEN 'https://www.youtube.com/watch?v=LbhNCSntQyI'
                WHEN lower(ch.title) LIKE '%pure%' THEN 'https://www.youtube.com/watch?v=aSXeach0I4A'
                WHEN lower(ch.title) LIKE '%atom%' AND lower(ch.title) LIKE '%molecule%' THEN 'https://www.youtube.com/watch?v=jG3MHvLQmU8'
                WHEN lower(ch.title) LIKE '%cell%' OR lower(ch.title) LIKE '%fundamental unit%' THEN 'https://www.youtube.com/watch?v=2_zk9rG0k0w'
                WHEN lower(ch.title) LIKE '%force%' OR lower(ch.title) LIKE '%newton%' THEN 'https://www.youtube.com/watch?v=uOz2jyshMO8'
                WHEN lower(ch.title) LIKE '%work%' OR lower(ch.title) LIKE '%energy%' THEN 'https://www.youtube.com/watch?v=NOu2YoxVyvY'
                WHEN lower(ch.title) LIKE '%motion%' OR lower(ch.title) LIKE '%gravitation%' OR lower(ch.title) LIKE '%sound%' THEN 'https://www.youtube.com/watch?v=OpTma5DgzhE'
                ELSE 'https://www.youtube.com/watch?v=BeI58I7lftw'
            END
        -- Class 9 Mathematics
        WHEN ch.subject_id = '99999999-2222-0000-0000-000000000009' THEN
            CASE
                WHEN lower(ch.title) LIKE '%number system%' THEN 'https://www.youtube.com/watch?v=9Z1xEW3-T14'
                WHEN lower(ch.title) LIKE '%polynomial%' THEN 'https://www.youtube.com/watch?v=WiteEH5a0Eg'
                WHEN lower(ch.title) LIKE '%line%' AND lower(ch.title) LIKE '%angle%' THEN 'https://www.youtube.com/watch?v=Ab85MNomGrk'
                WHEN lower(ch.title) LIKE '%triangle%' AND lower(ch.title) NOT LIKE '%heron%' THEN 'https://www.youtube.com/watch?v=FnVgE5IF9jc'
                WHEN lower(ch.title) LIKE '%quadrilateral%' THEN 'https://www.youtube.com/watch?v=CHiwsOrCaOA'
                WHEN lower(ch.title) LIKE '%circle%' THEN 'https://www.youtube.com/watch?v=wey1enBKFt0'
                WHEN lower(ch.title) LIKE '%surface%' OR lower(ch.title) LIKE '%volume%' OR lower(ch.title) LIKE '%heron%' THEN 'https://www.youtube.com/watch?v=CqkDFwAZlC4'
                WHEN lower(ch.title) LIKE '%statistic%' THEN 'https://www.youtube.com/watch?v=n8N8D_vOIkg'
                ELSE 'https://www.youtube.com/watch?v=9Z1xEW3-T14'
            END
        -- Class 9 Social Science
        WHEN ch.subject_id = '99999999-3333-0000-0000-000000000009' THEN
            CASE
                WHEN lower(ch.title) LIKE '%french%' THEN 'https://www.youtube.com/watch?v=N4KswB4OA0c'
                WHEN lower(ch.title) LIKE '%socialism%' OR lower(ch.title) LIKE '%russian%' THEN 'https://www.youtube.com/watch?v=V1K-bhiaV9w'
                WHEN lower(ch.title) LIKE '%size%' AND lower(ch.title) LIKE '%location%' THEN 'https://www.youtube.com/watch?v=CDJ2ZI50KFk'
                WHEN lower(ch.title) LIKE '%physical features%' THEN 'https://www.youtube.com/watch?v=4Z5_ns52GJQ'
                WHEN lower(ch.title) LIKE '%democracy%' OR lower(ch.title) LIKE '%constitutional%' OR lower(ch.title) LIKE '%electoral%' OR lower(ch.title) LIKE '%institution%' OR lower(ch.title) LIKE '%rights%' THEN 'https://www.youtube.com/watch?v=4u2whEejeSI'
                ELSE 'https://www.youtube.com/watch?v=lnWopg0NZFI'
            END
        -- Class 9 English
        WHEN ch.subject_id = '99999999-4444-0000-0000-000000000009' THEN
            CASE
                WHEN lower(ch.title) LIKE '%moments%' OR ch.order_index >= 10 THEN 'https://www.youtube.com/watch?v=Hy-jvZCKJ0c'
                ELSE 'https://www.youtube.com/watch?v=053iZmrrZFA'
            END
    END,
    true,
    1
FROM learn_topics lt
JOIN learn_chapters ch ON lt.chapter_id = ch.id
WHERE ch.subject_id IN (
    '99999999-1111-0000-0000-000000000009',
    '99999999-2222-0000-0000-000000000009',
    '99999999-3333-0000-0000-000000000009',
    '99999999-4444-0000-0000-000000000009'
)
AND NOT EXISTS (
    SELECT 1 FROM learn_content_items lci
    WHERE lci.topic_id = lt.id AND UPPER(lci.type) = 'VIDEO'
)
ON CONFLICT (id) DO NOTHING;

-- Backfill NOTES_PDF items for every chapter across all courses that has topics but no NOTES_PDF yet
INSERT INTO learn_content_items (id, topic_id, type, title, content_url, is_free, order_index)
SELECT
    md5('v500-pdf-' || ch.id::text)::uuid,
    t.id,
    'NOTES_PDF',
    'Master Chapter Notes (PDF): ' || ch.title,
    '/api/v1/learn/content/chapters/' || ch.id || '/notes-pdf',
    true,
    99
FROM learn_chapters ch
JOIN LATERAL (
    SELECT id FROM learn_topics lt WHERE lt.chapter_id = ch.id ORDER BY lt.order_index ASC LIMIT 1
) t ON true
WHERE NOT EXISTS (
    SELECT 1
    FROM learn_content_items lci
    JOIN learn_topics lt2 ON lci.topic_id = lt2.id
    WHERE lt2.chapter_id = ch.id AND UPPER(lci.type) IN ('NOTES_PDF', 'PDF')
)
ON CONFLICT (id) DO NOTHING;
