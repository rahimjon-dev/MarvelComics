import fs from 'node:fs';

// Created on first use, so a new database needs no separate migration step.
// The advisory lock keeps two starting instances from creating tables at once.
const SCHEMA = `
BEGIN;
SELECT pg_advisory_xact_lock(728114);
CREATE TABLE IF NOT EXISTS users (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  username text NOT NULL,
  password text NOT NULL,
  learn text NOT NULL CHECK (learn IN ('en','ru','uz')),
  ui text NOT NULL CHECK (ui IN ('en','ru','uz')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_username ON users (lower(username));
CREATE TABLE IF NOT EXISTS sessions (
  token_hash text PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS words (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lang text NOT NULL CHECK (lang IN ('en','ru','uz')),
  word text NOT NULL,
  tr jsonb NOT NULL,
  own boolean NOT NULL DEFAULT false,
  box int NOT NULL DEFAULT 0,
  due_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS words_unique ON words (user_id, lang, lower(word));
CREATE TABLE IF NOT EXISTS quiz_results (
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lang text NOT NULL, level text NOT NULL, best int NOT NULL,
  PRIMARY KEY (user_id, lang, level)
);
CREATE TABLE IF NOT EXISTS mistakes (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lang text NOT NULL CHECK (lang IN ('en','ru','uz')),
  word text NOT NULL,
  tr jsonb NOT NULL,
  pos text, accent text
);
CREATE UNIQUE INDEX IF NOT EXISTS mistakes_unique ON mistakes (user_id, lang, lower(word));
CREATE TABLE IF NOT EXISTS secrets (name text PRIMARY KEY, value text NOT NULL);
CREATE TABLE IF NOT EXISTS attempts (key text NOT NULL, at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS attempts_key ON attempts (key, at);
COMMIT;`;

/** Returns { query(text, params) -> rows }. Connects and creates the tables lazily. */
export function connect(url = process.env.DATABASE_URL, { memory = false } = {}) {
  let ready = null;
  async function open() {
    if (url) {
      const { default: pg } = await import('pg');
      const local = /@(localhost|127\.0\.0\.1)|sslmode=|host=\//.test(url);
      const pool = new pg.Pool({ connectionString: url, max: 3, connectionTimeoutMillis: 8000, ...(local ? {} : { ssl: true }) });
      pool.on('error', (err) => console.error('[db]', err.message));
      const client = await pool.connect();
      try {
        await client.query(SCHEMA);
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
      return pool;
    }
    if (process.env.VERCEL) throw new Error('DATABASE_URL is not set');
    const { PGlite } = await import('@electric-sql/pglite');
    if (!memory) fs.mkdirSync('.data', { recursive: true });
    const lite = await PGlite.create(memory ? undefined : '.data/pg');
    await lite.exec(SCHEMA);
    return lite;
  }
  return {
    async query(text, params = []) {
      ready ??= open().catch((err) => {
        ready = null; // try again on the next request
        throw err;
      });
      return (await (await ready).query(text, params)).rows;
    },
  };
}
