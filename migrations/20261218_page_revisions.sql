CREATE TABLE IF NOT EXISTS page_revisions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  path TEXT NOT NULL,
  edits TEXT NOT NULL,
  published INTEGER NOT NULL DEFAULT 0,
  editor TEXT NOT NULL,
  created TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS page_revisions_path ON page_revisions(path, published, id);
