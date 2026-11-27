-- Teamixy: схема бази даних (PostgreSQL). Виконується при кожному старті, тому все через IF NOT EXISTS.

CREATE TABLE IF NOT EXISTS users (
  id              TEXT PRIMARY KEY,
  email           TEXT UNIQUE,
  password_hash   TEXT,
  is_demo         BOOLEAN NOT NULL DEFAULT FALSE,
  demo_status     TEXT,
  nick            TEXT NOT NULL,
  name            TEXT NOT NULL DEFAULT '',
  age             INTEGER,
  show_age        BOOLEAN NOT NULL DEFAULT FALSE,
  region          TEXT NOT NULL DEFAULT 'EU East',
  langs           TEXT[] NOT NULL DEFAULT '{uk}',
  mic             BOOLEAN NOT NULL DEFAULT TRUE,
  goal            TEXT NOT NULL DEFAULT 'both',
  styles          TEXT[] NOT NULL DEFAULT '{}',
  games           JSONB NOT NULL DEFAULT '[]',
  schedule        JSONB NOT NULL DEFAULT '{}',
  bio             TEXT NOT NULL DEFAULT '',
  discord         TEXT NOT NULL DEFAULT '',
  records         JSONB NOT NULL DEFAULT '[]',
  photo           TEXT,
  photo_version   INTEGER NOT NULL DEFAULT 0,
  color           TEXT NOT NULL DEFAULT '#0a99b8',
  hue             INTEGER NOT NULL DEFAULT 186,
  notifications   JSONB NOT NULL DEFAULT '{"invites":true,"reminders":true,"reviews":true,"news":false}',
  coins           INTEGER NOT NULL DEFAULT 350,
  inventory       TEXT[] NOT NULL DEFAULT '{}',
  look            JSONB NOT NULL DEFAULT '{}',
  last_free_spin  TIMESTAMPTZ,
  spins           INTEGER NOT NULL DEFAULT 0,
  last_seen       TIMESTAMPTZ,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_nick_lower ON users (lower(nick));

CREATE TABLE IF NOT EXISTS sessions (
  id          TEXT PRIMARY KEY,           -- sha256 від токена з cookie
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at  TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions (user_id);

CREATE TABLE IF NOT EXISTS invites (
  id             TEXT PRIMARY KEY,
  from_user      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_user        TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game           TEXT NOT NULL,
  mode           TEXT NOT NULL,
  scheduled_at   TIMESTAMPTZ NOT NULL,
  is_now         BOOLEAN NOT NULL DEFAULT FALSE,
  message        TEXT NOT NULL DEFAULT '',
  share_discord  BOOLEAN NOT NULL DEFAULT TRUE,
  status         TEXT NOT NULL DEFAULT 'pending',  -- pending | accepted | declined | cancelled
  reason         TEXT,
  countered      BOOLEAN NOT NULL DEFAULT FALSE,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  decided_at     TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS invites_from ON invites (from_user);
CREATE INDEX IF NOT EXISTS invites_to ON invites (to_user);

CREATE TABLE IF NOT EXISTS matches (
  id            TEXT PRIMARY KEY,
  invite_id     TEXT UNIQUE REFERENCES invites(id) ON DELETE CASCADE,
  user_a        TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_b        TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game          TEXT NOT NULL,
  mode          TEXT NOT NULL,
  played_at     TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS matches_a ON matches (user_a);
CREATE INDEX IF NOT EXISTS matches_b ON matches (user_b);

-- Відгук або позначка «гра не відбулася» від одного учасника гри
CREATE TABLE IF NOT EXISTS reviews (
  id           TEXT PRIMARY KEY,
  match_id     TEXT REFERENCES matches(id) ON DELETE SET NULL,
  author_id    TEXT REFERENCES users(id) ON DELETE SET NULL,
  author_nick  TEXT NOT NULL,
  target_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  rating       INTEGER,
  tags         TEXT[] NOT NULL DEFAULT '{}',
  text         TEXT NOT NULL DEFAULT '',
  game         TEXT,
  not_played   TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS reviews_once ON reviews (match_id, author_id) WHERE match_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS reviews_target ON reviews (target_id);

CREATE TABLE IF NOT EXISTS reliable (
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, target_id)
);

CREATE TABLE IF NOT EXISTS blocks (
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_id  TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, target_id)
);

CREATE TABLE IF NOT EXISTS reports (
  id          BIGSERIAL PRIMARY KEY,
  reporter_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  target_id   TEXT REFERENCES users(id) ON DELETE CASCADE,
  reasons     TEXT[] NOT NULL DEFAULT '{}',
  text        TEXT NOT NULL DEFAULT '',
  context     TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id          BIGSERIAL PRIMARY KEY,
  channel     TEXT NOT NULL,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  text        TEXT NOT NULL,
  lfg         JSONB,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS chat_channel_id ON chat_messages (channel, id DESC);

CREATE TABLE IF NOT EXISTS direct_messages (
  id          BIGSERIAL PRIMARY KEY,
  from_user   TEXT REFERENCES users(id) ON DELETE CASCADE,  -- NULL = системне повідомлення
  to_user     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  peer_user   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, -- для системних: з ким діалог
  kind        TEXT,
  text        TEXT NOT NULL,
  read_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS dm_to ON direct_messages (to_user, created_at);
CREATE INDEX IF NOT EXISTS dm_from ON direct_messages (from_user, created_at);

CREATE TABLE IF NOT EXISTS feedback (
  id          BIGSERIAL PRIMARY KEY,
  user_id     TEXT REFERENCES users(id) ON DELETE SET NULL,
  email       TEXT,
  topic       TEXT,
  text        TEXT NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Посилання для відновлення пароля (зберігається лише хеш токена)
CREATE TABLE IF NOT EXISTS password_resets (
  id          TEXT PRIMARY KEY,
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at  TIMESTAMPTZ NOT NULL,
  used_at     TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS password_resets_user ON password_resets (user_id);
