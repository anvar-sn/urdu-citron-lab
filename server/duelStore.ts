import {
  generateQuestionBatch,
  type CodeLang,
  type GeneratedQuestion,
} from '../src/data/questionEngine.js';
import { ensureSchema } from './db.js';

export type DuelRole = 'host' | 'guest';

export type DuelPlayerState = {
  name: string;
  fighterId: string;
  skinTier: 1 | 2 | 3;
  hp: number;
  combo: number;
  qIdx: number;
  correct: number;
  wrong: number;
  joinedAt: number;
};

export type DuelLogEntry = {
  seq: number;
  side: DuelRole | 'sys';
  text: string;
};

export type DuelRoom = {
  code: string;
  status: 'waiting' | 'active' | 'finished';
  codeLang: CodeLang;
  tier: number;
  maxHp: number;
  arenaIdx: number;
  questions: GeneratedQuestion[];
  host: DuelPlayerState;
  guest: DuelPlayerState | null;
  winner: DuelRole | null;
  eventSeq: number;
  lastHit: {
    seq: number;
    attacker: DuelRole;
    label: string;
    crit: boolean;
  } | null;
  logs: DuelLogEntry[];
  createdAt: number;
  updatedAt: number;
};

export type DuelApiResult = {
  status: number;
  body: Record<string, unknown>;
};

const VALID_LANGS: CodeLang[] = ['python', 'javascript', 'cpp', 'java', 'sql', 'mixed'];
const ROOM_TTL_MS = 45 * 60 * 1000;

// Persist across Vite HMR / warm serverless invocations
const g = globalThis as unknown as { __citronDuelRooms?: Map<string, DuelRoom> };
const memRooms: Map<string, DuelRoom> = g.__citronDuelRooms || new Map<string, DuelRoom>();
g.__citronDuelRooms = memRooms;

const KV_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
const KV_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';

async function kvGetRoom(code: string): Promise<DuelRoom | null> {
  if (KV_URL && KV_TOKEN) {
    try {
      const r = await fetch(`${KV_URL}/get/${encodeURIComponent(`citron_duel:${code}`)}`, {
        headers: { Authorization: `Bearer ${KV_TOKEN}` },
      });
      if (r.ok) {
        const data = (await r.json()) as { result?: string | null };
        if (data?.result) {
          const parsed = JSON.parse(data.result) as DuelRoom;
          memRooms.set(code, parsed);
          return parsed;
        }
      }
    } catch {
      // fall through to Postgres / memory
    }
  }

  const pool = await ensureSchema();
  if (pool) {
    try {
      const res = await pool.query<{ room_json: DuelRoom }>(
        `SELECT room_json FROM urdu_duel_rooms
         WHERE code = $1 AND updated_at > NOW() - INTERVAL '45 minutes'`,
        [code]
      );
      if (res.rows[0]?.room_json) {
        const parsed = res.rows[0].room_json;
        memRooms.set(code, parsed);
        return parsed;
      }
    } catch {
      // fall through to memory
    }
  }

  const local = memRooms.get(code) || null;
  if (local && Date.now() - local.updatedAt > ROOM_TTL_MS) {
    memRooms.delete(code);
    return null;
  }
  return local;
}

async function kvSaveRoom(room: DuelRoom): Promise<void> {
  room.updatedAt = Date.now();
  memRooms.set(room.code, room);

  // Prune expired local rooms lazily
  if (memRooms.size > 200) {
    const now = Date.now();
    for (const [k, v] of memRooms.entries()) {
      if (now - v.updatedAt > ROOM_TTL_MS) memRooms.delete(k);
    }
  }

  if (KV_URL && KV_TOKEN) {
    try {
      await fetch(`${KV_URL}/set/${encodeURIComponent(`citron_duel:${room.code}`)}?EX=2700`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${KV_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(room),
      });
      return;
    } catch {
      // fall through to Postgres
    }
  }

  const pool = await ensureSchema();
  if (pool) {
    try {
      await pool.query(
        `INSERT INTO urdu_duel_rooms (code, room_json, updated_at)
         VALUES ($1, $2::jsonb, NOW())
         ON CONFLICT (code)
         DO UPDATE SET room_json = EXCLUDED.room_json, updated_at = NOW()`,
        [room.code, JSON.stringify(room)]
      );
    } catch {
      // memory fallback already saved
    }
  }
}

function normalizeCode(raw: unknown): string {
  return String(raw || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);
}

function generateFourDigitCode(): string {
  for (let i = 0; i < 40; i++) {
    const code = String(1000 + Math.floor(Math.random() * 9000));
    if (!memRooms.has(code)) return code;
  }
  return String(10000 + Math.floor(Math.random() * 89999));
}

function sanitizeLang(raw: unknown): CodeLang {
  const s = String(raw || 'python').toLowerCase() as CodeLang;
  return VALID_LANGS.includes(s) ? s : 'python';
}

function sanitizeSkin(raw: unknown): 1 | 2 | 3 {
  const n = Number(raw);
  return n === 3 ? 3 : n === 2 ? 2 : 1;
}

function serializeRoom(room: DuelRoom, lite: boolean): Record<string, unknown> {
  if (lite) {
    return {
      code: room.code,
      status: room.status,
      codeLang: room.codeLang,
      tier: room.tier,
      maxHp: room.maxHp,
      arenaIdx: room.arenaIdx,
      questionCount: room.questions.length,
      host: room.host,
      guest: room.guest,
      winner: room.winner,
      eventSeq: room.eventSeq,
      lastHit: room.lastHit,
      logs: room.logs,
      updatedAt: room.updatedAt,
    };
  }
  return { ...room, questionCount: room.questions.length };
}

export async function handleDuelGet(codeRaw: unknown, lite = false): Promise<DuelApiResult> {
  const code = normalizeCode(codeRaw);
  if (!code) return { status: 400, body: { error: 'Duel ID kiritilmagan' } };
  const room = await kvGetRoom(code);
  if (!room) return { status: 404, body: { error: 'Bu ID bo‘yicha faol duel topilmadi' } };
  return { status: 200, body: { ok: true, room: serializeRoom(room, lite) } };
}

export async function handleDuelPost(payload: Record<string, unknown>): Promise<DuelApiResult> {
  const action = String(payload.action || '');

  // 1. CREATE ROOM (Host)
  if (action === 'create') {
    const codeLang = sanitizeLang(payload.codeLang);
    const tier = Math.max(1, Math.min(5, Number(payload.tier) || 2));
    const maxHp = Math.max(600, Math.min(3000, Number(payload.maxHp) || 1200));
    const arenaIdx = Math.max(0, Math.min(5, Number(payload.arenaIdx) || 0));
    const name = String(payload.name || 'Player 1').trim().slice(0, 20) || 'Player 1';
    const fighterId = String(payload.fighterId || 'casual').slice(0, 32);
    const skinTier = sanitizeSkin(payload.skinTier);
    const customCode = normalizeCode(payload.roomCode);
    const code = customCode.length >= 4 && !(await kvGetRoom(customCode)) ? customCode : generateFourDigitCode();

    const questions = generateQuestionBatch(codeLang, tier, 36);
    const now = Date.now();
    const room: DuelRoom = {
      code,
      status: 'waiting',
      codeLang,
      tier,
      maxHp,
      arenaIdx,
      questions,
      host: {
        name,
        fighterId,
        skinTier,
        hp: maxHp,
        combo: 0,
        qIdx: 0,
        correct: 0,
        wrong: 0,
        joinedAt: now,
      },
      guest: null,
      winner: null,
      eventSeq: 1,
      lastHit: null,
      logs: [{ seq: 1, side: 'sys', text: `Duel #${code} ochildi! Raqib kutilmoqda...` }],
      createdAt: now,
      updatedAt: now,
    };
    await kvSaveRoom(room);
    return { status: 200, body: { ok: true, role: 'host', room: serializeRoom(room, false) } };
  }

  // 2. JOIN ROOM BY ID (Guest)
  if (action === 'join') {
    const code = normalizeCode(payload.roomCode);
    if (!code) return { status: 400, body: { error: '4 xonali Duel ID ni kiriting!' } };
    const room = await kvGetRoom(code);
    if (!room) {
      return { status: 404, body: { error: `#${code} raqamli duel topilmadi. ID ni tekshiring!` } };
    }
    const name = String(payload.name || 'Player 2').trim().slice(0, 20) || 'Player 2';
    const fighterId = String(payload.fighterId || 'witch').slice(0, 32);
    const skinTier = sanitizeSkin(payload.skinTier);

    if (room.guest && room.status === 'active' && room.guest.name.toLowerCase() !== name.toLowerCase()) {
      return { status: 409, body: { error: `Duel #${code} allaqachon to‘lgan (2/2 o‘yinchi)!` } };
    }

    if (!room.guest || room.status === 'waiting') {
      room.guest = {
        name,
        fighterId,
        skinTier,
        hp: room.maxHp,
        combo: 0,
        qIdx: 0,
        correct: 0,
        wrong: 0,
        joinedAt: Date.now(),
      };
      room.status = 'active';
      room.winner = null;
      room.host.hp = room.maxHp;
      room.host.combo = 0;
      room.host.qIdx = 0;
      room.eventSeq += 1;
      const joinLog: DuelLogEntry = {
        seq: room.eventSeq,
        side: 'sys',
        text: `⚔️ ${name} duelga qo‘shildi! Jang boshlandi!`,
      };
      room.logs = [joinLog, ...room.logs].slice(0, 8);
      await kvSaveRoom(room);
    }

    return { status: 200, body: { ok: true, role: 'guest', room: serializeRoom(room, false) } };
  }

  // 3. SUBMIT INDEPENDENT LIVE ANSWER (`pramoy ketadi`!)
  if (action === 'answer') {
    const code = normalizeCode(payload.roomCode);
    const role = payload.role === 'host' ? 'host' : payload.role === 'guest' ? 'guest' : null;
    const qIdx = Number(payload.qIdx);
    const optIdx = Number(payload.optIdx);
    const superArmed = Boolean(payload.superArmed);

    if (!code || !role || !Number.isInteger(qIdx) || !Number.isInteger(optIdx)) {
      return { status: 400, body: { error: 'Noto‘g‘ri javob so‘rovi' } };
    }
    const room = await kvGetRoom(code);
    if (!room) return { status: 404, body: { error: 'Duel topilmadi' } };
    if (room.status !== 'active' || !room.guest) {
      return { status: 200, body: { ok: true, correct: false, room: serializeRoom(room, false) } };
    }

    const me = role === 'host' ? room.host : room.guest;
    const opp = role === 'host' ? room.guest : room.host;

    // Ignore duplicate submission for already-passed question
    if (qIdx !== me.qIdx) {
      return { status: 200, body: { ok: true, stale: true, room: serializeRoom(room, false) } };
    }

    // Ensure shared deck always stays ahead of the fastest player
    if (me.qIdx >= room.questions.length - 4) {
      room.questions.push(...generateQuestionBatch(room.codeLang, room.tier, 16));
    }

    const question = room.questions[qIdx];
    const isCorrect = Boolean(question) && optIdx === question.answerIndex;
    me.qIdx += 1;

    room.eventSeq += 1;
    if (isCorrect) {
      me.correct += 1;
      me.combo += 1;
      const mult = (1 + Math.min(me.combo - 1, 6) * 0.16) * (superArmed ? 2 : 1);
      const dmg = Math.round(185 * mult);
      const crit = superArmed || me.combo >= 3;
      opp.hp = Math.max(0, opp.hp - dmg);
      room.lastHit = {
        seq: room.eventSeq,
        attacker: role,
        label: `${crit ? '🔥 ' : '⚡ '}-${dmg} HP`,
        crit,
      };
      const hitLog: DuelLogEntry = {
        seq: room.eventSeq,
        side: role,
        text: `${me.name}: -${dmg} HP${me.combo >= 2 ? ` (COMBO ×${me.combo})` : ''}`,
      };
      room.logs = [hitLog, ...room.logs].slice(0, 8);

      if (opp.hp <= 0) {
        room.status = 'finished';
        room.winner = role;
      }
    } else {
      me.wrong += 1;
      me.combo = 0;
      const recoil = 90;
      me.hp = Math.max(0, me.hp - recoil);
      const oppRole: DuelRole = role === 'host' ? 'guest' : 'host';
      room.lastHit = {
        seq: room.eventSeq,
        attacker: oppRole,
        label: `💥 -${recoil} HP`,
        crit: false,
      };
      const errLog: DuelLogEntry = {
        seq: room.eventSeq,
        side: oppRole,
        text: `${me.name}: Xato! (-${recoil} HP)`,
      };
      room.logs = [errLog, ...room.logs].slice(0, 8);

      if (me.hp <= 0) {
        room.status = 'finished';
        room.winner = oppRole;
      }
    }

    await kvSaveRoom(room);
    return {
      status: 200,
      body: {
        ok: true,
        correct: isCorrect,
        answerIndex: question?.answerIndex ?? 0,
        room: serializeRoom(room, false),
      },
    };
  }

  // 4. REMATCH IN SAME ROOM WITH FRESH SHARED TEST DECK
  if (action === 'rematch') {
    const code = normalizeCode(payload.roomCode);
    const room = await kvGetRoom(code);
    if (!room || !room.guest) return { status: 404, body: { error: 'Duel topilmadi' } };

    room.questions = generateQuestionBatch(room.codeLang, room.tier, 36);
    room.status = 'active';
    room.winner = null;
    room.lastHit = null;
    room.host.hp = room.maxHp;
    room.host.combo = 0;
    room.host.qIdx = 0;
    room.host.correct = 0;
    room.host.wrong = 0;
    room.guest.hp = room.maxHp;
    room.guest.combo = 0;
    room.guest.qIdx = 0;
    room.guest.correct = 0;
    room.guest.wrong = 0;
    room.eventSeq += 1;
    room.logs = [
      { seq: room.eventSeq, side: 'sys', text: `🔥 Revansh boshlandi! Yangi umumiy test (#${room.code})` },
    ];
    await kvSaveRoom(room);
    return { status: 200, body: { ok: true, room: serializeRoom(room, false) } };
  }

  return { status: 400, body: { error: 'Noma’lum action' } };
}
