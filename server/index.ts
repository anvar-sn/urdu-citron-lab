import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response, type NextFunction } from 'express';
import { Pool } from 'pg';
import {
  calculateLevelXp,
  getLevelById,
  levels,
  simulateProgram,
} from '../src/game.js';
import { generateQuestionBatch, type CodeLang } from '../src/data/questionEngine.js';
import { handleDuelGet, handleDuelPost } from './duelStore.js';
import { handleShopGet, handleShopPost } from './shopStore.js';
import { handleTelegramUpdate, type TelegramUpdate } from './bot.js';

const PORT = Number(process.env.PORT || 8787);
const JWT_SECRET = process.env.JWT_SECRET || 'citron-lab-dev-secret-change-in-prod';
const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';
const DATABASE_URL = process.env.DATABASE_URL || '';

const pool: Pool | null = DATABASE_URL
  ? new Pool({
      connectionString: DATABASE_URL,
      ssl: DATABASE_URL.includes('localhost') ? undefined : { rejectUnauthorized: false },
    })
  : null;

// In-memory store fallback when DATABASE_URL is not configured locally
type MemUser = {
  id: number;
  telegramId: number;
  displayName: string;
  username: string | null;
  totalXp: number;
  progress: Record<number, { completed: boolean; bestXp: number; bestSteps: number; bestTimeSec: number }>;
};
const memUsers = new Map<number, MemUser>();
let nextMemUserId = 1;

// ============================================================================
// MINIMAL ZERO-DEPENDENCY HS256 JWT HELPERS
// ============================================================================

function base64url(buf: Buffer | string): string {
  return Buffer.from(buf)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function signToken(payload: Record<string, unknown>, ttlSec = 60 * 60 * 24 * 7): string {
  const header = base64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64url(
    JSON.stringify({ ...payload, iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + ttlSec })
  );
  const sig = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(`${header}.${body}`)
    .digest();
  return `${header}.${body}.${base64url(sig)}`;
}

function verifyToken(token: string): Record<string, unknown> | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const expected = base64url(
    crypto.createHmac('sha256', JWT_SECRET).update(`${parts[0]}.${parts[1]}`).digest()
  );
  if (!crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(parts[2]))) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as Record<string, unknown>;
    if (typeof payload.exp === 'number' && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

// ============================================================================
// TELEGRAM MINI APP INITDATA HMAC-SHA256 VERIFICATION
// ============================================================================

function verifyTelegramInitData(initData: string, botToken: string) {
  if (!initData || !botToken) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return null;

  const pairs: string[] = [];
  params.forEach((value, key) => {
    if (key !== 'hash') pairs.push(`${key}=${value}`);
  });
  pairs.sort();
  const dataCheckString = pairs.join('\n');

  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const computed = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

  if (computed.length !== hash.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(computed), Buffer.from(hash))) return null;

  const userRaw = params.get('user');
  if (!userRaw) return null;
  try {
    return JSON.parse(userRaw) as { id: number; first_name?: string; last_name?: string; username?: string };
  } catch {
    return null;
  }
}

// ============================================================================
// EXPRESS APP
// ============================================================================

const app = express();
app.use(express.json({ limit: '256kb' }));

type AuthedRequest = Request & { userId?: number; telegramId?: number };

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const hdr = req.headers.authorization || '';
  const token = hdr.startsWith('Bearer ') ? hdr.slice(7) : '';
  const payload = verifyToken(token);
  if (!payload || typeof payload.uid !== 'number') {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  req.userId = payload.uid;
  req.telegramId = typeof payload.tgId === 'number' ? payload.tgId : undefined;
  next();
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    brand: 'CITRON LAB',
    levels: levels.length,
    db: Boolean(pool),
    bot: Boolean(BOT_TOKEN),
  });
});

app.get('/api/levels', (_req, res) => {
  res.json({ levels });
});

app.get('/api/questions', (req, res) => {
  const rawLang = String(req.query.lang || 'mixed').toLowerCase();
  const validLangs: CodeLang[] = ['python', 'javascript', 'cpp', 'java', 'sql', 'mixed'];
  const codeLang: CodeLang = validLangs.includes(rawLang as CodeLang) ? (rawLang as CodeLang) : 'mixed';
  const tier = Math.max(1, Math.min(5, Number(req.query.tier) || 2));
  const count = Math.max(1, Math.min(25, Number(req.query.count) || 10));
  res.json({ lang: codeLang, tier, questions: generateQuestionBatch(codeLang, tier, count) });
});

app.get('/api/duel', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const out = await handleDuelGet(req.query.room, String(req.query.lite || '') === '1');
  res.status(out.status).json(out.body);
});

app.post('/api/duel', async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const out = await handleDuelPost((req.body || {}) as Record<string, unknown>);
  res.status(out.status).json(out.body);
});

app.post('/api/auth/telegram', async (req, res) => {
  const { initData } = req.body as { initData?: string };
  const tgUser = verifyTelegramInitData(initData || '', BOT_TOKEN);
  if (!tgUser) {
    res.status(401).json({ error: 'Invalid Telegram initData' });
    return;
  }

  const displayName =
    [tgUser.first_name, tgUser.last_name].filter(Boolean).join(' ').trim() ||
    tgUser.username ||
    'Anvarbek';

  if (pool) {
    try {
      const up = await pool.query(
        `INSERT INTO users (telegram_id, username, display_name)
         VALUES ($1, $2, $3)
         ON CONFLICT (telegram_id)
         DO UPDATE SET username = EXCLUDED.username, display_name = EXCLUDED.display_name, updated_at = NOW()
         RETURNING id, display_name, total_xp`,
        [tgUser.id, tgUser.username || null, displayName]
      );
      const user = up.rows[0];
      const token = signToken({ uid: user.id, tgId: tgUser.id });
      res.json({ token, user });
      return;
    } catch (err) {
      console.error('DB auth error:', err);
      res.status(500).json({ error: 'Database error' });
      return;
    }
  }

  let mem = memUsers.get(tgUser.id);
  if (!mem) {
    mem = {
      id: nextMemUserId++,
      telegramId: tgUser.id,
      displayName,
      username: tgUser.username || null,
      totalXp: 0,
      progress: {},
    };
    memUsers.set(tgUser.id, mem);
  }
  const token = signToken({ uid: mem.id, tgId: tgUser.id });
  res.json({ token, user: { id: mem.id, display_name: mem.displayName, total_xp: mem.totalXp } });
});

app.get('/api/me', requireAuth, async (req: AuthedRequest, res) => {
  if (pool) {
    try {
      const u = await pool.query(`SELECT id, display_name, total_xp FROM users WHERE id = $1`, [req.userId]);
      const p = await pool.query(
        `SELECT level_id, completed, best_xp, best_steps, best_time_sec FROM progress WHERE user_id = $1`,
        [req.userId]
      );
      res.json({ user: u.rows[0] || null, progress: p.rows });
      return;
    } catch {
      res.status(500).json({ error: 'Database error' });
      return;
    }
  }
  const mem = Array.from(memUsers.values()).find(u => u.id === req.userId);
  res.json({ user: mem || null, progress: mem ? Object.entries(mem.progress) : [] });
});

app.post('/api/submit', requireAuth, async (req: AuthedRequest, res) => {
  const { levelId, code, elapsedSec } = req.body as {
    levelId?: number;
    code?: string;
    elapsedSec?: number;
  };
  const parsedLevelId = Number(levelId);
  const level =
    Number.isInteger(parsedLevelId) && parsedLevelId >= 1 && parsedLevelId <= 9999
      ? getLevelById(parsedLevelId)
      : null;
  if (!level || typeof code !== 'string') {
    res.status(400).json({ error: 'Invalid submission payload' });
    return;
  }

  // Server-side deterministic execution supporting repeat(), if(), while(), and lasers
  try {
    const sim = simulateProgram(code, level, 'UZ');
    if (sim.error || !sim.completed) {
      res.status(400).json({ ok: false, error: sim.error || 'Robot did not complete the task.' });
      return;
    }

    const xp = calculateLevelXp(level, sim.codeLineCount);
    const timeSec = Math.max(1, Math.min(86400, Math.round(Number(elapsedSec) || 60)));

    if (pool && req.userId) {
      await pool.query(
        `INSERT INTO progress (user_id, level_id, completed, best_xp, best_steps, best_time_sec, best_code)
         VALUES ($1, $2, TRUE, $3, $4, $5, $6)
         ON CONFLICT (user_id, level_id)
         DO UPDATE SET
           completed = TRUE,
           best_xp = GREATEST(progress.best_xp, EXCLUDED.best_xp),
           best_steps = LEAST(progress.best_steps, EXCLUDED.best_steps),
           best_time_sec = LEAST(progress.best_time_sec, EXCLUDED.best_time_sec),
           best_code = CASE WHEN EXCLUDED.best_xp >= progress.best_xp THEN EXCLUDED.best_code ELSE progress.best_code END,
           updated_at = NOW()`,
        [req.userId, level.id, xp.total, sim.codeLineCount, timeSec, code]
      );
      await pool.query(
        `UPDATE users
         SET total_xp = COALESCE((SELECT SUM(best_xp) FROM progress WHERE user_id = $1), 0),
             updated_at = NOW()
         WHERE id = $1`,
        [req.userId]
      );
    } else if (req.userId) {
      const mem = Array.from(memUsers.values()).find(u => u.id === req.userId);
      if (mem) {
        const prev = mem.progress[level.id];
        mem.progress[level.id] = {
          completed: true,
          bestXp: Math.max(prev?.bestXp || 0, xp.total),
          bestSteps: prev?.bestSteps ? Math.min(prev.bestSteps, sim.codeLineCount) : sim.codeLineCount,
          bestTimeSec: prev?.bestTimeSec ? Math.min(prev.bestTimeSec, timeSec) : timeSec,
        };
        mem.totalXp = Object.values(mem.progress).reduce((s, r) => s + r.bestXp, 0);
      }
    }

    res.json({ ok: true, xp, stepCount: sim.codeLineCount, usedLoop: sim.usedLoop, usedCondition: sim.usedCondition });
  } catch (err) {
    res.status(400).json({ ok: false, error: err instanceof Error ? err.message : 'Execution error' });
  }
});

app.get('/api/leaderboard', async (_req, res) => {
  if (pool) {
    try {
      const rows = await pool.query(
        `SELECT display_name, total_xp FROM users ORDER BY total_xp DESC, updated_at ASC LIMIT 20`
      );
      res.json({ leaderboard: rows.rows });
      return;
    } catch {
      res.status(500).json({ error: 'Database error' });
      return;
    }
  }
  const board = Array.from(memUsers.values())
    .sort((a, b) => b.totalXp - a.totalXp)
    .slice(0, 20)
    .map(u => ({ display_name: u.displayName, total_xp: u.totalXp }));
  res.json({ leaderboard: board });
});

app.get('/api/shop', async (_req, res) => {
  const out = await handleShopGet();
  res.status(out.status).json(out.body);
});

app.post('/api/shop', async (req, res) => {
  const out = await handleShopPost((req.body || {}) as Record<string, unknown>);
  res.status(out.status).json(out.body);
});

app.post('/api/telegram/webhook', async (req, res) => {
  try {
    await handleTelegramUpdate(req.body as TelegramUpdate, { token: BOT_TOKEN, pool });
  } catch (err) {
    console.error('Webhook error:', err);
  }
  res.json({ ok: true });
});

// Serve built SPA in production
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '../../dist');
app.use(express.static(distDir));
app.get('*', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`🚀 CITRON LAB server listening on http://localhost:${PORT}`);
});
