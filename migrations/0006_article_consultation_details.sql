-- Sync only the outdated phrases in the existing first-session article with
-- the already-approved static copy (60 minutes, near NDK).
-- Do not overwrite any other edits or update rows already corrected by the author.
UPDATE articles
SET body = replace(replace(body,
  'Срещата продължава около 50 минути.', 'Срещата продължава 60 минути.'),
  'Може да е на живо в кабинета на Петте кьошета или онлайн.',
  'Може да е на живо в кабинета до НДК или онлайн.'),
  updated_at = datetime('now')
WHERE slug = 'parva-sreshta-s-psiholog'
  AND (instr(body, 'Срещата продължава около 50 минути.') > 0
    OR instr(body, 'Може да е на живо в кабинета на Петте кьошета или онлайн.') > 0);
