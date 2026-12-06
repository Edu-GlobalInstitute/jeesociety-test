-- Are the paper's figures present, and do their ids resolve?
--
-- Run against Neon. Read-only: nothing here writes.
--
-- Images are stored IN the database (question_images), and a question points
-- at one with image_url = '/papers/images/<id>'. So a figure can fail in two
-- different ways, and they need different fixes:
--
--   1. The question has no image_url at all -> nothing was ever attached.
--      Fix in the designer: the question shows no 🖼 marker.
--   2. The question has an image_url whose id is not in question_images ->
--      a dangling reference. The <img> 404s however correct the client is.
--
-- Query 3 is the one that matters. An empty result there means every figure
-- the paper references really exists.

-- 1. How many questions carry a figure at all?
SELECT
  t.id                                                        AS test_id,
  t.name,
  t.status,
  count(*)                                                    AS questions,
  count(*) FILTER (WHERE q.image_url IS NOT NULL)             AS with_figure,
  count(*) FILTER (WHERE q.solution_image_url IS NOT NULL)    AS with_solution_figure
FROM tests t
JOIN questions q ON q.test_id = t.id
GROUP BY t.id, t.name, t.status
ORDER BY t.id;

-- 2. How many image rows exist, and how big are they?
SELECT
  count(*)                              AS images_stored,
  pg_size_pretty(sum(octet_length(body))) AS total_bytes,
  min(octet_length(body))               AS smallest,
  max(octet_length(body))               AS largest
FROM question_images;

-- 3. THE IMPORTANT ONE: figures referenced by a question but missing from
--    question_images. Every row here is a diagram a student cannot see.
--    An empty result is the answer you want.
SELECT
  q.test_id,
  q.question_ref,
  q.image_url,
  'question figure' AS which
FROM questions q
WHERE q.image_url IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM question_images i
     WHERE q.image_url = '/papers/images/' || i.id
  )
UNION ALL
SELECT
  q.test_id,
  q.question_ref,
  q.solution_image_url,
  'solution figure'
FROM questions q
WHERE q.solution_image_url IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM question_images i
     WHERE q.solution_image_url = '/papers/images/' || i.id
  )
ORDER BY test_id, question_ref;

-- 4. Any image_url not in the expected shape. The clients resolve
--    '/papers/images/<id>' against the API; anything else either points
--    somewhere external (fine, if it is https) or is malformed (not fine).
SELECT test_id, question_ref, image_url
FROM questions
WHERE image_url IS NOT NULL
  AND image_url !~ '^/papers/images/[0-9a-f]{16,64}$'
  AND image_url !~ '^https://'
ORDER BY test_id, question_ref;
