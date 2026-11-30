-- V509: Replace dead/unavailable or off-topic YouTube embed URLs across all 4 Developer Academy tracks with live-verified embeddable tutorial videos

-- Track 1: Full Stack Java Development
UPDATE module SET
    content_url = 'https://www.youtube.com/embed/eIrMbAQSU34',
    subtopics_json = replace(subtopics_json::text, 'grEKMHjyxr8', 'eIrMbAQSU34')::jsonb
WHERE id = 'b0000000-0000-0000-0000-000000000001';

UPDATE module SET
    subtopics_json = replace(subtopics_json::text, 'Lx2g8kQ0g1g', 'Cw0J6jYJtzw')::jsonb
WHERE id = 'b0000000-0000-0000-0000-000000000002';

UPDATE module SET
    subtopics_json = replace(
        replace(subtopics_json::text, '8p0u-j8fX8A', '8SGI_XS5OPw'),
        'HubezEEEQrU', 'qw--VYLpxG4'
    )::jsonb
WHERE id = 'b0000000-0000-0000-0000-000000000003';

UPDATE module SET
    content_url = 'https://www.youtube.com/embed/ZKQWwCUEABY',
    subtopics_json = replace(
        replace(subtopics_json::text, 'mSnpq-64HnQ', 'ZKQWwCUEABY'),
        '9fcW1v3Y6hA', 'BNvEOnQXtII'
    )::jsonb
WHERE id = 'b0000000-0000-0000-0000-000000000004';

UPDATE module SET
    subtopics_json = replace(subtopics_json::text, '7t2alSnE2-I', 'FlIkga8riZw')::jsonb
WHERE id = 'b0000000-0000-0000-0000-000000000005';

UPDATE module SET
    subtopics_json = replace(subtopics_json::text, '7t2alSnE2-I', 'FlIkga8riZw')::jsonb
WHERE id = 'b0000000-0000-0000-0000-000000000103';

-- Track 2: DevOps & Cloud Engineering
UPDATE module SET
    subtopics_json = replace(subtopics_json::text, 'zRw0SKaK9s0', '-ERKMa89EFU')::jsonb
WHERE id = 'b0000000-0000-0000-0000-000000000007';

UPDATE module SET
    subtopics_json = replace(subtopics_json::text, 'Ul6FW4923jo', '5ZD-k7Ku_xY')::jsonb
WHERE id = 'b0000000-0000-0000-0000-000000000010';

-- Track 3: AI & Data Engineering
UPDATE module SET
    content_url = 'https://www.youtube.com/embed/7t2alSnE2-I',
    subtopics_json = replace(
        replace(subtopics_json::text, '0rsHGhft2eQ', '7t2alSnE2-I'),
        'tL1531A921M', 'y2cRcOPHL_U'
    )::jsonb
WHERE id = 'b0000000-0000-0000-0000-000000000014';

UPDATE module SET
    subtopics_json = replace(
        replace(subtopics_json::text, '8O-ZUXGcuWU', 'TxtK6NUUklQ'),
        'klTvEwg3oJ8', 'o_p49LywI34'
    )::jsonb
WHERE id = 'b0000000-0000-0000-0000-000000000015';

UPDATE module SET
    content_url = 'https://www.youtube.com/embed/o_p49LywI34',
    subtopics_json = replace(
        replace(subtopics_json::text, 'klTvEwg3oJ8', 'o_p49LywI34'),
        'FDBnyWNpmvk', 'JfSmffOyV-8'
    )::jsonb
WHERE id = 'b0000000-0000-0000-0000-000000000016';

UPDATE module SET
    subtopics_json = replace(
        replace(subtopics_json::text, 'L_Guz73e6fw', 'QlJdyjbAyE0'),
        'mE2kC7_1e9A', 'Arf7UwWjGyc'
    )::jsonb
WHERE id = 'b0000000-0000-0000-0000-000000000017';

UPDATE module SET
    content_url = 'https://www.youtube.com/embed/QlJdyjbAyE0',
    subtopics_json = replace(
        replace(subtopics_json::text, 'L_Guz73e6fw', 'QlJdyjbAyE0'),
        'bMknfKXIFA8', 'FlIkga8riZw'
    )::jsonb
WHERE id = 'b0000000-0000-0000-0000-000000000303';

-- Track 4: Full Stack MERN Development
UPDATE module SET
    subtopics_json = replace(
        replace(subtopics_json::text, '1S3R2W5iD7g', 'c2M-rlkkT5o'),
        'vx1C-X9w3aE', 'p934Gm7kj_Q'
    )::jsonb
WHERE id = 'b0000000-0000-0000-0000-000000000019';

UPDATE module SET
    subtopics_json = replace(subtopics_json::text, 'C5ot9dYOD5s', 'pEUwiD0kOmE')::jsonb
WHERE id = 'b0000000-0000-0000-0000-000000000023';

UPDATE module SET
    subtopics_json = replace(subtopics_json::text, '7t2alSnE2-I', 'WaqmFZL1Ykg')::jsonb
WHERE id = 'b0000000-0000-0000-0000-000000000403';
