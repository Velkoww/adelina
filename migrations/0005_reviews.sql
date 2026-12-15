-- Отзиви, изпратени през сайта. Показват се публично само след одобрение в панела.
CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  rating INTEGER NOT NULL DEFAULT 5,
  text TEXT NOT NULL,
  lang TEXT NOT NULL DEFAULT 'bg',
  status TEXT NOT NULL DEFAULT 'pending',   -- pending | approved | hidden
  ip_hash TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS reviews_status ON reviews (status, created_at DESC);
