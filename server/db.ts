import { Pool } from 'pg';

const CONNECTION_URL = (
  process.env.DATABASE_URL ||
  process.env.POSTGRES_URL ||
  process.env.POSTGRES_PRISMA_URL ||
  ''
).trim();

let sharedPool: Pool | null = null;
let schemaInitPromise: Promise<void> | null = null;

export function getDbPool(): Pool | null {
  if (!CONNECTION_URL) return null;
  if (!sharedPool) {
    sharedPool = new Pool({
      connectionString: CONNECTION_URL,
      max: 3,
      idleTimeoutMillis: 10000,
      connectionTimeoutMillis: 8000,
      ssl: CONNECTION_URL.includes('localhost') || CONNECTION_URL.includes('127.0.0.1')
        ? undefined
        : { rejectUnauthorized: false },
    });
  }
  return sharedPool;
}

export function isDbConfigured(): boolean {
  return Boolean(CONNECTION_URL);
}

export async function ensureSchema(): Promise<Pool | null> {
  const pool = getDbPool();
  if (!pool) return null;

  if (!schemaInitPromise) {
    schemaInitPromise = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS urdu_players (
          player_key TEXT PRIMARY KEY,
          tg_id BIGINT,
          username TEXT,
          display_name TEXT NOT NULL,
          student_group TEXT NOT NULL DEFAULT 'UrDU Talaba',
          hero_id TEXT NOT NULL DEFAULT 'casual',
          xp INTEGER NOT NULL DEFAULT 0,
          bits INTEGER NOT NULL DEFAULT 0,
          lvl REAL NOT NULL DEFAULT 0,
          completed_rooms INTEGER NOT NULL DEFAULT 0,
          defeated_bosses INTEGER NOT NULL DEFAULT 0,
          best_wpm INTEGER NOT NULL DEFAULT 0,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_urdu_players_rank
        ON urdu_players (xp DESC, bits DESC, updated_at ASC);
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS urdu_campus_feed (
          id SERIAL PRIMARY KEY,
          event_time TEXT NOT NULL,
          user_name TEXT NOT NULL,
          text_uz TEXT NOT NULL,
          text_ru TEXT NOT NULL,
          bits INTEGER NOT NULL DEFAULT 0,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS urdu_shop_state (
          id INTEGER PRIMARY KEY,
          config_json JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS urdu_duel_rooms (
          code TEXT PRIMARY KEY,
          room_json JSONB NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        ALTER TABLE urdu_players
        ADD COLUMN IF NOT EXISTS save_json JSONB;
      `);
      await pool.query(`
        CREATE TABLE IF NOT EXISTS urdu_referrals (
          friend_id BIGINT PRIMARY KEY,
          inviter_id BIGINT NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);
      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_urdu_referrals_inviter
        ON urdu_referrals (inviter_id);
      `);
    })().catch(err => {
      schemaInitPromise = null;
      console.error('DB schema init error:', err);
      throw err;
    });
  }

  try {
    await schemaInitPromise;
    return pool;
  } catch {
    return null;
  }
}
