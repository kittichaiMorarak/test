-- ═══════════════════════════════════════════════════════════
--  USERS TABLE (auth-service)
-- ═══════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS users (
  id            SERIAL PRIMARY KEY,
  username      VARCHAR(50)  UNIQUE NOT NULL,
  email         VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role          VARCHAR(20)  DEFAULT 'member',
  created_at    TIMESTAMP    DEFAULT NOW(),
  last_login    TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);

-- ═══════════════════════════════════════════════════════════
--  LOGS TABLE (auth-service)
-- ═══════════════════════════════════════════════════════════
CREATE TABLE IF NOT EXISTS logs (
  id         SERIAL       PRIMARY KEY,
  level      VARCHAR(10)  NOT NULL,
  event      VARCHAR(100) NOT NULL,
  user_id    INTEGER,
  message    TEXT,
  meta       JSONB,
  created_at TIMESTAMP    DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_logs_level      ON logs(level);
CREATE INDEX IF NOT EXISTS idx_logs_user_id    ON logs(user_id);
CREATE INDEX IF NOT EXISTS idx_logs_created_at ON logs(created_at DESC);

-- ═══════════════════════════════════════════════════════════
--  SEED TEST USERS
--  Passwords: alice123, bob456, adminpass
-- ═══════════════════════════════════════════════════════════

INSERT INTO users (username, email, password_hash, role) VALUES
  ('alice', 'alice@lab.local', '$2a$10$fBV4RtdrhxvH60OkuhxMB.A.aKQsd.8rnrmFbwM5ULWZg/MwQjiXG', 'member'),
  ('bob',   'bob@lab.local',   '$2a$10$XtPfGZTHSUgHRG2F8vgZB.NLFdaH0mgmlWLSGUgQH98xto1O2qcM6', 'member'),
  ('admin', 'admin@lab.local', '$2a$10$TRB8CzLFKprecgVZdn8LdeDFHnYN1edCVxU8CpU54fcs1U0my.7Wi', 'admin')
ON CONFLICT (username) DO NOTHING;
