-- Los atacantes piensan en grafos · esquema D1 (SQLite)
DROP TABLE IF EXISTS sessions;
DROP TABLE IF EXISTS events;
DROP TABLE IF EXISTS progress;
DROP TABLE IF EXISTS teams;
DROP TABLE IF EXISTS game;

-- Estado global de la partida (una sola fila)
CREATE TABLE game (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  phase INTEGER NOT NULL DEFAULT 0,        -- 0 espera, 1 saltos, 2 sigilo, 3 defensa, 4 terminado
  paused INTEGER NOT NULL DEFAULT 0,
  phase_started_at INTEGER,                -- ms epoch
  paused_at INTEGER,                       -- ms epoch, si está en pausa
  paused_total INTEGER NOT NULL DEFAULT 0, -- ms acumulados en pausa durante la fase
  updated_at INTEGER NOT NULL DEFAULT 0
);
INSERT INTO game (id, phase, paused, updated_at) VALUES (1, 0, 0, 0);

CREATE TABLE teams (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  pass_salt TEXT NOT NULL,
  pass_hash TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE progress (
  team_id INTEGER PRIMARY KEY REFERENCES teams(id) ON DELETE CASCADE,
  state TEXT NOT NULL DEFAULT '{}',        -- JSON: solved, hints, r1, r1hops, r2, r2cost, def, cut
  score INTEGER NOT NULL DEFAULT 0,
  last_score_at INTEGER,                   -- desempate: quien llegó antes a su puntuación
  last_seen INTEGER,
  updated_at INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE sessions (
  token TEXT PRIMARY KEY,
  role TEXT NOT NULL,                      -- 'team' | 'admin'
  team_id INTEGER,
  created_at INTEGER NOT NULL
);

CREATE TABLE events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,
  team_id INTEGER,
  kind TEXT NOT NULL,
  detail TEXT
);
CREATE INDEX idx_events_ts ON events(ts);
