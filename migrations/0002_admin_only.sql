-- Lunex - تحويل من نظام حسابات عامة إلى دخول إداري واحد فقط (ADMIN_USER/ADMIN_PASS كأسرار بيئة)
-- آمن للتنفيذ سواء نُفّذ 0001_init.sql قبله أو لا (DROP IF EXISTS)

DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS users;

CREATE TABLE IF NOT EXISTS admin_sessions (
  token_hash  TEXT PRIMARY KEY,
  username    TEXT NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at  TEXT NOT NULL,
  user_agent  TEXT,
  ip          TEXT
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires_at ON admin_sessions(expires_at);
