import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ensureSchema, isDbConfigured } from './db.js';

export type ShopCategory = 'merch' | 'student_perks' | 'skins';

export type ShopItemOverride = {
  id: string;
  category?: ShopCategory;
  name?: { UZ: string; RU: string };
  desc?: { UZ: string; RU: string };
  price?: number;
  stock?: number;
  icon?: string;
  image?: string;
  tag?: { UZ: string; RU: string };
  hidden?: boolean;
};

export type CustomShopItem = {
  id: string;
  category: ShopCategory;
  name: { UZ: string; RU: string };
  desc: { UZ: string; RU: string };
  price: number;
  stock: number;
  icon: string;
  image?: string;
  tag: { UZ: string; RU: string };
  hidden?: boolean;
};

export type AdminEntry = {
  tgId: number;
  username?: string;
  label?: string;
  role: 'super' | 'admin';
  addedAt: string;
  addedBy?: string;
};

export type ShopConfigState = {
  itemOverrides: Record<string, ShopItemOverride>;
  customItems: CustomShopItem[];
  heroPriceOverrides: Record<string, number>;
  adminEntries: AdminEntry[];
  updatedAt: string;
  updatedBy: string;
};

export const SUPER_ADMIN_TG_ID = 6150570776;
export const SUPER_ADMIN_USERNAME = 'anvar_sn';

export const SUPER_ADMIN_ENTRY: AdminEntry = {
  tgId: SUPER_ADMIN_TG_ID,
  username: SUPER_ADMIN_USERNAME,
  label: 'Anvarbek (Bosh Admin)',
  role: 'super',
  addedAt: '2026-01-01T00:00:00.000Z',
  addedBy: 'system',
};

function sanitizeUsername(u?: string | null): string {
  return (u || '').trim().replace(/^@/, '').toLowerCase();
}

function parseTgId(raw: unknown): number {
  const n = typeof raw === 'number' ? raw : Number(String(raw || '').trim());
  if (!Number.isSafeInteger(n) || n <= 0) return 0;
  return n;
}

function normalizeAdminEntries(list?: AdminEntry[]): AdminEntry[] {
  const byId = new Map<number, AdminEntry>();
  byId.set(SUPER_ADMIN_TG_ID, { ...SUPER_ADMIN_ENTRY });

  // Merge env ADMIN_IDS (comma-separated numeric Telegram IDs)
  const envIds = (process.env.ADMIN_IDS || '')
    .split(',')
    .map(s => parseTgId(s))
    .filter(n => n > 0);
  for (const envId of envIds) {
    if (!byId.has(envId)) {
      byId.set(envId, {
        tgId: envId,
        label: 'Env Admin',
        role: envId === SUPER_ADMIN_TG_ID ? 'super' : 'admin',
        addedAt: '2026-01-01T00:00:00.000Z',
        addedBy: 'env',
      });
    }
  }

  if (Array.isArray(list)) {
    for (const entry of list) {
      const id = parseTgId(entry?.tgId);
      if (!id) continue;
      if (id === SUPER_ADMIN_TG_ID) {
        byId.set(SUPER_ADMIN_TG_ID, {
          ...SUPER_ADMIN_ENTRY,
          label: entry.label?.trim() || SUPER_ADMIN_ENTRY.label,
        });
      } else {
        byId.set(id, {
          tgId: id,
          username: sanitizeUsername(entry.username) || undefined,
          label: entry.label?.trim() || undefined,
          role: 'admin',
          addedAt: entry.addedAt || new Date().toISOString(),
          addedBy: entry.addedBy || '@anvar_sn',
        });
      }
    }
  }

  return Array.from(byId.values()).sort((a, b) => {
    if (a.role === 'super' && b.role !== 'super') return -1;
    if (b.role === 'super' && a.role !== 'super') return 1;
    return a.tgId - b.tgId;
  });
}

function emptyConfig(preserveAdmins?: AdminEntry[]): ShopConfigState {
  return {
    itemOverrides: {},
    customItems: [],
    heroPriceOverrides: {},
    adminEntries: normalizeAdminEntries(preserveAdmins),
    updatedAt: new Date().toISOString(),
    updatedBy: `@${SUPER_ADMIN_USERNAME} (${SUPER_ADMIN_TG_ID})`,
  };
}

const DATA_FILE = path.resolve(process.cwd(), 'server', 'data', 'shop-overrides.json');

let memoryConfig: ShopConfigState | null = null;
let dbHydrated = false;

export async function hydrateShopFromDb(): Promise<ShopConfigState> {
  const local = loadFromDisk();
  if (dbHydrated && memoryConfig) return memoryConfig;
  const pool = await ensureSchema();
  if (!pool) return local;
  try {
    const res = await pool.query(`SELECT config_json FROM urdu_shop_state WHERE id = 1 LIMIT 1`);
    if (res.rows[0]?.config_json) {
      const parsed = res.rows[0].config_json as Partial<ShopConfigState>;
      memoryConfig = {
        ...emptyConfig(parsed.adminEntries),
        ...parsed,
        itemOverrides: parsed.itemOverrides || {},
        customItems: Array.isArray(parsed.customItems) ? parsed.customItems : [],
        heroPriceOverrides: parsed.heroPriceOverrides || {},
        adminEntries: normalizeAdminEntries(parsed.adminEntries),
      };
    }
    dbHydrated = true;
    return memoryConfig || local;
  } catch (err) {
    console.error('Shop DB load error:', err);
    return local;
  }
}

export async function saveToDbAndDisk(cfg: ShopConfigState): Promise<void> {
  saveToDisk(cfg);
  const pool = await ensureSchema();
  if (!pool) return;
  try {
    const normalized = memoryConfig || cfg;
    await pool.query(
      `INSERT INTO urdu_shop_state (id, config_json, updated_at)
       VALUES (1, $1::jsonb, NOW())
       ON CONFLICT (id)
       DO UPDATE SET config_json = EXCLUDED.config_json, updated_at = NOW()`,
      [JSON.stringify(normalized)]
    );
    dbHydrated = true;
  } catch (err) {
    console.error('Shop DB save error:', err);
  }
}

function loadFromDisk(): ShopConfigState {
  if (memoryConfig) return memoryConfig;
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as Partial<ShopConfigState>;
      memoryConfig = {
        ...emptyConfig(parsed.adminEntries),
        ...parsed,
        itemOverrides: parsed.itemOverrides || {},
        customItems: Array.isArray(parsed.customItems) ? parsed.customItems : [],
        heroPriceOverrides: parsed.heroPriceOverrides || {},
        adminEntries: normalizeAdminEntries(parsed.adminEntries),
      };
      return memoryConfig;
    }
  } catch {
    // ignore disk read errors (e.g. read-only serverless fs)
  }
  memoryConfig = emptyConfig();
  return memoryConfig;
}

function saveToDisk(cfg: ShopConfigState) {
  const normalized: ShopConfigState = {
    ...cfg,
    adminEntries: normalizeAdminEntries(cfg.adminEntries),
  };
  memoryConfig = normalized;
  try {
    const dir = path.dirname(DATA_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(normalized, null, 2), 'utf-8');
  } catch {
    // Serverless environments like Vercel may have read-only fs; memoryConfig remains live
  }
}

export function getAllAdmins(): AdminEntry[] {
  return normalizeAdminEntries(loadFromDisk().adminEntries);
}

export function getAdminIds(): number[] {
  return getAllAdmins().map(a => a.tgId);
}

export function getAdminUsernames(): string[] {
  const fromEnv = (process.env.ADMIN_USERNAMES || '')
    .split(',')
    .map(s => sanitizeUsername(s))
    .filter(Boolean);
  const fromEntries = getAllAdmins()
    .map(a => sanitizeUsername(a.username))
    .filter(Boolean);
  return Array.from(new Set([SUPER_ADMIN_USERNAME, ...fromEnv, ...fromEntries]));
}

export function isAdminUsername(username?: string | null): boolean {
  const clean = sanitizeUsername(username);
  if (!clean) return false;
  return getAdminUsernames().includes(clean);
}

export function isAdminId(tgId?: number | string | null): boolean {
  const id = parseTgId(tgId);
  if (!id) return false;
  return getAdminIds().includes(id);
}

export function isAdminIdentity(tgId?: number | string | null, username?: string | null): boolean {
  return isAdminId(tgId) || isAdminUsername(username);
}

export function isSuperAdminIdentity(tgId?: number | string | null, username?: string | null): boolean {
  return parseTgId(tgId) === SUPER_ADMIN_TG_ID || sanitizeUsername(username) === SUPER_ADMIN_USERNAME;
}

export function addAdminByTgId(
  tgIdRaw: unknown,
  usernameRaw?: string,
  labelRaw?: string,
  actor = `@${SUPER_ADMIN_USERNAME}`
): { ok: boolean; error?: string; entry?: AdminEntry; config?: ShopConfigState } {
  const tgId = parseTgId(tgIdRaw);
  if (!tgId || String(tgId).length < 5) {
    return { ok: false, error: 'To‘g‘ri Telegram ID raqamini kiriting (masalan: 6150570776)' };
  }
  const current = loadFromDisk();
  const username = sanitizeUsername(usernameRaw) || undefined;
  const label = (labelRaw || '').trim().slice(0, 48) || undefined;

  const entry: AdminEntry =
    tgId === SUPER_ADMIN_TG_ID
      ? { ...SUPER_ADMIN_ENTRY, label: label || SUPER_ADMIN_ENTRY.label }
      : {
          tgId,
          username,
          label: label || (username ? `@${username}` : `Admin ${tgId}`),
          role: 'admin',
          addedAt: new Date().toISOString(),
          addedBy: actor,
        };

  const filtered = current.adminEntries.filter(a => a.tgId !== tgId);
  const next: ShopConfigState = {
    ...current,
    adminEntries: normalizeAdminEntries([...filtered, entry]),
    updatedAt: new Date().toISOString(),
    updatedBy: actor,
  };
  saveToDisk(next);
  return { ok: true, entry, config: memoryConfig || next };
}

export function removeAdminByTgId(
  tgIdRaw: unknown,
  actor = `@${SUPER_ADMIN_USERNAME}`
): { ok: boolean; error?: string; config?: ShopConfigState } {
  const tgId = parseTgId(tgIdRaw);
  if (!tgId) return { ok: false, error: 'Telegram ID noto‘g‘ri' };
  if (tgId === SUPER_ADMIN_TG_ID) {
    return { ok: false, error: 'Bosh admin (6150570776 • @anvar_sn) ni o‘chirib bo‘lmaydi!' };
  }
  const current = loadFromDisk();
  const exists = current.adminEntries.some(a => a.tgId === tgId);
  if (!exists) {
    return { ok: false, error: `ID ${tgId} adminlar ro‘yxatida topilmadi` };
  }
  const next: ShopConfigState = {
    ...current,
    adminEntries: normalizeAdminEntries(current.adminEntries.filter(a => a.tgId !== tgId)),
    updatedAt: new Date().toISOString(),
    updatedBy: actor,
  };
  saveToDisk(next);
  return { ok: true, config: memoryConfig || next };
}

function verifyTelegramInitDataUser(
  initData: string,
  botToken: string
): { id?: number; username?: string } | null {
  try {
    const params = new URLSearchParams(initData);
    const hash = params.get('hash');
    if (!hash) return null;
    params.delete('hash');
    const dataCheckString = Array.from(params.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `${k}=${v}`)
      .join('\n');
    const secret = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
    const expected = crypto.createHmac('sha256', secret).update(dataCheckString).digest('hex');
    if (expected !== hash) return null;
    const userRaw = params.get('user');
    if (!userRaw) return null;
    const user = JSON.parse(userRaw) as { id?: number; username?: string };
    return user;
  } catch {
    return null;
  }
}

function authorizeAdminRequest(body: Record<string, unknown>): { ok: boolean; actor: string } {
  const botToken = process.env.TELEGRAM_BOT_TOKEN || process.env.BOT_TOKEN || '';
  const initData = typeof body.initData === 'string' ? body.initData : '';
  const tgId = parseTgId(body.adminTgId);
  const tgUser = typeof body.adminUsername === 'string' ? body.adminUsername : '';
  const adminPass = typeof body.adminPass === 'string' ? body.adminPass : '';
  const expectedPass = process.env.ADMIN_PASS || 'anvar_sn_2026';

  if (initData && botToken) {
    const verified = verifyTelegramInitDataUser(initData, botToken);
    if (verified && isAdminIdentity(verified.id, verified.username)) {
      const label = verified.username ? `@${verified.username}` : `ID:${verified.id}`;
      return { ok: true, actor: label };
    }
  }

  if (isAdminIdentity(tgId, tgUser)) {
    const label = sanitizeUsername(tgUser)
      ? `@${sanitizeUsername(tgUser)}`
      : `ID:${tgId}`;
    return { ok: true, actor: label };
  }

  if (adminPass && adminPass === expectedPass) {
    return { ok: true, actor: `@${SUPER_ADMIN_USERNAME} (${SUPER_ADMIN_TG_ID})` };
  }

  return { ok: false, actor: '' };
}

function buildPublicPayload(config: ShopConfigState) {
  return {
    ok: true,
    dbConnected: isDbConfigured(),
    config,
    admins: getAdminUsernames(),
    adminIds: getAdminIds(),
    adminEntries: getAllAdmins(),
    superAdminId: SUPER_ADMIN_TG_ID,
  };
}

export async function handleShopGet(): Promise<{ status: number; body: unknown }> {
  const config = await hydrateShopFromDb();
  return {
    status: 200,
    body: buildPublicPayload(config),
  };
}

export async function handleShopPost(body: Record<string, unknown>): Promise<{ status: number; body: unknown }> {
  await hydrateShopFromDb();
  const auth = authorizeAdminRequest(body);
  if (!auth.ok) {
    return {
      status: 403,
      body: { ok: false, error: `Admin ruxsati talab qilinadi (@${SUPER_ADMIN_USERNAME} • ID ${SUPER_ADMIN_TG_ID})` },
    };
  }

  const action = String(body.action || 'save');

  if (action === 'add_admin') {
    const res = addAdminByTgId(
      body.tgId,
      typeof body.username === 'string' ? body.username : undefined,
      typeof body.label === 'string' ? body.label : undefined,
      auth.actor
    );
    if (!res.ok || !res.config) {
      return { status: 400, body: { ok: false, error: res.error || 'Admin qo‘shishda xatolik' } };
    }
    await saveToDbAndDisk(res.config);
    return { status: 200, body: buildPublicPayload(memoryConfig || res.config) };
  }

  if (action === 'remove_admin') {
    const res = removeAdminByTgId(body.tgId, auth.actor);
    if (!res.ok || !res.config) {
      return { status: 400, body: { ok: false, error: res.error || 'Adminni o‘chirishda xatolik' } };
    }
    await saveToDbAndDisk(res.config);
    return { status: 200, body: buildPublicPayload(memoryConfig || res.config) };
  }

  if (action === 'reset') {
    const current = loadFromDisk();
    const fresh = emptyConfig(current.adminEntries);
    fresh.updatedBy = auth.actor;
    await saveToDbAndDisk(fresh);
    return { status: 200, body: buildPublicPayload(memoryConfig || fresh) };
  }

  const incoming = (body.config || {}) as Partial<ShopConfigState>;
  const current = loadFromDisk();

  const next: ShopConfigState = {
    itemOverrides:
      incoming.itemOverrides && typeof incoming.itemOverrides === 'object'
        ? incoming.itemOverrides
        : current.itemOverrides,
    customItems: Array.isArray(incoming.customItems)
      ? incoming.customItems.slice(0, 60)
      : current.customItems,
    heroPriceOverrides:
      incoming.heroPriceOverrides && typeof incoming.heroPriceOverrides === 'object'
        ? incoming.heroPriceOverrides
        : current.heroPriceOverrides,
    adminEntries: Array.isArray(incoming.adminEntries)
      ? normalizeAdminEntries(incoming.adminEntries)
      : normalizeAdminEntries(current.adminEntries),
    updatedAt: new Date().toISOString(),
    updatedBy: auth.actor,
  };

  await saveToDbAndDisk(next);
  return { status: 200, body: buildPublicPayload(memoryConfig || next) };
}
