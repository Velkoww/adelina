-- Вход само с потребителско име и парола (без кодове по имейл).
-- Потребителите се добавят ръчно в базата (вижте docs/BLOG-PANEL.md) – паролите не се пазят в хранилището.
DROP TABLE IF EXISTS login_codes;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS login_attempts;
CREATE TABLE users (
  username TEXT PRIMARY KEY COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  must_change INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  username TEXT NOT NULL COLLATE NOCASE,
  expires INTEGER NOT NULL
);
CREATE TABLE login_attempts (
  username TEXT NOT NULL COLLATE NOCASE,
  ip_hash TEXT NOT NULL,
  ok INTEGER NOT NULL,
  at INTEGER NOT NULL
);
CREATE INDEX login_attempts_at ON login_attempts (at);
