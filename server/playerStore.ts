import fs from 'node:fs';
import path from 'node:path';
import { ensureSchema, isDbConfigured } from './db.js';

export type StoredPlayer = {
  playerKey: string;
  tgId: number | null;
  username: string | null;
  displayName: string;
  studentGroup: string;
  heroId: string;
  xp: number;
  bits: number;
  lvl: number;
  completedRooms: number;
  defeatedBosses: number;
  bestWpm: number;
  updatedAt: string;
};

export type StoredFeedItem = {
  time: string;
  user: string;
  text: { UZ: string; RU: string };
  bits: number;
  createdAt?: string;
};

type DiskPlayerState = {
  players: Record<string, StoredPlayer>;
  feed: StoredFeedItem[];
};

const DATA_FILE = path.resolve(process.cwd(), 'server', 'data', 'players.json');
let memState: DiskPlayerState | null = null;

function loadMemState(): DiskPlayerState {
  if (memState) return memState;
  try {
    if (fs.existsSync(DATA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8')) as Partial<DiskPlayerState>;
      memState = {
        players: parsed.players && typeof parsed.players === 'object' ? parsed.players : {},
        feed: Array.isArray(parsed.feed) ? parsed.feed : [],
      };
      return memState;
    }
  } catch {
    // ignore read-only fs errors
  }
  memState = { players: {}, feed: [] };
  return memState;
}

function persistMemState(state: DiskPlayerState) {
  memState = state;
  try {
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(state, null, 2), 'utf-8');
  } catch {
    // Vercel serverless fs is read-only; live memory remains active
  }
}

export async function handleAdminResetPlayers(tgIdRaw: unknown): Promise<{ status: number; body: unknown }> {
  const tgId = Number(tgIdRaw || 0);
  if (tgId !== 6150570776) {
    return { status: 403, body: { ok: false, error: 'Only Super Admin (6150570776) can reset leaderboard' } };
  }
  memState = { players: {}, feed: [] };
  persistMemState(memState);
  const pool = await ensureSchema();
  if (pool) {
    try {
      await pool.query('TRUNCATE TABLE urdu_players, urdu_campus_feed RESTART IDENTITY;');
      try {
        await pool.query('TRUNCATE TABLE urdu_duel_rooms;');
      } catch {
        // ignore if table not created yet
      }
      return { status: 200, body: { ok: true, wiped: true, dbConnected: true } };
    } catch (err) {
      console.error('handleAdminResetPlayers DB error:', err);
      return { status: 500, body: { ok: false, error: 'DB reset failed' } };
    }
  }
  return { status: 200, body: { ok: true, wiped: true, dbConnected: false } };
}

export async function recordReferral(
  inviterId: number,
  friendId: number
): Promise<{ awarded: boolean; totalRefs: number; bonusBits: number }> {
  const bonusBits = 10;
  if (
    !Number.isSafeInteger(inviterId) ||
    !Number.isSafeInteger(friendId) ||
    inviterId <= 0 ||
    friendId <= 0 ||
    inviterId === friendId
  ) {
    return { awarded: false, totalRefs: 0, bonusBits };
  }
  const pool = await ensureSchema();
  if (!pool) return { awarded: false, totalRefs: 0, bonusBits };
  try {
    const ins = await pool.query<{ friend_id: string }>(
      `INSERT INTO urdu_referrals (friend_id, inviter_id)
       VALUES ($1, $2)
       ON CONFLICT (friend_id) DO NOTHING
       RETURNING friend_id`,
      [friendId, inviterId]
    );
    if (ins.rows.length === 0) {
      return { awarded: false, totalRefs: 0, bonusBits };
    }
    await pool.query(
      `UPDATE urdu_players
       SET bits = bits + $2,
           save_json = CASE
             WHEN save_json IS NOT NULL THEN jsonb_set(save_json, '{bits}', to_jsonb(COALESCE((save_json->>'bits')::int, 0) + $2))
             ELSE NULL
           END,
           updated_at = NOW()
       WHERE player_key = $1`,
      [`tg:${inviterId}`, bonusBits]
    );
    const cntRes = await pool.query<{ cnt: number }>(
      `SELECT COUNT(*)::int AS cnt FROM urdu_referrals WHERE inviter_id = $1`,
      [inviterId]
    );
    const totalRefs = Number(cntRes.rows[0]?.cnt || 1);
    return { awarded: true, totalRefs, bonusBits };
  } catch (err) {
    console.error('recordReferral DB error:', err);
    return { awarded: false, totalRefs: 0, bonusBits };
  }
}

export async function handleSendHeroCard(
  tgIdRaw: unknown,
  imageBase64Raw: unknown,
  captionRaw: unknown
): Promise<{ status: number; body: unknown }> {
  const tgId = Number(tgIdRaw || 0);
  if (!Number.isSafeInteger(tgId) || tgId <= 0) {
    return { status: 400, body: { ok: false, error: 'valid tgId required' } };
  }
  const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  if (!token) {
    return { status: 500, body: { ok: false, error: 'TELEGRAM_BOT_TOKEN not configured' } };
  }
  const raw = String(imageBase64Raw || '');
  const base64Part = raw.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
  if (!base64Part || base64Part.length > 8_000_000) {
    return { status: 400, body: { ok: false, error: 'Invalid or too large image' } };
  }
  try {
    const buf = Buffer.from(base64Part, 'base64');
    const form = new FormData();
    form.append('chat_id', String(tgId));
    form.append('photo', new Blob([buf], { type: 'image/png' }), 'urdu-hero-card.png');
    const caption = String(captionRaw || '').trim().slice(0, 900);
    if (caption) {
      form.append('caption', caption);
      form.append('parse_mode', 'HTML');
    }
    const resp = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
      method: 'POST',
      body: form,
    });
    const data = (await resp.json()) as { ok?: boolean; description?: string };
    if (!data.ok) {
      return { status: 502, body: { ok: false, error: data.description || 'Telegram sendPhoto failed' } };
    }
    return { status: 200, body: { ok: true, sent: true } };
  } catch (err) {
    console.error('handleSendHeroCard error:', err);
    return { status: 500, body: { ok: false, error: 'Failed to send photo via bot' } };
  }
}

export async function handlePlayerGet(tgIdRaw: unknown): Promise<{ status: number; body: unknown }> {
  const tgId = Number(tgIdRaw || 0);
  if (!Number.isSafeInteger(tgId) || tgId <= 0) {
    return { status: 400, body: { ok: false, error: 'valid tgId required' } };
  }
  const playerKey = `tg:${tgId}`;
  const pool = await ensureSchema();
  if (pool) {
    try {
      const res = await pool.query<{
        display_name: string;
        student_group: string;
        hero_id: string;
        xp: number;
        bits: number;
        lvl: number;
        save_json: Record<string, unknown> | null;
      }>(
        `SELECT display_name, student_group, hero_id, xp, bits, lvl, save_json
         FROM urdu_players
         WHERE player_key = $1`,
        [playerKey]
      );
      const row = res.rows[0];
      let referralCount = 0;
      try {
        const refRes = await pool.query<{ cnt: number }>(
          `SELECT COUNT(*)::int AS cnt FROM urdu_referrals WHERE inviter_id = $1`,
          [tgId]
        );
        referralCount = Number(refRes.rows[0]?.cnt || 0);
      } catch {
        // ignore if table not ready
      }
      if (!row) {
        return { status: 200, body: { ok: true, found: false, referralCount, dbConnected: true } };
      }
      return {
        status: 200,
        body: {
          ok: true,
          found: true,
          referralCount,
          dbConnected: true,
          saveData: row.save_json || null,
          summary: {
            displayName: row.display_name,
            studentGroup: row.student_group,
            heroId: row.hero_id,
            xp: row.xp,
            bits: row.bits,
            lvl: row.lvl,
          },
        },
      };
    } catch (err) {
      console.error('handlePlayerGet DB error:', err);
    }
  }
  return { status: 200, body: { ok: true, found: false, dbConnected: isDbConfigured() } };
}

export async function handlePlayerPost(body: Record<string, unknown>): Promise<{ status: number; body: unknown }> {
  const rawTgId = Number(body.tgId || 0);
  const tgId = Number.isSafeInteger(rawTgId) && rawTgId > 0 ? rawTgId : null;
  const sessionId = String(body.sessionId || '').trim().slice(0, 64);
  const playerKey = tgId ? `tg:${tgId}` : sessionId ? `web:${sessionId}` : '';

  if (!playerKey) {
    return { status: 400, body: { ok: false, error: 'playerKey required' } };
  }

  const displayName = String(body.displayName || '').trim().slice(0, 40) || 'Urganch Davlat Universiteti Talaba';
  const username = body.username ? String(body.username).trim().replace(/^@/, '').slice(0, 40) : null;
  const studentGroup = String(body.studentGroup || 'Urganch Davlat Universiteti Talaba').trim().slice(0, 60);
  const heroId = String(body.heroId || 'casual').trim().slice(0, 32);
  const xp = Math.max(0, Math.min(100000, Math.round(Number(body.xp) || 0)));
  const bits = Math.max(0, Math.min(999999, Math.round(Number(body.bits) || 0)));
  const lvl = Math.max(0, Math.min(3.0, Number(Number(body.lvl || 0).toFixed(1))));
  const completedRooms = Math.max(0, Math.min(5000, Math.round(Number(body.completedRooms) || 0)));
  const defeatedBosses = Math.max(0, Math.min(100, Math.round(Number(body.defeatedBosses) || 0)));
  const bestWpm = Math.max(0, Math.min(400, Math.round(Number(body.bestWpm) || 0)));

  const feedEvent = body.event as
    | { time?: string; textUz?: string; textRu?: string; bits?: number }
    | undefined;
  const saveDataJson =
    body.saveData && typeof body.saveData === 'object'
      ? JSON.stringify(body.saveData)
      : null;

  const pool = await ensureSchema();
  if (pool) {
    try {
      await pool.query(
        `INSERT INTO urdu_players
          (player_key, tg_id, username, display_name, student_group, hero_id, xp, bits, lvl, completed_rooms, defeated_bosses, best_wpm, save_json, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13::jsonb, NOW())
         ON CONFLICT (player_key)
         DO UPDATE SET
           tg_id = COALESCE(EXCLUDED.tg_id, urdu_players.tg_id),
           username = COALESCE(EXCLUDED.username, urdu_players.username),
           display_name = EXCLUDED.display_name,
           student_group = EXCLUDED.student_group,
           hero_id = EXCLUDED.hero_id,
           xp = GREATEST(urdu_players.xp, EXCLUDED.xp),
           bits = EXCLUDED.bits,
           lvl = GREATEST(urdu_players.lvl, EXCLUDED.lvl),
           completed_rooms = GREATEST(urdu_players.completed_rooms, EXCLUDED.completed_rooms),
           defeated_bosses = GREATEST(urdu_players.defeated_bosses, EXCLUDED.defeated_bosses),
           best_wpm = GREATEST(urdu_players.best_wpm, EXCLUDED.best_wpm),
           save_json = COALESCE(EXCLUDED.save_json, urdu_players.save_json),
           updated_at = NOW()`,
        [playerKey, tgId, username, displayName, studentGroup, heroId, xp, bits, lvl, completedRooms, defeatedBosses, bestWpm, saveDataJson]
      );

      if (feedEvent?.textUz) {
        await pool.query(
          `INSERT INTO urdu_campus_feed (event_time, user_name, text_uz, text_ru, bits)
           VALUES ($1, $2, $3, $4, $5)`,
          [
            String(feedEvent.time || '00:00').slice(0, 10),
            displayName,
            String(feedEvent.textUz).slice(0, 160),
            String(feedEvent.textRu || feedEvent.textUz).slice(0, 160),
            Math.round(Number(feedEvent.bits) || 0),
          ]
        );
      }

      return { status: 200, body: { ok: true, dbConnected: true, playerKey } };
    } catch (err) {
      console.error('DB player upsert error:', err);
    }
  }

  // Fallback local/memory persistence
  const state = loadMemState();
  const prev = state.players[playerKey];
  state.players[playerKey] = {
    playerKey,
    tgId: tgId || prev?.tgId || null,
    username: username || prev?.username || null,
    displayName,
    studentGroup,
    heroId,
    xp: Math.max(prev?.xp || 0, xp),
    bits,
    lvl: Math.max(prev?.lvl || 0, lvl),
    completedRooms: Math.max(prev?.completedRooms || 0, completedRooms),
    defeatedBosses: Math.max(prev?.defeatedBosses || 0, defeatedBosses),
    bestWpm: Math.max(prev?.bestWpm || 0, bestWpm),
    updatedAt: new Date().toISOString(),
  };

  if (feedEvent?.textUz) {
    state.feed = [
      {
        time: String(feedEvent.time || '00:00').slice(0, 10),
        user: displayName,
        text: {
          UZ: String(feedEvent.textUz).slice(0, 160),
          RU: String(feedEvent.textRu || feedEvent.textUz).slice(0, 160),
        },
        bits: Math.round(Number(feedEvent.bits) || 0),
        createdAt: new Date().toISOString(),
      },
      ...state.feed,
    ].slice(0, 40);
  }
  persistMemState(state);

  return { status: 200, body: { ok: true, dbConnected: false, playerKey } };
}

export async function getRealLeaderboardData(limit = 20): Promise<{
  ok: true;
  dbConnected: boolean;
  totalPlayers: number;
  leaderboard: Array<{
    id: string;
    tgId: number | null;
    name: string;
    group: string;
    heroId: string;
    xp: number;
    bits: number;
    lvl: number;
    completedRooms: number;
    defeatedBosses: number;
    bestWpm: number;
  }>;
  feed: StoredFeedItem[];
}> {
  const safeLimit = Math.max(1, Math.min(50, limit));
  const pool = await ensureSchema();
  if (pool) {
    try {
      const [rowsRes, countRes, feedRes] = await Promise.all([
        pool.query(
          `SELECT player_key, tg_id, display_name, student_group, hero_id, xp, bits, lvl, completed_rooms, defeated_bosses, best_wpm
           FROM urdu_players
           ORDER BY xp DESC, bits DESC, updated_at ASC
           LIMIT $1`,
          [safeLimit]
        ),
        pool.query(`SELECT COUNT(*)::int AS cnt FROM urdu_players`),
        pool.query(
          `SELECT event_time, user_name, text_uz, text_ru, bits
           FROM urdu_campus_feed
           ORDER BY id DESC
           LIMIT 20`
        ),
      ]);

      return {
        ok: true,
        dbConnected: true,
        totalPlayers: Number(countRes.rows[0]?.cnt || 0),
        leaderboard: rowsRes.rows.map(r => ({
          id: String(r.player_key),
          tgId: r.tg_id ? Number(r.tg_id) : null,
          name: String(r.display_name),
          group: String(r.student_group || 'Urganch Davlat Universiteti'),
          heroId: String(r.hero_id || 'casual'),
          xp: Number(r.xp || 0),
          bits: Number(r.bits || 0),
          lvl: Number(r.lvl || 0),
          completedRooms: Number(r.completed_rooms || 0),
          defeatedBosses: Number(r.defeated_bosses || 0),
          bestWpm: Number(r.best_wpm || 0),
        })),
        feed: feedRes.rows.map(f => ({
          time: String(f.event_time),
          user: String(f.user_name),
          text: { UZ: String(f.text_uz), RU: String(f.text_ru) },
          bits: Number(f.bits || 0),
        })),
      };
    } catch (err) {
      console.error('DB leaderboard query error:', err);
    }
  }

  const state = loadMemState();
  const all = Object.values(state.players).sort((a, b) => b.xp - a.xp || b.bits - a.bits);
  return {
    ok: true,
    dbConnected: isDbConfigured() && Boolean(pool),
    totalPlayers: all.length,
    leaderboard: all.slice(0, safeLimit).map(p => ({
      id: p.playerKey,
      tgId: p.tgId,
      name: p.displayName,
      group: p.studentGroup,
      heroId: p.heroId,
      xp: p.xp,
      bits: p.bits,
      lvl: p.lvl,
      completedRooms: p.completedRooms,
      defeatedBosses: p.defeatedBosses,
      bestWpm: p.bestWpm,
    })),
    feed: state.feed.slice(0, 20),
  };
}

export async function getPlayerStatsByTgId(tgId: number): Promise<StoredPlayer | null> {
  if (!tgId || tgId <= 0) return null;
  const pool = await ensureSchema();
  if (pool) {
    try {
      const res = await pool.query(
        `SELECT player_key, tg_id, username, display_name, student_group, hero_id, xp, bits, lvl, completed_rooms, defeated_bosses, best_wpm, updated_at
         FROM urdu_players
         WHERE tg_id = $1 OR player_key = $2
         LIMIT 1`,
        [tgId, `tg:${tgId}`]
      );
      if (res.rows[0]) {
        const r = res.rows[0];
        return {
          playerKey: String(r.player_key),
          tgId: r.tg_id ? Number(r.tg_id) : tgId,
          username: r.username ? String(r.username) : null,
          displayName: String(r.display_name),
          studentGroup: String(r.student_group || 'Urganch Davlat Universiteti'),
          heroId: String(r.hero_id || 'casual'),
          xp: Number(r.xp || 0),
          bits: Number(r.bits || 0),
          lvl: Number(r.lvl || 0),
          completedRooms: Number(r.completed_rooms || 0),
          defeatedBosses: Number(r.defeated_bosses || 0),
          bestWpm: Number(r.best_wpm || 0),
          updatedAt: String(r.updated_at || ''),
        };
      }
    } catch {
      // fallback
    }
  }
  const state = loadMemState();
  return state.players[`tg:${tgId}`] || null;
}
