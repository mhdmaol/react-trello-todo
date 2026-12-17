INSERT INTO sections (title, position)
SELECT starter.title, starter.position
FROM (
  SELECT 'Urgent' AS title, 0 AS position
  UNION ALL
  SELECT 'Next Up' AS title, 1 AS position
  UNION ALL
  SELECT 'Someday' AS title, 2 AS position
) AS starter
WHERE NOT EXISTS (SELECT 1 FROM sections LIMIT 1);
