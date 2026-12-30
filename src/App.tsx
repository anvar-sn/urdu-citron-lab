import { useEffect, useMemo, useRef, useState } from 'react';
import { levels } from './game';
import { RobotLab3D, type LevelRecord, type RobotSettings } from './components/RobotLab3D';
import { ItFightersGame } from './components/ItFightersGame';
import { TypingGame } from './components/TypingGame';
import { QrCodeSvg } from './components/QrCodeSvg';
import { OnboardingWizard } from './components/OnboardingWizard';
import { CinematicIntro } from './components/CinematicIntro';
import {
  ADMIN_TG_IDS,
  ADMIN_TG_USERNAMES,
  CAMPUS_QUESTS,
  DAILY_BIT_CAPS,
  getHeroTierImage,
  HEROES,
  INITIAL_CAMPUS_FEED,
  SECRET_PROMO_CODES,
  SHOP_ITEMS,
  SHOP_PRESET_IMAGES,
  SUPER_ADMIN_TG_ID,
  type AdminEntry,
  type LeaderboardEntry,
  type ShopItem,
} from './data/superAppData';
import { codeLangLabel, type CodeLang } from './data/questionEngine';
import { playClick, playError, playPickup, playVictory } from './sound';

type HubTab = 'hero' | 'quests' | 'qr' | 'shop';
type ActiveApp = 'hub' | 'robot3d' | 'fighters' | 'typing';
type QuestFilter = 'all' | 'games' | 'challenges' | 'zones' | 'secrets';
type ShopTab = 'perks' | 'heroes';

type FeedEvent = {
  time: string;
  user: string | { UZ: string; RU: string };
  text: { UZ: string; RU: string };
  bits: number;
};

type Purchase = {
  id: string;
  itemId: string;
  code: string;
  at: string;
};

type DailyBitBucket = keyof typeof DAILY_BIT_CAPS;

type DailyBitLog = {
  date: string;
} & Record<DailyBitBucket, number>;

type BitLedgerEntry = {
  time: string;
  delta: number;
  reason: { UZ: string; RU: string };
};

type SuperSave = {
  sessionId: string;
  sessionDeadline: number;
  onboarded: boolean;
  introSeen?: boolean;
  studentGroup: string;
  settings: RobotSettings;
  codeLang: CodeLang;
  heroId: string;
  ownedHeroes: string[];
  bits: number;
  bonusAtk: number;
  bonusMana: number;
  chestClaimed: boolean;
  lastChestDate: string;
  welcomeBonusClaimed: boolean;
  duckDismissed: boolean;
  shopDuckDismissed?: boolean;
  pinnedGoalItemId?: string | null;
  inviteClaimed?: boolean;
  referralCredited?: boolean;
  records: Record<number, LevelRecord>;
  rewardedLabIds: number[];
  hackedLabIds: number[];
  readMsgIds: string[];
  defeatedBosses: number[];
  defeatedTypingBosses: string[];
  bestEndlessStreak: number;
  typingTiers: number;
  bestWpm: number;
  claimedQuests: string[];
  usedPromos: string[];
  dailyBitLog: DailyBitLog;
  bitLedger: BitLedgerEntry[];
  purchases: Purchase[];
  feed: FeedEvent[];
};

const STORAGE_KEY = 'urdu_citron_super_v4';
const SHOP_CFG_STORAGE_KEY = 'urdu_citron_shop_cfg_v1';

function getTgUserIdSync(): number {
  try {
    const tgUser = (
      window as unknown as {
        Telegram?: { WebApp?: { initDataUnsafe?: { user?: { id?: number } } } };
      }
    ).Telegram?.WebApp?.initDataUnsafe?.user;
    return Number(tgUser?.id || 0) || 0;
  } catch {
    return 0;
  }
}

function getScopedStorageKey(): string {
  const tgId = getTgUserIdSync();
  return tgId > 0 ? `${STORAGE_KEY}_tg_${tgId}` : `${STORAGE_KEY}_web`;
}
const SESSION_DURATION_MS = 3 * 60 * 60 * 1000;

type ShopItemOverride = {
  id: string;
  category?: ShopItem['category'];
  name?: { UZ: string; RU: string };
  desc?: { UZ: string; RU: string };
  price?: number;
  stock?: number;
  icon?: string;
  image?: string;
  tag?: { UZ: string; RU: string };
  hidden?: boolean;
};

type ShopConfig = {
  itemOverrides: Record<string, ShopItemOverride>;
  customItems: ShopItem[];
  heroPriceOverrides: Record<string, number>;
  updatedAt?: string;
  updatedBy?: string;
};

function emptyShopConfig(): ShopConfig {
  return {
    itemOverrides: {},
    customItems: [],
    heroPriceOverrides: {},
  };
}

function loadCachedShopConfig(): ShopConfig {
  try {
    const raw = localStorage.getItem(SHOP_CFG_STORAGE_KEY);
    if (!raw) return emptyShopConfig();
    const p = JSON.parse(raw) as Partial<ShopConfig>;
    return {
      itemOverrides: p.itemOverrides && typeof p.itemOverrides === 'object' ? p.itemOverrides : {},
      customItems: Array.isArray(p.customItems) ? p.customItems : [],
      heroPriceOverrides: p.heroPriceOverrides && typeof p.heroPriceOverrides === 'object' ? p.heroPriceOverrides : {},
      updatedAt: p.updatedAt,
      updatedBy: p.updatedBy,
    };
  } catch {
    return emptyShopConfig();
  }
}

function todayDateKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function emptyDailyBitLog(date = todayDateKey()): DailyBitLog {
  return {
    date,
    labInfinite: 0,
    labHack: 0,
    onlineDuel: 0,
    local2p: 0,
    arenaEndless: 0,
    tournament: 0,
    typingEndless: 0,
  };
}

function getFreshDailyLog(log?: DailyBitLog): DailyBitLog {
  const today = todayDateKey();
  if (!log || log.date !== today) return emptyDailyBitLog(today);
  return { ...emptyDailyBitLog(today), ...log, date: today };
}

function genUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return '7914eee2-ca4e-407c-a745-49422cfed16f';
}

function nowTimeStr(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function loadSuperSave(): SuperSave {
  let qsLang: 'UZ' | 'RU' | null = null;
  let fromStartVideo = false;
  try {
    const qs = new URLSearchParams(window.location.search);
    const l = (qs.get('lang') || '').toUpperCase();
    if (l === 'UZ' || l === 'RU') qsLang = l;
    if (qs.get('fromStart') === '1') fromStartVideo = true;
  } catch {
    // ignore
  }

  const fallback: SuperSave = {
    sessionId: genUuid(),
    sessionDeadline: Date.now() + SESSION_DURATION_MS,
    onboarded: false,
    introSeen: fromStartVideo,
    studentGroup: qsLang === 'RU' ? 'Компьютерные науки • гр. 221' : 'Kompyuter ilmlari • 221-guruh',
    settings: { playerName: 'Anvarbek', lang: qsLang || 'UZ', sound: true, motion: true, quality: 'high' },
    codeLang: 'python',
    heroId: 'casual',
    ownedHeroes: ['casual', 'casual_girl', 'witch'],
    bits: 0,
    bonusAtk: 0,
    bonusMana: 0,
    chestClaimed: false,
    lastChestDate: '',
    welcomeBonusClaimed: false,
    duckDismissed: false,
    records: {},
    rewardedLabIds: [],
    hackedLabIds: [],
    readMsgIds: [],
    defeatedBosses: [],
    defeatedTypingBosses: [],
    bestEndlessStreak: 0,
    typingTiers: 0,
    bestWpm: 0,
    claimedQuests: [],
    usedPromos: [],
    dailyBitLog: emptyDailyBitLog(),
    bitLedger: [],
    purchases: [],
    feed: INITIAL_CAMPUS_FEED,
  };
  try {
    const raw = localStorage.getItem(getScopedStorageKey());
    if (!raw) return fallback;
    const p = JSON.parse(raw) as Partial<SuperSave>;
    const existingRecords = p.records || {};
    const inferredRewardedLabs = Object.entries(existingRecords)
      .filter(([, r]) => r?.completed)
      .map(([k]) => Number(k))
      .filter(n => Number.isFinite(n));
    return {
      ...fallback,
      ...p,
      introSeen: Boolean(p.introSeen || p.onboarded || fromStartVideo),
      welcomeBonusClaimed: Boolean(p.welcomeBonusClaimed || p.onboarded),
      lastChestDate: p.lastChestDate || (p.chestClaimed ? todayDateKey() : ''),
      rewardedLabIds: Array.isArray(p.rewardedLabIds)
        ? Array.from(new Set([...p.rewardedLabIds, ...inferredRewardedLabs]))
        : inferredRewardedLabs,
      hackedLabIds: Array.isArray(p.hackedLabIds) ? p.hackedLabIds : [],
      defeatedTypingBosses: Array.isArray(p.defeatedTypingBosses) ? p.defeatedTypingBosses : [],
      dailyBitLog: getFreshDailyLog(p.dailyBitLog),
      bitLedger: Array.isArray(p.bitLedger) ? p.bitLedger.slice(0, 30) : [],
      ownedHeroes:
        Array.isArray(p.ownedHeroes) && p.ownedHeroes.length > 0
          ? Array.from(new Set([...p.ownedHeroes, 'casual', 'casual_girl', 'witch']))
          : fallback.ownedHeroes,
      settings: {
        ...fallback.settings,
        ...(p.settings || {}),
        lang: qsLang || p.settings?.lang || fallback.settings.lang,
      },
      sessionDeadline: p.sessionDeadline && p.sessionDeadline > Date.now() ? p.sessionDeadline : fallback.sessionDeadline,
      feed: Array.isArray(p.feed)
        ? p.feed.filter(ev => {
            const u = typeof ev.user === 'string' ? ev.user : ev.user?.UZ || '';
            // Purge legacy fake mock bot entries from old localStorage
            return !/^(Javohir|Madina|Bexruz|Dilshod|Sevara)\s*\(\d+-guruh\)/.test(u);
          })
        : [],
    };
  } catch {
    return fallback;
  }
}

function DuckPixelSvg() {
  return (
    <svg viewBox="0 0 32 32" width="44" height="44" aria-hidden="true" style={{ imageRendering: 'pixelated', flexShrink: 0 }}>
      <rect width="32" height="32" rx="8" fill="#231942" />
      <rect x="11" y="7" width="9" height="8" fill="#facc15" />
      <rect x="18" y="10" width="5" height="3" fill="#f97316" />
      <rect x="15" y="9" width="2" height="2" fill="#0b111c" />
      <rect x="8" y="15" width="14" height="9" fill="#facc15" />
      <rect x="6" y="16" width="3" height="5" fill="#eab308" />
      <rect x="11" y="17" width="6" height="4" fill="#fde047" />
      <rect x="11" y="24" width="3" height="2" fill="#f97316" />
      <rect x="17" y="24" width="3" height="2" fill="#f97316" />
    </svg>
  );
}

export function App() {
  const [save, setSave] = useState<SuperSave>(() => loadSuperSave());
  const [initialDuelCode] = useState<string>(() => {
    try {
      return (new URLSearchParams(window.location.search).get('duel') || '')
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 8);
    } catch {
      return '';
    }
  });
  const [initialTab] = useState<HubTab>(() => {
    try {
      const tParam = (new URLSearchParams(window.location.search).get('tab') || '').toLowerCase();
      if (tParam === 'hero' || tParam === 'quests' || tParam === 'qr' || tParam === 'shop') {
        return tParam;
      }
    } catch {
      // ignore
    }
    return 'quests';
  });
  const [activeApp, setActiveApp] = useState<ActiveApp>(() =>
    initialDuelCode ? 'fighters' : 'hub'
  );
  const [tab, setTab] = useState<HubTab>(initialTab);
  const [shopTab, setShopTab] = useState<ShopTab>('perks');
  const [heroFactionTab, setHeroFactionTab] = useState<'hero' | 'villain'>('hero');
  const [heroModalOpen, setHeroModalOpen] = useState(false);
  const [previewHeroId, setPreviewHeroId] = useState<string>('casual');
  const [showIntroGate, setShowIntroGate] = useState<boolean>(false);
  const [storyModalOpen, setStoryModalOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [cloudBoard, setCloudBoard] = useState<LeaderboardEntry[]>([]);
  const [cloudFeed, setCloudFeed] = useState<FeedEvent[]>([]);
  const [dbConnected, setDbConnected] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState('');
  const [editingGroup, setEditingGroup] = useState(false);
  const [groupDraft, setGroupDraft] = useState('');
  const [qrShopItemId, setQrShopItemId] = useState<string | null>(null);
  const [onboardStartStep, setOnboardStartStep] = useState<0 | 1>(0);
  const [tourStep, setTourStep] = useState<number | null>(null);
  const [faqOpenIdx, setFaqOpenIdx] = useState<number | null>(0);
  const [fortuneIdx, setFortuneIdx] = useState<number>(() => Math.floor(Math.random() * 6));
  const [qrTick, setQrTick] = useState<number>(() => Date.now());
  const [qrDuckDismissed, setQrDuckDismissed] = useState(false);

  const [questFilter, setQuestFilter] = useState<QuestFilter>('all');
  const [onlyOpenQuests, setOnlyOpenQuests] = useState(false);
  const [questView, setQuestView] = useState<'floors' | 'map'>('floors');

  const [promoInput, setPromoInput] = useState('');
  const [promoMsg, setPromoMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminPin, setAdminPin] = useState('');
  const [adminUnlocked, setAdminUnlocked] = useState(false);
  const [tgUserId, setTgUserId] = useState<number>(() => {
    try {
      const qs = new URLSearchParams(window.location.search);
      const qsId = Number((qs.get('adminId') || qs.get('tgId') || '').trim());
      if (Number.isSafeInteger(qsId) && qsId > 0) return qsId;
      const tgId = (
        window as unknown as { Telegram?: { WebApp?: { initDataUnsafe?: { user?: { id?: number } } } } }
      ).Telegram?.WebApp?.initDataUnsafe?.user?.id;
      return typeof tgId === 'number' && tgId > 0 ? tgId : 0;
    } catch {
      return 0;
    }
  });
  const [tgUsername, setTgUsername] = useState<string>(() => {
    try {
      const qsAdmin = (new URLSearchParams(window.location.search).get('admin') || '').trim().replace(/^@/, '');
      if (qsAdmin) return qsAdmin;
      const tgU = (
        window as unknown as { Telegram?: { WebApp?: { initDataUnsafe?: { user?: { username?: string } } } } }
      ).Telegram?.WebApp?.initDataUnsafe?.user?.username;
      return tgU ? tgU.trim().replace(/^@/, '') : '';
    } catch {
      return '';
    }
  });
  const [serverAdmins, setServerAdmins] = useState<string[]>(() => [...ADMIN_TG_USERNAMES]);
  const [serverAdminIds, setServerAdminIds] = useState<number[]>(() => [...ADMIN_TG_IDS]);
  const [adminEntries, setAdminEntries] = useState<AdminEntry[]>(() => [
    {
      tgId: SUPER_ADMIN_TG_ID,
      username: 'anvar_sn',
      label: 'Anvarbek (Bosh Admin)',
      role: 'super',
      addedAt: '2026-01-01T00:00:00.000Z',
    },
  ]);
  const [shopConfig, setShopConfig] = useState<ShopConfig>(() => loadCachedShopConfig());
  const [adminEditMode, setAdminEditMode] = useState(false);
  const [adminManagerOpen, setAdminManagerOpen] = useState(false);
  const [newAdminTgId, setNewAdminTgId] = useState('');
  const [newAdminUsername, setNewAdminUsername] = useState('');
  const [newAdminLabel, setNewAdminLabel] = useState('');
  const [adminManagerMsg, setAdminManagerMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [shopSyncStatus, setShopSyncStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [shopEditor, setShopEditor] = useState<{ mode: 'edit' | 'create'; draft: ShopItem } | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const [telegramSynced, setTelegramSynced] = useState(false);

  const cleanTgUser = tgUsername.trim().replace(/^@/, '').toLowerCase();
  const numericTgId = Number.isSafeInteger(tgUserId) && tgUserId > 0 ? tgUserId : 0;
  const isSuperAdmin = numericTgId === SUPER_ADMIN_TG_ID || cleanTgUser === 'anvar_sn';
  const isAdmin = Boolean(
    adminUnlocked ||
      (numericTgId > 0 && serverAdminIds.includes(numericTgId)) ||
      (cleanTgUser && serverAdmins.includes(cleanTgUser))
  );
  const effectiveBits = isAdmin ? 999999 : save.bits;

  const lang = save.settings.lang;
  const t = (uz: string, ru: string) => (lang === 'UZ' ? uz : ru);

  const flashToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(prev => (prev === msg ? null : prev)), 3000);
  };

  useEffect(() => {
    document.title =
      lang === 'UZ'
        ? 'Urganch Davlat Universiteti · Sun’iy Intellekt Laboratoriyasi — Dasturlash Platformasi'
        : 'Ургенчский государственный университет · Лаборатория ИИ — Платформа программирования';
    document.documentElement.lang = lang === 'UZ' ? 'uz' : 'ru';
  }, [lang]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [tab]);

  useEffect(() => {
    try {
      localStorage.setItem(getScopedStorageKey(), JSON.stringify(save));
    } catch {
      // ignore
    }
  }, [save]);

  useEffect(() => {
    const tg = (window as unknown as {
      Telegram?: {
        WebApp?: {
          ready?: () => void;
          expand?: () => void;
          isVersionAtLeast?: (v: string) => boolean;
          requestFullscreen?: () => void;
          exitFullscreen?: () => void;
          disableVerticalSwipes?: () => void;
          isFullscreen?: boolean;
          platform?: string;
          safeAreaInset?: { top?: number; bottom?: number };
          contentSafeAreaInset?: { top?: number; bottom?: number };
          onEvent?: (ev: string, cb: () => void) => void;
          offEvent?: (ev: string, cb: () => void) => void;
          setHeaderColor?: (c: string) => void;
          setBackgroundColor?: (c: string) => void;
          initData?: string;
          initDataUnsafe?: { user?: { id?: number; first_name?: string; last_name?: string; username?: string } };
        };
      };
    }).Telegram?.WebApp;

    if (!tg) return;
    tg.ready?.();
    tg.expand?.();
    try {
      if (tg.isVersionAtLeast?.('7.7') && typeof tg.disableVerticalSwipes === 'function') {
        tg.disableVerticalSwipes();
      }
    } catch {
      // ignore on older Telegram clients
    }
    try {
      // Auto-enter Fullscreen only on Telegram 8.0+ clients (avoids 6.0 console warning)
      if (!tg.isFullscreen && tg.isVersionAtLeast?.('8.0') && typeof tg.requestFullscreen === 'function') {
        tg.requestFullscreen();
      }
    } catch {
      // ignore if unsupported
    }

    const syncSafeArea = () => {
      const safeTop = tg.safeAreaInset?.top || 0;
      const contentTop = tg.contentSafeAreaInset?.top || 0;
      const safeBottom = tg.safeAreaInset?.bottom || 0;
      const contentBottom = tg.contentSafeAreaInset?.bottom || 0;
      const isFs = Boolean(tg.isFullscreen);
      const platform = (tg.platform || '').toLowerCase();
      const isMobileTg =
        platform === 'android' ||
        platform === 'ios' ||
        platform === 'android_x' ||
        window.innerWidth <= 768;

      setIsFullscreen(isFs);

      // Telegram Mobile Fullscreen has BOTH Phone Status Bar (~44-50px) AND floating [× Close] / [∨ ⋮] (~48-52px) = ~98px!
      const rawTop = safeTop + contentTop;
      const resolvedTop = isFs
        ? isMobileTg
          ? Math.max(rawTop + 4, safeTop + 54, 100)
          : Math.max(rawTop, 46)
        : rawTop;

      const rawBottom = safeBottom + contentBottom;
      const resolvedBottom = isFs && isMobileTg ? Math.max(rawBottom, 22) : rawBottom;

      document.documentElement.style.setProperty('--tg-safe-top', `${resolvedTop}px`);
      document.documentElement.style.setProperty('--tg-safe-bottom', `${resolvedBottom}px`);
    };
    syncSafeArea();
    const t1 = window.setTimeout(syncSafeArea, 150);
    const t2 = window.setTimeout(syncSafeArea, 500);
    const t3 = window.setTimeout(syncSafeArea, 1100);
    tg.onEvent?.('fullscreenChanged', syncSafeArea);
    tg.onEvent?.('safeAreaChanged', syncSafeArea);
    tg.onEvent?.('contentSafeAreaChanged', syncSafeArea);
    tg.onEvent?.('viewportChanged', syncSafeArea);

    tg.setHeaderColor?.('#0d121d');
    tg.setBackgroundColor?.('#0a0f18');

    const u = tg.initDataUnsafe?.user;
    if (typeof u?.id === 'number' && u.id > 0) {
      setTgUserId(prev => prev || u.id!);
    }
    if (u?.username) {
      setTgUsername(prev => prev || u.username!.trim().replace(/^@/, ''));
    }
    if (u?.first_name) {
      const fullName = [u.first_name, u.last_name].filter(Boolean).join(' ').trim();
      if (fullName) {
        setSave(prev =>
          prev.settings.playerName === 'Anvarbek'
            ? { ...prev, settings: { ...prev.settings, playerName: fullName } }
            : prev
        );
      }
    }

    if (tg.initData) {
      fetch('/api/auth/telegram', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ initData: tg.initData }),
      })
        .then(r => (r.ok ? r.json() : null))
        .then(data => {
          if (data?.token) {
            sessionStorage.setItem('citron_jwt', data.token);
            setTelegramSynced(true);
          }
        })
        .catch(() => {});
    }

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      tg.offEvent?.('fullscreenChanged', syncSafeArea);
      tg.offEvent?.('safeAreaChanged', syncSafeArea);
      tg.offEvent?.('contentSafeAreaChanged', syncSafeArea);
      tg.offEvent?.('viewportChanged', syncSafeArea);
    };
  }, []);

  const toggleFullscreenMode = () => {
    playClick(save.settings.sound);
    const tg = (window as unknown as {
      Telegram?: {
        WebApp?: {
          isFullscreen?: boolean;
          requestFullscreen?: () => void;
          exitFullscreen?: () => void;
          expand?: () => void;
        };
      };
    }).Telegram?.WebApp;
    if (tg && typeof tg.requestFullscreen === 'function') {
      try {
        if (tg.isFullscreen && typeof tg.exitFullscreen === 'function') {
          tg.exitFullscreen();
        } else {
          tg.requestFullscreen();
        }
        return;
      } catch {
        // fallback below
      }
    }
    if (document.fullscreenElement) {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    } else {
      document.documentElement.requestFullscreen?.().then(() => setIsFullscreen(true)).catch(() => {});
    }
  };

  const applyShopApiPayload = (
    data: {
      ok?: boolean;
      config?: ShopConfig;
      admins?: string[];
      adminIds?: number[];
      adminEntries?: AdminEntry[];
    } | null
  ) => {
    if (!data?.ok) return;
    if (data.config) {
      const normalized: ShopConfig = {
        itemOverrides: data.config.itemOverrides || {},
        customItems: Array.isArray(data.config.customItems) ? data.config.customItems : [],
        heroPriceOverrides: data.config.heroPriceOverrides || {},
        updatedAt: data.config.updatedAt,
        updatedBy: data.config.updatedBy,
      };
      setShopConfig(normalized);
      try {
        localStorage.setItem(SHOP_CFG_STORAGE_KEY, JSON.stringify(normalized));
      } catch {
        // ignore
      }
    }
    if (Array.isArray(data.admins) && data.admins.length > 0) {
      setServerAdmins(Array.from(new Set([...ADMIN_TG_USERNAMES, ...data.admins.map(a => a.toLowerCase())])));
    }
    if (Array.isArray(data.adminIds) && data.adminIds.length > 0) {
      setServerAdminIds(Array.from(new Set([...ADMIN_TG_IDS, ...data.adminIds.filter(n => Number.isSafeInteger(n) && n > 0)])));
    }
    if (Array.isArray(data.adminEntries) && data.adminEntries.length > 0) {
      setAdminEntries(data.adminEntries);
    }
  };

  // Load live global Shop Config & Admin IDs whitelist from /api/shop
  useEffect(() => {
    fetch('/api/shop')
      .then(r => (r.ok ? r.json() : null))
      .then(data => applyShopApiPayload(data))
      .catch(() => {});
  }, []);

  const buildAdminAuthBody = () => {
    const tgInit =
      (window as unknown as { Telegram?: { WebApp?: { initData?: string } } }).Telegram?.WebApp?.initData || '';
    return {
      initData: tgInit,
      adminTgId: numericTgId || (adminUnlocked ? SUPER_ADMIN_TG_ID : 0),
      adminUsername: cleanTgUser || (adminUnlocked ? 'anvar_sn' : ''),
      adminPass: adminUnlocked ? 'anvar_sn_2026' : '',
    };
  };

  const persistShopConfig = async (nextCfg: ShopConfig, action: 'save' | 'reset' = 'save') => {
    setShopConfig(nextCfg);
    setShopSyncStatus('saving');
    try {
      localStorage.setItem(SHOP_CFG_STORAGE_KEY, JSON.stringify(nextCfg));
    } catch {
      // ignore
    }
    try {
      const res = await fetch('/api/shop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          config: nextCfg,
          ...buildAdminAuthBody(),
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        config?: ShopConfig;
        admins?: string[];
        adminIds?: number[];
        adminEntries?: AdminEntry[];
        error?: string;
      } | null;
      if (res.ok && data?.ok) {
        applyShopApiPayload(data);
        setShopSyncStatus('saved');
      } else {
        setShopSyncStatus('error');
        flashToast(data?.error || t('Serverga saqlashda xatolik', 'Ошибка сохранения на сервере'));
      }
    } catch {
      setShopSyncStatus('error');
    }
  };

  const handleAddAdminById = async () => {
    const cleanId = Number(newAdminTgId.replace(/\D/g, ''));
    if (!Number.isSafeInteger(cleanId) || cleanId < 10000) {
      playError(save.settings.sound);
      setAdminManagerMsg({
        ok: false,
        text: t('To‘g‘ri Telegram ID raqamini kiriting (kamida 5 xonali)!', 'Введите корректный Telegram ID (от 5 цифр)!'),
      });
      return;
    }
    setShopSyncStatus('saving');
    try {
      const res = await fetch('/api/shop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'add_admin',
          tgId: cleanId,
          username: newAdminUsername.trim().replace(/^@/, ''),
          label: newAdminLabel.trim(),
          ...buildAdminAuthBody(),
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        config?: ShopConfig;
        admins?: string[];
        adminIds?: number[];
        adminEntries?: AdminEntry[];
        error?: string;
      } | null;
      if (res.ok && data?.ok) {
        applyShopApiPayload(data);
        setShopSyncStatus('saved');
        setNewAdminTgId('');
        setNewAdminUsername('');
        setNewAdminLabel('');
        playVictory(save.settings.sound);
        setAdminManagerMsg({
          ok: true,
          text: t(
            `✅ ID ${cleanId} admin sifatida tayinlandi! Endi unga ∞ Bit va Do‘kon boshqaruvi ochiq.`,
            `✅ ID ${cleanId} назначен админом! Теперь у него есть ∞ Бит и управление Лавкой.`
          ),
        });
        flashToast(t(`👑 Yangi admin qo‘shildi: ID ${cleanId}`, `👑 Назначен админ: ID ${cleanId}`));
      } else {
        setShopSyncStatus('error');
        playError(save.settings.sound);
        setAdminManagerMsg({ ok: false, text: data?.error || t('Xatolik yuz berdi', 'Произошла ошибка') });
      }
    } catch {
      setShopSyncStatus('error');
      setAdminManagerMsg({ ok: false, text: t('Server bilan aloqa uzildi', 'Нет связи с сервером') });
    }
  };

  const handleRemoveAdminById = async (targetId: number) => {
    if (targetId === SUPER_ADMIN_TG_ID) {
      playError(save.settings.sound);
      setAdminManagerMsg({
        ok: false,
        text: t('Bosh admin (6150570776 • @anvar_sn) ni o‘chirib bo‘lmaydi!', 'Главного админа (6150570776) удалить нельзя!'),
      });
      return;
    }
    setShopSyncStatus('saving');
    try {
      const res = await fetch('/api/shop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'remove_admin',
          tgId: targetId,
          ...buildAdminAuthBody(),
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        config?: ShopConfig;
        admins?: string[];
        adminIds?: number[];
        adminEntries?: AdminEntry[];
        error?: string;
      } | null;
      if (res.ok && data?.ok) {
        applyShopApiPayload(data);
        setShopSyncStatus('saved');
        playClick(save.settings.sound);
        setAdminManagerMsg({
          ok: true,
          text: t(`🗑 ID ${targetId} adminlikdan olib tashlandi.`, `🗑 ID ${targetId} снят с прав админа.`),
        });
      } else {
        setShopSyncStatus('error');
        setAdminManagerMsg({ ok: false, text: data?.error || t('O‘chirib bo‘lmadi', 'Не удалось удалить') });
      }
    } catch {
      setShopSyncStatus('error');
    }
  };

  const effectiveShopItems = useMemo<ShopItem[]>(() => {
    const base = SHOP_ITEMS.map(item => {
      const ov = shopConfig.itemOverrides[item.id];
      if (!ov) return item;
      return {
        ...item,
        ...ov,
        name: ov.name ? { ...item.name, ...ov.name } : item.name,
        desc: ov.desc ? { ...item.desc, ...ov.desc } : item.desc,
        tag: ov.tag ? { ...item.tag, ...ov.tag } : item.tag,
        price: typeof ov.price === 'number' ? Math.max(0, Math.round(ov.price)) : item.price,
        stock: typeof ov.stock === 'number' ? Math.max(0, Math.round(ov.stock)) : item.stock,
      };
    });
    const custom = (shopConfig.customItems || []).map(c => ({
      ...c,
      isCustom: true,
      price: Math.max(0, Math.round(Number(c.price) || 0)),
      stock: Math.max(0, Math.round(Number(c.stock) || 0)),
    }));
    return [...base, ...custom];
  }, [shopConfig]);

  const effectiveHeroes = useMemo(
    () =>
      HEROES.map(h => {
        const overridePrice = shopConfig.heroPriceOverrides[h.id];
        return typeof overridePrice === 'number' && Number.isFinite(overridePrice)
          ? { ...h, priceBits: Math.max(0, Math.round(overridePrice)) }
          : h;
      }),
    [shopConfig.heroPriceOverrides]
  );

  const adminAdjustItemPrice = (item: ShopItem, delta: number) => {
    const nextPrice = Math.max(0, item.price + delta);
    playClick(save.settings.sound);
    if (item.isCustom) {
      const nextCustom = shopConfig.customItems.map(c => (c.id === item.id ? { ...c, price: nextPrice } : c));
      void persistShopConfig({ ...shopConfig, customItems: nextCustom });
    } else {
      const prevOv = shopConfig.itemOverrides[item.id] || { id: item.id };
      const nextOv = { ...shopConfig.itemOverrides, [item.id]: { ...prevOv, id: item.id, price: nextPrice } };
      void persistShopConfig({ ...shopConfig, itemOverrides: nextOv });
    }
    flashToast(`💰 ${item.name[lang]}: ${nextPrice} ${t('Bit', 'Бит')}`);
  };

  const adminToggleHideItem = (item: ShopItem) => {
    const nextHidden = !item.hidden;
    playClick(save.settings.sound);
    if (item.isCustom) {
      const nextCustom = shopConfig.customItems.map(c => (c.id === item.id ? { ...c, hidden: nextHidden } : c));
      void persistShopConfig({ ...shopConfig, customItems: nextCustom });
    } else {
      const prevOv = shopConfig.itemOverrides[item.id] || { id: item.id };
      const nextOv = { ...shopConfig.itemOverrides, [item.id]: { ...prevOv, id: item.id, hidden: nextHidden } };
      void persistShopConfig({ ...shopConfig, itemOverrides: nextOv });
    }
    flashToast(
      nextHidden
        ? t(`🙈 «${item.name.UZ}» talabalardan yashirildi`, `🙈 «${item.name.RU}» скрыт от студентов`)
        : t(`👁 «${item.name.UZ}» do‘konda ko‘rsatildi`, `👁 «${item.name.RU}» снова виден в лавке`)
    );
  };

  const adminAdjustHeroPrice = (heroId: string, curPrice: number, delta: number) => {
    const nextPrice = Math.max(0, curPrice + delta);
    playClick(save.settings.sound);
    void persistShopConfig({
      ...shopConfig,
      heroPriceOverrides: { ...shopConfig.heroPriceOverrides, [heroId]: nextPrice },
    });
    flashToast(`⚔️ ${t('Qahramon narxi:', 'Цена героя:')} ${nextPrice} ${t('Bit', 'Бит')}`);
  };

  const openCreateShopItem = () => {
    playClick(save.settings.sound);
    setShopEditor({
      mode: 'create',
      draft: {
        id: `custom-${Date.now().toString(36)}`,
        category: 'merch',
        name: { UZ: '', RU: '' },
        desc: { UZ: '', RU: '' },
        price: 20,
        stock: 25,
        icon: '🎁',
        image: SHOP_PRESET_IMAGES[0].url,
        tag: { UZ: 'Yangi • Urganch Davlat Universiteti', RU: 'Новинка • УрГУ' },
        hidden: false,
        isCustom: true,
      },
    });
  };

  const saveShopEditorDraft = () => {
    if (!shopEditor) return;
    const d = shopEditor.draft;
    const nameUz = d.name.UZ.trim() || d.name.RU.trim();
    const nameRu = d.name.RU.trim() || nameUz;
    if (!nameUz) {
      playError(save.settings.sound);
      flashToast(t('Mahsulot nomini kiriting!', 'Введите название товара!'));
      return;
    }
    const cleanItem: ShopItem = {
      ...d,
      name: { UZ: nameUz, RU: nameRu },
      desc: {
        UZ: d.desc.UZ.trim() || d.desc.RU.trim() || 'Urganch Davlat Universiteti maxsus mahsuloti',
        RU: d.desc.RU.trim() || d.desc.UZ.trim() || 'Специальный товар УрГУ',
      },
      tag: {
        UZ: d.tag.UZ.trim() || 'Urganch Davlat Universiteti Do‘kon',
        RU: d.tag.RU.trim() || d.tag.UZ.trim() || 'Лавка УрГУ',
      },
      price: Math.max(0, Math.round(Number(d.price) || 0)),
      stock: Math.max(0, Math.round(Number(d.stock) || 0)),
      image: d.image?.trim() || undefined,
    };

    if (shopEditor.mode === 'create') {
      void persistShopConfig({
        ...shopConfig,
        customItems: [...shopConfig.customItems, { ...cleanItem, isCustom: true }],
      });
      flashToast(t(`➕ «${cleanItem.name.UZ}» do‘konga qo‘shildi!`, `➕ «${cleanItem.name.RU}» добавлен в лавку!`));
    } else if (cleanItem.isCustom) {
      void persistShopConfig({
        ...shopConfig,
        customItems: shopConfig.customItems.map(c => (c.id === cleanItem.id ? cleanItem : c)),
      });
      flashToast(t(`💾 «${cleanItem.name.UZ}» yangilandi!`, `💾 «${cleanItem.name.RU}» обновлён!`));
    } else {
      void persistShopConfig({
        ...shopConfig,
        itemOverrides: {
          ...shopConfig.itemOverrides,
          [cleanItem.id]: {
            id: cleanItem.id,
            category: cleanItem.category,
            name: cleanItem.name,
            desc: cleanItem.desc,
            price: cleanItem.price,
            stock: cleanItem.stock,
            icon: cleanItem.icon,
            image: cleanItem.image,
            tag: cleanItem.tag,
            hidden: cleanItem.hidden,
          },
        },
      });
      flashToast(t(`💾 «${cleanItem.name.UZ}» saqlandi!`, `💾 «${cleanItem.name.RU}» сохранён!`));
    }
    playVictory(save.settings.sound);
    setShopEditor(null);
  };

  const deleteOrResetEditorItem = () => {
    if (!shopEditor) return;
    const d = shopEditor.draft;
    playClick(save.settings.sound);
    if (d.isCustom) {
      void persistShopConfig({
        ...shopConfig,
        customItems: shopConfig.customItems.filter(c => c.id !== d.id),
      });
      flashToast(t('🗑 Maxsus mahsulot o‘chirildi', '🗑 Товар удалён'));
    } else {
      const nextOv = { ...shopConfig.itemOverrides };
      delete nextOv[d.id];
      void persistShopConfig({ ...shopConfig, itemOverrides: nextOv });
      flashToast(t('↺ Standart narx va ma’lumotga qaytarildi', '↺ Восстановлены стандартные данные'));
    }
    setShopEditor(null);
  };

  // ============================================================================
  // COMPUTED HERO LEVEL (0.0 -> 3.0) & STATS
  // ============================================================================

  const hero = useMemo(() => effectiveHeroes.find(h => h.id === save.heroId) || effectiveHeroes[0], [effectiveHeroes, save.heroId]);
  const completed3dCount = useMemo(
    () => Object.values(save.records).filter(r => r?.completed).length,
    [save.records]
  );
  const xp3d = useMemo(
    () => Object.values(save.records).reduce((s, r) => s + (r?.bestXp || 0), 0),
    [save.records]
  );

  const heroXpTotal =
    xp3d +
    save.defeatedBosses.length * 16 +
    save.bestEndlessStreak * 3 +
    save.typingTiers * 12 +
    save.claimedQuests.length * 10 +
    (save.ownedHeroes.length - 2) * 15;

  const heroLevelNum = Math.min(3.0, Number((heroXpTotal / 60).toFixed(1)));
  const heroTier: 1 | 2 | 3 = heroLevelNum >= 3 ? 3 : heroLevelNum >= 2 ? 2 : 1;
  const heroActiveImg = getHeroTierImage(hero, heroTier);
  const heroLevelPct = Math.min(100, Math.round((heroXpTotal / 180) * 100));
  const totalAtk = hero.baseAtk + save.bonusAtk + (heroTier - 1) * 5;
  const totalMana = hero.baseMana + save.bonusMana + completed3dCount * 2;
  const totalHp = 100 + Math.floor(heroLevelNum) * 20 + completed3dCount * 5;
  const totalDef = 10 + save.defeatedBosses.length * 4 + completed3dCount * 2;
  const totalCha = 8 + save.claimedQuests.length * 3 + save.typingTiers * 4 + (save.inviteClaimed ? 5 : 0);
  const hasAura = heroTier >= 2 || save.purchases.some(p => p.itemId === 'aura');
  const hasGoldBadge = save.purchases.some(p => p.itemId === 'hall-fame');

  const isQuestReady = (key?: string): boolean => {
    if (!key) return false;
    if (key === 'any_3d') return completed3dCount >= 1;
    if (key === 'server_3d') return Boolean(save.records[4]?.completed);
    if (key === 'laser_3d') return Boolean(save.records[6]?.completed);
    if (key === 'fighter_win') return save.defeatedBosses.length >= 1;
    if (key === 'fighter_3') return save.defeatedBosses.length >= 3;
    if (key === 'typing_1') return save.typingTiers >= 1;
    if (key === 'hero_buy') return save.ownedHeroes.length > 2;
    if (key === 'lvl2') return heroLevelNum >= 2;
    return false;
  };

  useEffect(() => {
    // Credit +5 Bit referral welcome bonus if opened via ?ref=... or ?startapp=ref_...
    const params = new URLSearchParams(window.location.search);
    const refParam = params.get('ref') || params.get('tgWebAppStartParam') || '';
    if (refParam && !save.referralCredited) {
      const refClean = refParam.replace(/^ref_/i, '').slice(0, 20);
      setSave(prev => ({
        ...prev,
        referralCredited: true,
        bits: prev.bits + 5,
      }));
      flashToast(
        lang === 'UZ'
          ? `🤝 ${refClean || 'Do‘stingiz'} taklifi bilan +5 Bit berildi!`
          : `🤝 Бонус +5 Бит по приглашению ${refClean || 'друга'}!`
      );
    }
  }, [lang, save.referralCredited]);

  const refreshLiveLeaderboard = () => {
    fetch('/api/leaderboard')
      .then(r => (r.ok ? r.json() : null))
      .then(
        (
          data: {
            ok?: boolean;
            dbConnected?: boolean;
            leaderboard?: Array<{
              id?: string;
              tgId?: number | null;
              name?: string;
              display_name?: string;
              group?: string;
              heroId?: string;
              xp?: number;
              total_xp?: number;
              bits?: number;
              lvl?: number;
            }>;
            feed?: FeedEvent[];
          } | null
        ) => {
          if (!data) return;
          if (typeof data.dbConnected === 'boolean') setDbConnected(data.dbConnected);
          if (Array.isArray(data.leaderboard)) {
            setCloudBoard(
              data.leaderboard.map((row, idx) => {
                const xpVal = Number(row.xp ?? row.total_xp ?? 0);
                const nameVal = row.name || row.display_name || 'Urganch Davlat Universiteti Talaba';
                const grpVal = row.group || 'Urganch Davlat Universiteti • Telegram';
                return {
                  id: row.id || `cloud-${idx}-${nameVal}`,
                  name: nameVal,
                  group: { UZ: grpVal, RU: grpVal },
                  heroId: row.heroId || HEROES[0].id,
                  xp: xpVal,
                  bits: Number(row.bits ?? 0),
                  lvl: Number(row.lvl ?? Math.min(3.0, Number((xpVal / 60).toFixed(1)))),
                };
              })
            );
          }
          if (Array.isArray(data.feed)) {
            setCloudFeed(data.feed);
          }
        }
      )
      .catch(() => {});
  };

  // Load real live leaderboard + real campus feed on boot & whenever modal opens
  useEffect(() => {
    refreshLiveLeaderboard();
  }, [leaderboardOpen]);

  // Hydrate full cloud save by Telegram ID so Phone & PC ALWAYS stay in sync!
  const cloudHydratedRef = useRef<number>(0);
  useEffect(() => {
    if (!numericTgId || cloudHydratedRef.current === numericTgId) return;
    cloudHydratedRef.current = numericTgId;
    fetch(`/api/player?tgId=${numericTgId}`)
      .then(r => (r.ok ? r.json() : null))
      .then((res: { found?: boolean; dbConnected?: boolean; saveData?: Partial<SuperSave> | null } | null) => {
        if (typeof res?.dbConnected === 'boolean') setDbConnected(res.dbConnected);
        if (!res?.found || !res.saveData || typeof res.saveData !== 'object') return;
        const cloud = res.saveData;
        setSave(prev => {
          const mergedOwned = Array.from(
            new Set([
              ...(Array.isArray(prev.ownedHeroes) ? prev.ownedHeroes : []),
              ...(Array.isArray(cloud.ownedHeroes) ? cloud.ownedHeroes : []),
              'casual',
              'casual_girl',
              'witch',
            ])
          );
          const mergedBosses = Array.from(
            new Set([
              ...(Array.isArray(prev.defeatedBosses) ? prev.defeatedBosses : []),
              ...(Array.isArray(cloud.defeatedBosses) ? cloud.defeatedBosses : []),
            ])
          );
          const mergedQuests = Array.from(
            new Set([
              ...(Array.isArray(prev.claimedQuests) ? prev.claimedQuests : []),
              ...(Array.isArray(cloud.claimedQuests) ? cloud.claimedQuests : []),
            ])
          );
          const mergedRecords = { ...(cloud.records || {}), ...(prev.records || {}) };
          const cloudRecCount = Object.values(cloud.records || {}).filter(r => r?.completed).length;
          const prevRecCount = Object.values(prev.records || {}).filter(r => r?.completed).length;
          const preferCloud = !prev.onboarded || cloudRecCount > prevRecCount || (cloud.bits || 0) > prev.bits;
          return {
            ...prev,
            ...(preferCloud ? cloud : {}),
            onboarded: Boolean(prev.onboarded || cloud.onboarded),
            introSeen: Boolean(prev.introSeen || cloud.introSeen),
            ownedHeroes: mergedOwned,
            defeatedBosses: mergedBosses,
            claimedQuests: mergedQuests,
            records: mergedRecords,
            bits: Math.max(prev.bits, Number(cloud.bits || 0)),
            bonusAtk: Math.max(prev.bonusAtk, Number(cloud.bonusAtk || 0)),
            bonusMana: Math.max(prev.bonusMana, Number(cloud.bonusMana || 0)),
            bestWpm: Math.max(prev.bestWpm, Number(cloud.bestWpm || 0)),
            typingTiers: Math.max(prev.typingTiers, Number(cloud.typingTiers || 0)),
            studentGroup: (preferCloud && cloud.studentGroup) ? cloud.studentGroup : prev.studentGroup,
            settings: {
              ...prev.settings,
              ...(preferCloud && cloud.settings ? cloud.settings : {}),
            },
          };
        });
      })
      .catch(() => {});
  }, [numericTgId]);

  // Sync real player profile & full cloud save to /api/player whenever onboarded stats change
  useEffect(() => {
    if (!save.onboarded) return;
    const timer = window.setTimeout(() => {
      fetch('/api/player', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tgId: numericTgId || null,
          sessionId: save.sessionId,
          username: cleanTgUser || null,
          displayName: save.settings.playerName,
          studentGroup: save.studentGroup,
          heroId: save.heroId,
          xp: heroXpTotal,
          bits: save.bits,
          lvl: heroLevelNum,
          completedRooms: completed3dCount,
          defeatedBosses: save.defeatedBosses.length,
          bestWpm: save.bestWpm,
          saveData: save,
        }),
      })
        .then(r => (r.ok ? r.json() : null))
        .then((res: { dbConnected?: boolean } | null) => {
          if (typeof res?.dbConnected === 'boolean') setDbConnected(res.dbConnected);
        })
        .catch(() => {});
    }, 900);
    return () => window.clearTimeout(timer);
  }, [
    save.onboarded,
    numericTgId,
    save.sessionId,
    cleanTgUser,
    save.settings.playerName,
    save.studentGroup,
    save.heroId,
    heroXpTotal,
    save.bits,
    heroLevelNum,
    completed3dCount,
    save.defeatedBosses.length,
    save.bestWpm,
  ]);

  const rankedLeaderboard = useMemo(() => {
    const myKey = numericTgId > 0 ? `tg:${numericTgId}` : `web:${save.sessionId}`;
    const me: LeaderboardEntry = {
      id: myKey,
      name: save.settings.playerName,
      group: { UZ: save.studentGroup, RU: save.studentGroup },
      heroId: save.heroId,
      xp: heroXpTotal,
      bits: save.bits,
      lvl: heroLevelNum,
      isMe: true,
    };
    const others = cloudBoard.filter(
      e => e.id !== myKey && e.name.toLowerCase() !== save.settings.playerName.toLowerCase()
    );
    return [me, ...others].sort((a, b) => b.xp - a.xp || b.bits - a.bits).slice(0, 20);
  }, [numericTgId, save.sessionId, save.settings.playerName, save.studentGroup, save.heroId, save.bits, heroXpTotal, heroLevelNum, cloudBoard]);

  const myRank = Math.max(1, rankedLeaderboard.findIndex(e => e.isMe) + 1);

  const shareInviteLink = () => {
    const inviteUrl = numericTgId
      ? `https://t.me/ursu_game_bot?start=ref_${numericTgId}`
      : `https://t.me/ursu_game_bot`;
    const shareText =
      lang === 'UZ'
        ? `🏛 Urganch Davlat Universiteti · Sun’iy Intellekt Laboratoriyasi! 3D Robot Lab, 1v1 Do‘st bilan kod dueli va Qizil LVL 3 qahramonlar — mening havolam orqali /start bosib o‘yinga qo‘shil!`
        : `🏛 УрГУ · Лаборатория ИИ! 3D Робот-лаб, 1v1 код-дуэль и Красный LVL 3 — нажми /start по моей ссылке и присоединяйся к игре!`;

    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(inviteUrl).catch(() => {});
    }
    const tgApp = (window as unknown as { Telegram?: { WebApp?: { openTelegramLink?: (u: string) => void } } }).Telegram?.WebApp;
    if (tgApp?.openTelegramLink) {
      tgApp.openTelegramLink(`https://t.me/share/url?url=${encodeURIComponent(inviteUrl)}&text=${encodeURIComponent(shareText)}`);
    }

    playPickup(save.settings.sound);
    flashToast(
      t(
        '🔗 Havola nusxalandi! Har bir yangi do‘stingiz /start bossa — +10 Bit avtomatik qo‘shiladi!',
        '🔗 Ссылка скопирована! За каждого нового друга по /start — +10 Бит автоматически!'
      )
    );
  };

  useEffect(() => {
    const id = window.setInterval(() => setQrTick(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const qrSlot = Math.floor(qrTick / 30000);
  const qrSecLeft = 30 - Math.floor((qrTick / 1000) % 30);
  const qrSixDigit = useMemo(() => {
    let h = 2166136261 ^ qrSlot;
    const seed = `${save.sessionId}:${save.settings.playerName}:${qrSlot}`;
    for (let i = 0; i < seed.length; i++) {
      h ^= seed.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const num = String(Math.abs(h) % 1000000).padStart(6, '0');
    return `${num.slice(0, 3)} ${num.slice(3)}`;
  }, [save.sessionId, save.settings.playerName, qrSlot]);

  const FORTUNES: Array<{ UZ: string; RU: string }> = [
    {
      UZ: 'Bugun kutganingdan ko‘p bit yig‘asan. Kechqurun balansingni tekshir.',
      RU: 'Сегодня соберёшь больше Бит, чем ожидал. Вечером проверь баланс!',
    },
    {
      UZ: 'Bugun bitta ham syntax error chiqmaydi — koding birinchi urinishda 100% ishlaydi!',
      RU: 'Ни одного syntax error сегодня — твой код запустится с первой попытки!',
    },
    {
      UZ: 'Mushukcha senga omad tilayapti: 3D Labda repeat() ishlat va +3XP bonus ol!',
      RU: 'Котик желает удачи: используй repeat() в 3D Lab и забери +3XP!',
    },
    {
      UZ: 'IT Fighters’da bugun do‘sting bilan 1v1 duel o‘ynasang — kombo seriyang rekord qiladi!',
      RU: 'Сыграй сегодня 1v1 дуэль в IT Fighters — твоя серия комбо побьёт рекорд!',
    },
    {
      UZ: 'Qizil LVL 3 qiyofa allaqachon yaqin — yana bir nechta topshiriq qoldi!',
      RU: 'Красный облик LVL 3 уже близко — осталось совсем немного заданий!',
    },
    {
      UZ: 'Sirli kodlar omad keltiradi: ~/secret.sh ga URDU1935 yoki RELEASE99 yozib ko‘r!',
      RU: 'Секретные коды приносят удачу: попробуй URDU1935 или RELEASE99 в ~/secret.sh!',
    },
  ];

  const downloadHeroBadge = async () => {
    const W = 1200;
    const H = 700;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const rr = (x: number, y: number, w: number, h: number, r: number) => {
      const rad = Math.min(r, w / 2, h / 2);
      ctx.beginPath();
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad);
      ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad);
      ctx.closePath();
    };

    const loadImg = (src: string): Promise<HTMLImageElement | null> =>
      new Promise(resolve => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });

    const [logoImg, heroImg] = await Promise.all([
      loadImg('/assets/urdu-logo-light.png'),
      loadImg(heroActiveImg),
    ]);

    const isRed = heroTier === 3;
    const accent = isRed ? '#f43f5e' : '#38e89e';
    const accentSoft = isRed ? 'rgba(244, 63, 94, 0.24)' : 'rgba(56, 232, 158, 0.22)';

    // 1. Deep dark studio backdrop
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#070c16');
    bg.addColorStop(0.55, '#0c1424');
    bg.addColorStop(1, isRed ? '#1f0c1a' : '#130f29');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle terminal dot-grid
    ctx.fillStyle = 'rgba(148, 174, 204, 0.12)';
    for (let gx = 40; gx < W - 30; gx += 32) {
      for (let gy = 40; gy < H - 30; gy += 32) {
        ctx.fillRect(gx, gy, 2, 2);
      }
    }

    // Ambient glow behind hero showcase & corner
    const glow1 = ctx.createRadialGradient(945, 370, 20, 945, 370, 320);
    glow1.addColorStop(0, isRed ? 'rgba(244, 63, 94, 0.34)' : 'rgba(56, 232, 158, 0.28)');
    glow1.addColorStop(0.55, 'rgba(139, 92, 246, 0.14)');
    glow1.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = glow1;
    ctx.fillRect(0, 0, W, H);

    // 2. Main rounded terminal card shell
    rr(24, 24, W - 48, H - 48, 28);
    ctx.fillStyle = 'rgba(13, 21, 35, 0.94)';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = accent;
    ctx.stroke();

    // Top terminal bar surface
    ctx.save();
    rr(25, 25, W - 50, 76, 26);
    ctx.clip();
    ctx.fillStyle = '#141e30';
    ctx.fillRect(25, 25, W - 50, 76);
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(26, 101);
    ctx.lineTo(W - 26, 101);
    ctx.strokeStyle = 'rgba(148, 174, 204, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // macOS dots
    const dotColors = ['#ff5f56', '#ffbd2e', '#27c93f'];
    dotColors.forEach((col, i) => {
      ctx.beginPath();
      ctx.arc(62 + i * 24, 63, 7, 0, Math.PI * 2);
      ctx.fillStyle = col;
      ctx.fill();
    });

    // Official Urganch Davlat Universiteti 1935 Logo + Sun’iy Intellekt Laboratoriyasi branding in top bar
    let brandX = 140;
    if (logoImg) {
      const lh = 44;
      const lw = Math.round((logoImg.naturalWidth / Math.max(1, logoImg.naturalHeight)) * lh);
      ctx.drawImage(logoImg, brandX, 41, lw, lh);
      brandX += lw + 16;
    }
    ctx.fillStyle = '#475569';
    ctx.font = '700 20px monospace';
    ctx.fillText('×', brandX, 70);
    ctx.fillStyle = '#f8fafc';
    ctx.font = '800 19px monospace';
    ctx.fillText('AI LAB', brandX + 24, 70);

    // Top-right path tag
    ctx.textAlign = 'right';
    ctx.fillStyle = accent;
    ctx.font = '700 16px monospace';
    ctx.fillText('release 3.0  •  ~/hero.badge', W - 54, 69);
    ctx.textAlign = 'left';

    // 3. LEFT COLUMN: Student Info, Name, Pills, 5 Stat Cards, Bottom Metrics
    const LX = 60;
    const LW = 652;

    // Kicker
    ctx.fillStyle = accent;
    ctx.font = '800 15px monospace';
    ctx.fillText(
      lang === 'UZ' ? 'TALABA DASTURCHI PASPORTI  //  Urganch Davlat Universiteti 1935' : 'ПАСПОРТ СТУДЕНТА-РАЗРАБОТЧИКА  //  УрГУ 1935',
      LX,
      146
    );

    // Auto-sized Italic Bold Player Name (no asterisk, never overflows!)
    const rawName = save.settings.playerName || 'Anvarbek';
    let nameFontSize = 58;
    ctx.font = `italic 900 ${nameFontSize}px "Segoe UI", system-ui, sans-serif`;
    while (ctx.measureText(rawName).width > LW - 10 && nameFontSize > 32) {
      nameFontSize -= 2;
      ctx.font = `italic 900 ${nameFontSize}px "Segoe UI", system-ui, sans-serif`;
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillText(rawName, LX, 212);

    // Pills row: Hero Class + LVL + Code Lang
    const drawPill = (
      x: number,
      y: number,
      text: string,
      bgCol: string,
      borderCol: string,
      txtCol: string
    ): number => {
      ctx.font = '800 16px monospace';
      const tw = ctx.measureText(text).width;
      const pw = Math.ceil(tw + 30);
      const ph = 36;
      rr(x, y, pw, ph, 10);
      ctx.fillStyle = bgCol;
      ctx.fill();
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = txtCol;
      ctx.fillText(text, x + 15, y + 24);
      return pw;
    };

    let px = LX;
    px += drawPill(px, 236, hero.name[lang], 'rgba(139, 92, 246, 0.24)', '#8b5cf6', '#e9d5ff') + 12;
    px +=
      drawPill(
        px,
        236,
        `LVL ${heroLevelNum.toFixed(1)} / 3.0`,
        accentSoft,
        accent,
        isRed ? '#fda4af' : '#6ee7b7'
      ) + 12;
    drawPill(
      px,
      236,
      save.codeLang.toUpperCase(),
      'rgba(56, 189, 248, 0.16)',
      'rgba(56, 189, 248, 0.55)',
      '#7dd3fc'
    );

    // Group line (clipped safely if long)
    ctx.fillStyle = '#9fb2c7';
    ctx.font = '600 20px monospace';
    let grpText = displayGroup;
    while (ctx.measureText(grpText).width > LW && grpText.length > 8) {
      grpText = `${grpText.slice(0, -2)}…`;
    }
    ctx.fillText(grpText, LX, 314);

    // Section title: # Xususiyatlar
    ctx.fillStyle = accent;
    ctx.font = '800 15px monospace';
    ctx.fillText(lang === 'UZ' ? '# Xususiyatlar' : '# Характеристики', LX, 354);

    // 5 crisp RPG stat boxes (5 * 120 + 4 * 13 = 652px exact!)
    const stats = [
      { label: 'HP', val: String(totalHp), col: '#f43f5e' },
      { label: 'ATK', val: String(totalAtk), col: '#facc15' },
      { label: 'DEF', val: String(totalDef), col: '#38bdf8' },
      { label: 'MANA', val: String(totalMana), col: '#c084fc' },
      { label: 'CHA', val: String(totalCha), col: '#f472b6' },
    ];
    const boxW = 120;
    const boxH = 96;
    const boxGap = 13;
    stats.forEach((st, idx) => {
      const bx = LX + idx * (boxW + boxGap);
      const by = 370;
      rr(bx, by, boxW, boxH, 14);
      ctx.fillStyle = '#131d2f';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 174, 204, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Top colored accent bar inside stat card
      rr(bx + 26, by + 10, boxW - 52, 3, 2);
      ctx.fillStyle = st.col;
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.fillStyle = st.col;
      ctx.font = '800 14px monospace';
      ctx.fillText(st.label, bx + boxW / 2, by + 38);

      ctx.fillStyle = '#f8fafc';
      ctx.font = '900 32px monospace';
      ctx.fillText(st.val, bx + boxW / 2, by + 78);
    });
    ctx.textAlign = 'left';

    // Bottom 3 Metric Cards: BITS | RANK | PASS ID (3 * 206 + 2 * 17 = 652px exact!)
    const metrics = [
      {
        label: lang === 'UZ' ? 'BALANS' : 'БАЛАНС',
        val: isAdmin ? '∞ BIT' : `${save.bits} BIT`,
        col: '#facc15',
        border: 'rgba(250, 204, 21, 0.35)',
      },
      {
        label: lang === 'UZ' ? 'TOP REYTING' : 'ТОП РЕЙТИНГ',
        val: `TOP #${myRank}`,
        col: '#c084fc',
        border: 'rgba(192, 132, 252, 0.35)',
      },
      {
        label: 'PASS ID',
        val: qrSixDigit,
        col: '#42f0a0',
        border: 'rgba(66, 240, 160, 0.35)',
      },
    ];
    const mW = 206;
    const mH = 88;
    const mGap = 17;
    metrics.forEach((m, idx) => {
      const mx = LX + idx * (mW + mGap);
      const my = 492;
      rr(mx, my, mW, mH, 14);
      ctx.fillStyle = '#11192a';
      ctx.fill();
      ctx.strokeStyle = m.border;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = '#8ea2b8';
      ctx.font = '700 13px monospace';
      ctx.fillText(m.label, mx + 18, my + 31);

      ctx.fillStyle = m.col;
      ctx.font = '900 26px monospace';
      ctx.fillText(m.val, mx + 18, my + 68);
    });

    // Bottom micro-footer
    ctx.fillStyle = '#64748b';
    ctx.font = '600 13px monospace';
    ctx.fillText(
      'URGANCH DAVLAT UNIVERSITETI (1935)  •  AI LAB OFFICIAL HERO CARD',
      LX,
      628
    );

    // 4. RIGHT COLUMN: Hero Character Showcase Pedestal
    const RX = 752;
    const RY = 128;
    const RW = 392;
    const RH = 512;

    rr(RX, RY, RW, RH, 22);
    const stageGrad = ctx.createLinearGradient(RX, RY, RX, RY + RH);
    stageGrad.addColorStop(0, '#121c30');
    stageGrad.addColorStop(1, isRed ? '#210e1c' : '#0f1d2b');
    ctx.fillStyle = stageGrad;
    ctx.fill();
    ctx.strokeStyle = isRed ? 'rgba(244, 63, 94, 0.45)' : 'rgba(56, 232, 158, 0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Spotlight & cyber-frame showcase inside pedestal
    ctx.save();
    rr(RX, RY, RW, RH, 22);
    ctx.clip();

    // Subtle ambient top-center aura
    const topAura = ctx.createRadialGradient(RX + RW / 2, RY + 210, 20, RX + RW / 2, RY + 210, 210);
    topAura.addColorStop(0, isRed ? 'rgba(244, 63, 94, 0.28)' : 'rgba(56, 232, 158, 0.22)');
    topAura.addColorStop(0.6, 'rgba(124, 58, 237, 0.12)');
    topAura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = topAura;
    ctx.fillRect(RX, RY, RW, RH);

    // Sleek rounded portrait frame so hero image never has raw square edges or overflows
    const FX = RX + 32;
    const FY = RY + 70;
    const FW = RW - 64;
    const FH = 342;

    if (heroImg) {
      ctx.save();
      rr(FX, FY, FW, FH, 20);
      ctx.clip();

      // Deep dark studio backdrop inside portrait frame
      const frameBg = ctx.createLinearGradient(FX, FY, FX, FY + FH);
      frameBg.addColorStop(0, '#0d1526');
      frameBg.addColorStop(1, isRed ? '#220b18' : '#091a1d');
      ctx.fillStyle = frameBg;
      ctx.fillRect(FX, FY, FW, FH);

      // Cover-fit hero image cleanly inside the rounded frame
      const imgAspect = heroImg.naturalWidth / Math.max(1, heroImg.naturalHeight);
      const frameAspect = FW / FH;
      let dw = FW;
      let dh = FH;
      if (imgAspect > frameAspect) {
        dh = FH;
        dw = dh * imgAspect;
      } else {
        dw = FW;
        dh = dw / imgAspect;
      }
      const dx = FX + (FW - dw) / 2;
      const dy = FY + (FH - dh) / 2;
      ctx.drawImage(heroImg, dx, dy, dw, dh);

      // Soft bottom & edge vignette so sprite blends seamlessly into the frame
      const botFade = ctx.createLinearGradient(FX, FY + FH - 85, FX, FY + FH);
      botFade.addColorStop(0, 'rgba(10, 16, 30, 0)');
      botFade.addColorStop(1, 'rgba(10, 16, 30, 0.72)');
      ctx.fillStyle = botFade;
      ctx.fillRect(FX, FY + FH - 85, FW, 85);

      ctx.restore();

      // Glowing neon gradient border around the portrait frame
      rr(FX, FY, FW, FH, 20);
      const borderGrad = ctx.createLinearGradient(FX, FY, FX + FW, FY + FH);
      borderGrad.addColorStop(0, isRed ? '#f43f5e' : '#38e89e');
      borderGrad.addColorStop(0.5, '#8b5cf6');
      borderGrad.addColorStop(1, isRed ? '#fb7185' : '#38bdf8');
      ctx.strokeStyle = borderGrad;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Crisp cyber HUD corner brackets
      ctx.strokeStyle = isRed ? '#fda4af' : '#6ee7b7';
      ctx.lineWidth = 3;
      const br = 16;
      const pad = 8;
      // top-left
      ctx.beginPath();
      ctx.moveTo(FX - pad, FY + br);
      ctx.lineTo(FX - pad, FY - pad);
      ctx.lineTo(FX + br, FY - pad);
      // top-right
      ctx.moveTo(FX + FW - br, FY - pad);
      ctx.lineTo(FX + FW + pad, FY - pad);
      ctx.lineTo(FX + FW + pad, FY + br);
      // bottom-left
      ctx.moveTo(FX - pad, FY + FH - br);
      ctx.lineTo(FX - pad, FY + FH + pad);
      ctx.lineTo(FX + br, FY + FH + pad);
      // bottom-right
      ctx.moveTo(FX + FW - br, FY + FH + pad);
      ctx.lineTo(FX + FW + pad, FY + FH + pad);
      ctx.lineTo(FX + FW + pad, FY + FH - br);
      ctx.stroke();
    }
    ctx.restore();

    // Top-left active indicator inside pedestal
    ctx.fillStyle = isRed ? '#fda4af' : '#42f0a0';
    ctx.font = '700 13px monospace';
    ctx.fillText('● HERO CARD', RX + 26, RY + 39);

    // Top-right tier badge inside pedestal
    const tierBadge = isRed ? '🔥 LVL 3' : `LVL ${Math.floor(heroLevelNum)}`;
    drawPill(
      RX + RW - 122,
      RY + 18,
      tierBadge,
      isRed ? 'rgba(244, 63, 94, 0.28)' : 'rgba(13, 25, 40, 0.86)',
      accent,
      isRed ? '#fda4af' : '#42f0a0'
    );

    // Bottom segmented progress bar inside pedestal
    const segCount = 12;
    const filledSegs = Math.max(1, Math.round((heroLevelPct / 100) * segCount));
    const segW = 24;
    const segGap = 5;
    const totalSegW = segCount * segW + (segCount - 1) * segGap;
    const segStartX = RX + (RW - totalSegW) / 2;
    for (let s = 0; s < segCount; s++) {
      rr(segStartX + s * (segW + segGap), RY + RH - 64, segW, 11, 3);
      ctx.fillStyle = s < filledSegs ? accent : 'rgba(148, 174, 204, 0.16)';
      ctx.fill();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '700 14px monospace';
    ctx.fillText(
      `XP: ${heroXpTotal} / 180   •   ${heroLevelPct}% RELEASE 3.0`,
      RX + RW / 2,
      RY + RH - 26
    );
    ctx.textAlign = 'left';

    const dataUrl = c.toDataURL('image/png');
    if (numericTgId > 0) {
      flashToast(t('📤 Kartochka Telegram bot orqali yuborilmoqda...', '📤 Отправляем карточку через Telegram-бота...'));
      const caption =
        lang === 'UZ'
          ? `🪪 <b>${rawName}</b> · ${save.studentGroup}\n⚡ LVL ${heroLevelNum} • 💰 ${save.bits} Bit • 🏆 #${myRank}\n🏛 Urganch Davlat Universiteti · Sun’iy Intellekt Laboratoriyasi`
          : `🪪 <b>${rawName}</b> · ${save.studentGroup}\n⚡ LVL ${heroLevelNum} • 💰 ${save.bits} Бит • 🏆 #${myRank}\n🏛 УрГУ · Лаборатория ИИ`;
      fetch('/api/player', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send_card',
          tgId: numericTgId,
          imageBase64: dataUrl,
          caption,
        }),
      })
        .then(r => r.json())
        .then((res: { ok?: boolean }) => {
          if (res?.ok) {
            playVictory(save.settings.sound);
            flashToast(t('✅ Kartochka Telegram bot chatingizga yuborildi!', '✅ Карточка отправлена в ваш чат с ботом!'));
          } else {
            const a = document.createElement('a');
            a.download = `urdu-hero-${rawName.toLowerCase().replace(/[^a-z0-9._-]+/g, '-')}.png`;
            a.href = dataUrl;
            a.click();
            playVictory(save.settings.sound);
            flashToast(t('🪪 Qahramon kartochkasi yuklab olindi!', '🪪 Карточка героя скачана!'));
          }
        })
        .catch(() => {
          const a = document.createElement('a');
          a.download = `urdu-hero-${rawName.toLowerCase().replace(/[^a-z0-9._-]+/g, '-')}.png`;
          a.href = dataUrl;
          a.click();
        });
      return;
    }

    const a = document.createElement('a');
    a.download = `urdu-hero-${rawName.toLowerCase().replace(/[^a-z0-9._-]+/g, '-')}.png`;
    a.href = dataUrl;
    a.click();
    playVictory(save.settings.sound);
    flashToast(t('🪪 Qahramon kartochkasi yuklab olindi!', '🪪 Карточка героя скачана!'));
  };

  const pushFeed = (uz: string, ru: string, bits: number) => {
    const tStr = nowTimeStr();
    const ev: FeedEvent = { time: tStr, user: save.settings.playerName, text: { UZ: uz, RU: ru }, bits };
    setSave(prev => ({ ...prev, feed: [ev, ...prev.feed].slice(0, 12) }));
    fetch('/api/player', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        tgId: numericTgId || null,
        sessionId: save.sessionId,
        username: cleanTgUser || null,
        displayName: save.settings.playerName,
        studentGroup: save.studentGroup,
        heroId: save.heroId,
        xp: heroXpTotal,
        bits: save.bits,
        lvl: heroLevelNum,
        completedRooms: completed3dCount,
        defeatedBosses: save.defeatedBosses.length,
        bestWpm: save.bestWpm,
        event: { time: tStr, textUz: uz, textRu: ru, bits },
      }),
    }).catch(() => {});
  };

  const todayDailyLog = getFreshDailyLog(save.dailyBitLog);
  const chestClaimedToday = save.lastChestDate === todayDateKey();

  const creditCappedBits = (
    bucket: DailyBitBucket,
    requested: number,
    uz: string,
    ru: string,
    extraPatch?: (prev: SuperSave) => Partial<SuperSave>
  ): number => {
    const curDaily = getFreshDailyLog(save.dailyBitLog);
    const remaining = Math.max(0, DAILY_BIT_CAPS[bucket] - curDaily[bucket]);
    const granted = Math.max(0, Math.min(requested, remaining));

    setSave(prev => {
      const fresh = getFreshDailyLog(prev.dailyBitLog);
      const safeRem = Math.max(0, DAILY_BIT_CAPS[bucket] - fresh[bucket]);
      const actual = Math.max(0, Math.min(requested, safeRem));
      const extra = extraPatch ? extraPatch(prev) : {};
      if (actual <= 0) {
        return { ...prev, ...extra, dailyBitLog: fresh };
      }
      const nextLog: DailyBitLog = { ...fresh, [bucket]: fresh[bucket] + actual };
      const ledgerItem: BitLedgerEntry = { time: nowTimeStr(), delta: actual, reason: { UZ: uz, RU: ru } };
      const feedEv: FeedEvent = { time: nowTimeStr(), user: prev.settings.playerName, text: { UZ: uz, RU: ru }, bits: actual };
      return {
        ...prev,
        ...extra,
        bits: prev.bits + actual,
        dailyBitLog: nextLog,
        bitLedger: [ledgerItem, ...prev.bitLedger].slice(0, 30),
        feed: [feedEv, ...prev.feed].slice(0, 12),
      };
    });

    if (granted === 0 && requested > 0) {
      flashToast(
        t(
          '🛡 Kunlik Bit limiti to‘ldi — mashq va XP yig‘ishda davom eting!',
          '🛡 Дневной лимит Бит достигнут — продолжайте тренировку и сбор XP!'
        )
      );
    }
    return granted;
  };

  const selectOrBuyHero = (targetHeroId: string) => {
    const target = effectiveHeroes.find(h => h.id === targetHeroId);
    if (!target) return;

    if (save.ownedHeroes.includes(target.id)) {
      setSave(prev => ({ ...prev, heroId: target.id }));
      playPickup(save.settings.sound);
      setHeroModalOpen(false);
      flashToast(`✨ ${target.name[lang]} ${t('tanlandi!', 'выбран!')}`);
      return;
    }

    if (!isAdmin && save.bits < target.priceBits) {
      playError(save.settings.sound);
      flashToast(
        t(
          `${target.name.UZ} uchun ${target.priceBits} Bit kerak (sizda: ${save.bits} Bit)`,
          `Для ${target.name.RU} нужно ${target.priceBits} Бит (у вас: ${save.bits})`
        )
      );
      return;
    }

    playVictory(save.settings.sound);
    const chargedBits = isAdmin ? 0 : target.priceBits;
    setSave(prev => ({
      ...prev,
      bits: Math.max(0, prev.bits - chargedBits),
      ownedHeroes: [...prev.ownedHeroes, target.id],
      heroId: target.id,
      bitLedger: [
        {
          time: nowTimeStr(),
          delta: -chargedBits,
          reason: {
            UZ: isAdmin ? `👑 Admin qahramon: ${target.name.UZ}` : `Qahramon xaridi: ${target.name.UZ}`,
            RU: isAdmin ? `👑 Админ герой: ${target.name.RU}` : `Покупка героя: ${target.name.RU}`,
          },
        },
        ...prev.bitLedger,
      ].slice(0, 30),
      feed: [
        {
          time: nowTimeStr(),
          user: prev.settings.playerName,
          text: { UZ: `Yangi qahramon — ${target.name.UZ}ni sotib oldi!`, RU: `Купил нового героя — ${target.name.RU}!` },
          bits: -chargedBits,
        },
        ...prev.feed,
      ].slice(0, 12),
    }));
    setHeroModalOpen(false);
    flashToast(
      isAdmin
        ? `👑 ${target.name[lang]} ${t('Admin ∞ balansi bilan ochildi!', 'открыт с ∞ балансом Админа!')}`
        : `🎉 ${target.name[lang]} ${t('ochildi va faollashtirildi!', 'разблокирован и выбран!')}`
    );
  };

  const claimQuest = (questId: string, bits: number, titleUz: string, titleRu: string) => {
    if (save.claimedQuests.includes(questId)) return;
    playVictory(save.settings.sound);
    setSave(prev => ({
      ...prev,
      bits: prev.bits + bits,
      bonusMana: prev.bonusMana + 2,
      claimedQuests: [...prev.claimedQuests, questId],
      bitLedger: [
        { time: nowTimeStr(), delta: bits, reason: { UZ: `Topshiriq: ${titleUz}`, RU: `Квест: ${titleRu}` } },
        ...prev.bitLedger,
      ].slice(0, 30),
      feed: [{ time: nowTimeStr(), user: prev.settings.playerName, text: { UZ: titleUz, RU: titleRu }, bits }, ...prev.feed].slice(0, 12),
    }));
    flashToast(`+${bits} ${t('Bit', 'Бит')}! ${lang === 'UZ' ? titleUz : titleRu}`);
  };

  const claimChest = () => {
    const today = todayDateKey();
    if (save.lastChestDate === today) return;
    playVictory(save.settings.sound);
    setSave(prev => ({
      ...prev,
      chestClaimed: true,
      lastChestDate: today,
      bits: prev.bits + 3,
      bitLedger: [
        { time: nowTimeStr(), delta: 3, reason: { UZ: 'Kunlik Urganch Davlat Universiteti sandig‘i (1×/kun)', RU: 'Ежедневный сундук УрГУ (1×/день)' } },
        ...prev.bitLedger,
      ].slice(0, 30),
      feed: [
        {
          time: nowTimeStr(),
          user: prev.settings.playerName,
          text: { UZ: 'Kunlik Urganch Davlat Universiteti sandig‘ini ochdi', RU: 'Открыл сундук УрГУ' },
          bits: 3,
        },
        ...prev.feed,
      ].slice(0, 12),
    }));
    flashToast(t('🎁 Kunlik sandiq ochildi: +3 Bit!', '🎁 Ежедневный сундук открыт: +3 Бит!'));
  };

  const redeemPromo = () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    const found = SECRET_PROMO_CODES[code];
    if (!found) {
      playError(save.settings.sound);
      setPromoMsg({ ok: false, text: t('Kod topilmadi. Kampus stikeridagi kodni kiriting.', 'Код не найден. Введите код со стикера.') });
      return;
    }
    if (save.usedPromos.includes(code)) {
      playError(save.settings.sound);
      setPromoMsg({ ok: false, text: t('Bu kod allaqachon ishlatilgan!', 'Этот код уже активирован!') });
      return;
    }
    playVictory(save.settings.sound);
    setSave(prev => ({
      ...prev,
      bits: prev.bits + found.bits,
      usedPromos: [...prev.usedPromos, code],
      bitLedger: [
        { time: nowTimeStr(), delta: found.bits, reason: { UZ: `Promokod ${code}`, RU: `Промокод ${code}` } },
        ...prev.bitLedger,
      ].slice(0, 30),
      claimedQuests:
        (code === 'URDU1935' || code === 'CITRON2026') && !prev.claimedQuests.includes('q-secret-qr')
          ? [...prev.claimedQuests, 'q-secret-qr']
          : prev.claimedQuests,
      feed: [
        { time: nowTimeStr(), user: prev.settings.playerName, text: found.label, bits: found.bits },
        ...prev.feed,
      ].slice(0, 12),
    }));
    setPromoInput('');
    setPromoMsg({ ok: true, text: `🎉 +${found.bits} ${t('Bit', 'Бит')}! ${found.label[lang]}` });
  };

  const buyShopItem = (itemId: string) => {
    const item = effectiveShopItems.find(i => i.id === itemId);
    if (!item) return;
    if (!isAdmin && save.bits < item.price) {
      playError(save.settings.sound);
      flashToast(t(`Yetarli Bit yo‘q (${item.price} Bit kerak)`, `Недостаточно Бит (нужно ${item.price})`));
      return;
    }
    playVictory(save.settings.sound);
    const receiptCode = `${isAdmin ? 'ADMIN' : 'URDU'}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    const charged = isAdmin ? 0 : item.price;
    setSave(prev => ({
      ...prev,
      bits: Math.max(0, prev.bits - charged),
      purchases: [{ id: genUuid(), itemId: item.id, code: receiptCode, at: nowTimeStr() }, ...prev.purchases],
      bitLedger: [
        {
          time: nowTimeStr(),
          delta: -charged,
          reason: {
            UZ: isAdmin ? `👑 Admin test xarid: ${item.name.UZ} (${receiptCode})` : `Do‘kon: ${item.name.UZ} (${receiptCode})`,
            RU: isAdmin ? `👑 Админ покупка: ${item.name.RU} (${receiptCode})` : `Лавка: ${item.name.RU} (${receiptCode})`,
          },
        },
        ...prev.bitLedger,
      ].slice(0, 30),
      feed: [
        {
          time: nowTimeStr(),
          user: prev.settings.playerName,
          text: { UZ: `Do‘kondan «${item.name.UZ}» oldi`, RU: `Купил «${item.name.RU}»` },
          bits: -charged,
        },
        ...prev.feed,
      ].slice(0, 12),
    }));
    flashToast(
      isAdmin
        ? t(`👑 Admin cheki yaratildi (∞ Bit): ${receiptCode}`, `👑 Админ купон создан (∞ Бит): ${receiptCode}`)
        : t(`🛍 Tasdiqlandi! O‘qituvchiga ko‘rsating: ${receiptCode}`, `🛍 Оформлено! Код купона: ${receiptCode}`)
    );
  };

  // ============================================================================
  // TELEGRAM / DIRECT CINEMATIC INTRO GATE (99,9 % Splash + Uzbek/Russian Voice!)
  // ============================================================================

  if (showIntroGate && save.onboarded) {
    return (
      <CinematicIntro
        lang={lang}
        sound={save.settings.sound}
        onSelectLang={nextLang =>
          setSave(prev => ({ ...prev, settings: { ...prev.settings, lang: nextLang } }))
        }
        onToggleLang={() =>
          setSave(prev => ({
            ...prev,
            settings: { ...prev.settings, lang: prev.settings.lang === 'UZ' ? 'RU' : 'UZ' },
          }))
        }
        onFinish={() => {
          try {
            sessionStorage.setItem('citron_intro_seen_session', '1');
          } catch {
            // ignore
          }
          setShowIntroGate(false);
        }}
      />
    );
  }

  // ============================================================================
  // FIRST-LAUNCH SCHOOL 21 STYLE ONBOARDING WIZARD
  // ============================================================================

  if (!save.onboarded && !(isAdmin && initialTab === 'shop')) {
    return (
      <OnboardingWizard
        lang={lang}
        initialName={save.settings.playerName}
        initialGroup={save.studentGroup}
        initialCodeLang={save.codeLang}
        initialHeroId={save.heroId}
        initialStep={save.introSeen ? 1 : onboardStartStep}
        sound={save.settings.sound}
        onChangeLang={nextLang =>
          setSave(prev => ({ ...prev, settings: { ...prev.settings, lang: nextLang } }))
        }
        onIntroSeen={() => {
          setShowIntroGate(false);
          setSave(prev => ({ ...prev, introSeen: true }));
        }}
        onComplete={({ playerName, studentGroup, codeLang, heroId, startTour }) => {
          setShowIntroGate(false);
          setSave(prev => {
            const grantWelcome = !prev.welcomeBonusClaimed;
            return {
              ...prev,
              onboarded: true,
              introSeen: true,
              welcomeBonusClaimed: true,
              studentGroup,
              codeLang,
              heroId,
              bits: prev.bits + (grantWelcome ? 5 : 0),
              bitLedger: grantWelcome
                ? [
                    {
                      time: nowTimeStr(),
                      delta: 5,
                      reason: { UZ: 'Boshlang‘ich start bonusi (1×)', RU: 'Стартовый бонус (1×)' },
                    },
                    ...prev.bitLedger,
                  ].slice(0, 30)
                : prev.bitLedger,
              settings: { ...prev.settings, playerName },
            };
          });
          setTab(startTour ? 'hero' : 'quests');
          if (startTour) setTourStep(1);
        }}
      />
    );
  }

  // ============================================================================
  // FULLSCREEN MINI-GAME VIEWS
  // ============================================================================

  if (activeApp === 'robot3d') {
    return (
      <RobotLab3D
        sessionId={save.sessionId}
        sessionDeadline={save.sessionDeadline}
        codeLang={save.codeLang}
        heroImage={heroActiveImg}
        bits={effectiveBits}
        settings={save.settings}
        onUpdateSettings={patch => setSave(prev => ({ ...prev, settings: { ...prev.settings, ...patch } }))}
        records={save.records}
        rewardedLabIds={save.rewardedLabIds}
        hackedLabIds={save.hackedLabIds}
        onUpdateRecord={(lvlId, rec, firstWinBits = 0) => {
          const alreadyRewarded = save.rewardedLabIds.includes(lvlId);
          if (!rec.completed || alreadyRewarded || firstWinBits <= 0) {
            setSave(prev => ({
              ...prev,
              records: { ...prev.records, [lvlId]: rec },
            }));
            return 0;
          }
          if (lvlId <= 10) {
            setSave(prev => ({
              ...prev,
              records: { ...prev.records, [lvlId]: rec },
              rewardedLabIds: prev.rewardedLabIds.includes(lvlId)
                ? prev.rewardedLabIds
                : [...prev.rewardedLabIds, lvlId],
              bits: prev.bits + firstWinBits,
              bitLedger: [
                {
                  time: nowTimeStr(),
                  delta: firstWinBits,
                  reason: { UZ: `3D Lab Task ${lvlId} yakunlandi`, RU: `Пройден 3D Lab Task ${lvlId}` },
                },
                ...prev.bitLedger,
              ].slice(0, 30),
              feed: [
                {
                  time: nowTimeStr(),
                  user: prev.settings.playerName,
                  text: { UZ: `3D Lab Task ${lvlId} ni yakunladi`, RU: `Прошёл 3D Lab Task ${lvlId}` },
                  bits: firstWinBits,
                },
                ...prev.feed,
              ].slice(0, 12),
            }));
            return firstWinBits;
          }
          return creditCappedBits(
            'labInfinite',
            firstWinBits,
            `3D Lab Cheksiz Zal #${lvlId}`,
            `3D Лаб Бесконечный Зал #${lvlId}`,
            prev => ({
              records: { ...prev.records, [lvlId]: rec },
              rewardedLabIds: prev.rewardedLabIds.includes(lvlId)
                ? prev.rewardedLabIds
                : [...prev.rewardedLabIds, lvlId],
            })
          );
        }}
        onBonusQuizBits={(lvlId, bits) => {
          if (save.hackedLabIds.includes(lvlId)) return 0;
          return creditCappedBits(
            'labHack',
            bits,
            `3D Lab Kod-Xak (Zal #${lvlId})`,
            `3D Лаб Код-Взлом (Зал #${lvlId})`,
            prev => ({
              hackedLabIds: prev.hackedLabIds.includes(lvlId)
                ? prev.hackedLabIds
                : [...prev.hackedLabIds, lvlId],
            })
          );
        }}
        onResetLab={() => setSave(prev => ({ ...prev, records: {}, readMsgIds: [] }))}
        readMsgIds={save.readMsgIds}
        onMarkRead={ids => setSave(prev => ({ ...prev, readMsgIds: Array.from(new Set([...prev.readMsgIds, ...ids])) }))}
        telegramSynced={telegramSynced}
        onExitToHub={() => {
          playClick(save.settings.sound);
          setActiveApp('hub');
        }}
      />
    );
  }

  if (activeApp === 'fighters') {
    return (
      <ItFightersGame
        lang={lang}
        codeLang={save.codeLang}
        onChangeCodeLang={cl => setSave(prev => ({ ...prev, codeLang: cl }))}
        playerName={save.settings.playerName}
        hero={hero}
        heroTier={heroTier}
        ownedHeroIds={save.ownedHeroes}
        heroAtk={totalAtk}
        heroMana={totalMana}
        defeatedIds={save.defeatedBosses}
        bestStreak={save.bestEndlessStreak}
        sound={save.settings.sound}
        initialDuelCode={initialDuelCode}
        onDefeatBoss={(bossId, bits, atkBonus, bossName) => {
          const already = save.defeatedBosses.includes(bossId);
          if (!already) {
            setSave(prev => ({
              ...prev,
              bits: prev.bits + bits,
              bonusAtk: prev.bonusAtk + atkBonus,
              defeatedBosses: [...prev.defeatedBosses, bossId],
              bitLedger: [
                {
                  time: nowTimeStr(),
                  delta: bits,
                  reason: { UZ: `IT Fighters Boss: ${bossName}`, RU: `Босс IT Fighters: ${bossName}` },
                },
                ...prev.bitLedger,
              ].slice(0, 30),
            }));
            pushFeed(`IT Fighters: ${bossName}ni yengdi`, `IT Fighters: победил ${bossName}`, bits);
          }
        }}
        onEndlessReward={(streak, bitsEarned) => {
          creditCappedBits(
            'arenaEndless',
            bitsEarned,
            `Cheksiz Arena (seriya ${streak})`,
            `Бесконечная арена (серия ${streak})`,
            prev => ({ bestEndlessStreak: Math.max(prev.bestEndlessStreak, streak) })
          );
        }}
        onDuelWin={(winnerName, bitsEarned, source) => {
          const bucket: DailyBitBucket =
            source === 'online_duel'
              ? 'onlineDuel'
              : source === 'local_2p'
                ? 'local2p'
                : source === 'tournament'
                  ? 'tournament'
                  : 'arenaEndless';
          creditCappedBits(
            bucket,
            bitsEarned,
            `IT Fighters: ${winnerName}`,
            `IT Fighters: ${winnerName}`
          );
        }}
        onClose={() => {
          playClick(save.settings.sound);
          setActiveApp('hub');
        }}
      />
    );
  }

  if (activeApp === 'typing') {
    return (
      <TypingGame
        lang={lang}
        codeLang={save.codeLang}
        onChangeCodeLang={cl => setSave(prev => ({ ...prev, codeLang: cl }))}
        playerName={save.settings.playerName}
        hero={hero}
        heroTier={heroTier}
        heroLevel={heroLevelNum}
        unlockedTiers={save.typingTiers}
        bestWpm={save.bestWpm}
        sound={save.settings.sound}
        onFinishSprint={(wpm, _acc, _done, tiers, bossId, bossRewardBits) => {
          const firstKo = !save.defeatedTypingBosses.includes(bossId);
          const earnedBits = firstKo ? bossRewardBits : 0;
          setSave(prev => ({
            ...prev,
            bestWpm: Math.max(prev.bestWpm, wpm),
            typingTiers: Math.max(prev.typingTiers, tiers),
            defeatedTypingBosses: firstKo
              ? [...prev.defeatedTypingBosses, bossId]
              : prev.defeatedTypingBosses,
            bits: prev.bits + earnedBits,
            bonusMana: prev.bonusMana + (firstKo ? 2 : 0),
            bitLedger:
              earnedBits > 0
                ? [
                    {
                      time: nowTimeStr(),
                      delta: earnedBits,
                      reason: { UZ: `60s Type Fight (${wpm} WPM)`, RU: `60с Type Fight (${wpm} WPM)` },
                    },
                    ...prev.bitLedger,
                  ].slice(0, 30)
                : prev.bitLedger,
          }));
          if (earnedBits > 0) {
            pushFeed(`60 soniyada ${wpm} WPM ko‘rsatdi`, `Набрал ${wpm} WPM за 60 сек`, earnedBits);
          }
        }}
        onEndlessBit={(bits, linesDone) => {
          creditCappedBits(
            'typingEndless',
            bits,
            `Cheksiz Sprint (${linesDone} kod satri)`,
            `Бесконечный спринт (${linesDone} строк)`
          );
        }}
        onClose={() => {
          playClick(save.settings.sound);
          setActiveApp('hub');
        }}
      />
    );
  }

  // ============================================================================
  // MAIN SUPER APP HUB (Urganch Davlat Universiteti · Sun’iy Intellekt Laboratoriyasi)
  // ============================================================================

  const visibleCampusQuests = CAMPUS_QUESTS.filter(q => {
    if (questFilter !== 'all' && questFilter !== 'games' && q.category !== questFilter) return false;
    if (questFilter === 'games') return false;
    if (onlyOpenQuests && save.claimedQuests.includes(q.id)) return false;
    return true;
  });

  const openCount =
    Math.max(0, 10 - completed3dCount) +
    (5 - save.defeatedBosses.length) +
    (3 - save.typingTiers) +
    CAMPUS_QUESTS.filter(q => !save.claimedQuests.includes(q.id)).length;

  const langBadge =
    save.codeLang === 'python'
      ? 'PY'
      : save.codeLang === 'javascript'
        ? 'JS'
        : save.codeLang === 'cpp'
          ? 'C++'
          : save.codeLang === 'java'
            ? 'JAVA'
            : save.codeLang === 'sql'
              ? 'SQL'
              : t('5 TIL', '5 ЯЗ.');

  const displayGroup =
    lang === 'RU' && save.studentGroup === 'Kompyuter ilmlari • 221-guruh'
      ? 'Компьютерные науки • гр. 221'
      : lang === 'UZ' && save.studentGroup === 'Компьютерные науки • гр. 221'
        ? 'Kompyuter ilmlari • 221-guruh'
        : save.studentGroup;

  return (
    <div className="hub-root">
      <header className="hub-header">
        <button
          type="button"
          className="hub-brand-left hub-brand-btn"
          onClick={() => {
            setTab('quests');
            playClick(save.settings.sound);
          }}
          title="Urganch Davlat Universiteti — 1935"
        >
          <img src="/assets/urdu-logo-light.png" alt="Urganch Davlat Universiteti — 1935" className="urdu-header-logo" />
        </button>

        <div className="hub-header-right">
          <div className="hub-header-stats">
            <button
              type="button"
              className="hub-ctrl-btn top-rank-btn"
              title={t('Urganch Davlat Universiteti TOP-20 Reyting', 'Рейтинг УрГУ ТОП-20')}
              onClick={() => {
                playClick(save.settings.sound);
                setLeaderboardOpen(true);
              }}
            >
              🏆 #{myRank || 1}
            </button>

            <button type="button" className="hub-lvl-pill" onClick={() => setTab('hero')}>
              <span className="lvl-lbl">LVL</span>
              <span className="lvl-bars">
                {[1, 2, 3].map(n => (
                  <span key={n} className={`lvl-seg ${heroLevelNum >= n ? 'on' : ''}`} />
                ))}
              </span>
              <strong className="lvl-num">{heroLevelNum.toFixed(1)}</strong>
            </button>

            <button
              type="button"
              className={`hub-bit-pill ${isAdmin ? 'admin-bit-pill' : ''}`}
              onClick={() => setTab('shop')}
              title={isAdmin ? t('Admin: Cheksiz Bit (∞) va Do‘kon boshqaruvi', 'Админ: Безлимит Бит (∞) и управление лавкой') : undefined}
            >
              <span className="bit-coin">{isAdmin ? '👑' : '🪙'}</span>
              <strong>{isAdmin ? '∞' : save.bits}</strong>
              <span className="bit-plus">{isAdmin ? '⚙' : '+'}</span>
            </button>
          </div>

          <div className="hub-header-tools">
            <button
              type="button"
              className="hub-ctrl-btn lang-code-btn"
              title={t('Dasturlash tilini almashtirish', 'Сменить язык программирования')}
              onClick={() => {
                const order: CodeLang[] = ['python', 'javascript', 'cpp', 'java', 'sql', 'mixed'];
                const next = order[(order.indexOf(save.codeLang) + 1) % order.length];
                setSave(prev => ({ ...prev, codeLang: next }));
                playClick(save.settings.sound);
                flashToast(`${t('Kod tili:', 'Язык кода:')} ${codeLangLabel(next, lang)}`);
              }}
            >
              {langBadge}
            </button>

            <button
              type="button"
              className="hub-ctrl-btn"
              title={t('Ovozni yoqish / o‘chirish', 'Вкл / выкл звук')}
              onClick={() => {
                setSave(prev => ({
                  ...prev,
                  settings: { ...prev.settings, sound: !prev.settings.sound },
                }));
              }}
            >
              {save.settings.sound ? '🔊' : '🔇'}
            </button>

            <button
              type="button"
              className="hub-ctrl-btn"
              title={isFullscreen ? t('Ekran hajmini kichraytirish', 'Свернуть экран') : t('To‘liq ekran rejimi', 'На весь экран')}
              onClick={toggleFullscreenMode}
            >
              {isFullscreen ? '⤡' : '⛶'}
            </button>

            <button
              type="button"
              className="hub-ctrl-btn"
              onClick={() => {
                setSave(prev => ({
                  ...prev,
                  settings: { ...prev.settings, lang: prev.settings.lang === 'UZ' ? 'RU' : 'UZ' },
                }));
                playClick(save.settings.sound);
              }}
            >
              {lang}
            </button>

            <button
              type="button"
              className="hub-ctrl-btn"
              onClick={() => {
                playClick(save.settings.sound);
                setStoryModalOpen(true);
              }}
            >
              ?
            </button>
          </div>
        </div>
      </header>

      <main className="hub-main">
        {toast && <div className="hub-toast">{toast}</div>}

        {/* TAB 1: QAHRAMON (~/hero — EXACT MATCH TO SCREENSHOT #2!) */}
        {tab === 'hero' && (() => {
          const releasePct = heroLevelNum >= 3 ? 100 : Number(Math.min(99.9, 98.2 + heroLevelPct * 0.017).toFixed(1));
          const releaseSegsFilled = Math.max(1, Math.round((releasePct / 100) * 28));
          const lvlSegsFilled = Math.min(10, Math.round((heroLevelPct / 100) * 10));
          const chestDone = Math.min(3, completed3dCount + save.defeatedBosses.length + save.typingTiers);
          const remainingBossRewards = Math.max(0, 5 - save.defeatedBosses.length);
          const pinnedGoal = save.pinnedGoalItemId ? effectiveShopItems.find(i => i.id === save.pinnedGoalItemId) : null;

          return (
            <div className="hub-container narrow-hub">
              {/* Top Purple Intro / Survey Card */}
              <div className="duck-tip-card">
                <DuckPixelSvg />
                <div className="duck-tip-body">
                  <div className="duck-tip-title"># {t('release 3.0 • kirish', 'release 3.0 • интро')}</div>
                  <p>
                    {t(
                      'Urganch Davlat Universiteti · Sun’iy Intellekt Laboratoriyasi Release 3.0 qanday boshlanganini ko‘rmoqchimisiz? Qahramoningizni LVL 2 va Qizil LVL 3 ga ko‘tarib 100% relizni ishga tushiring!',
                      'Хотите посмотреть интро Ургенчского государственного университета · Лаборатории ИИ Release 3.0? Прокачайте героя до LVL 2 и Красного LVL 3 и запустите релиз на 100%!'
                    )}
                  </p>
                  <button
                    type="button"
                    className="btn-purple"
                    onClick={() => {
                      playClick(save.settings.sound);
                      setShowIntroGate(true);
                    }}
                  >
                    ▶ {t('Intro videoni ko‘rish', 'Смотреть интро')}
                  </button>
                </div>
              </div>

              {/* Release 3.0 Segmented 28-Block Campus Progress Bar (Screenshot #2!) */}
              <div className="release-bar-card">
                <div className="release-bar-top">
                  <span>{t('Urganch Davlat Universiteti Release 3.0 umumiy yig‘ilishi', 'Общая сборка УрГУ Release 3.0')}</span>
                  <strong>{releasePct} %</strong>
                </div>
                <div className="release-segs">
                  {Array.from({ length: 28 }, (_, i) => (
                    <span key={i} className={`rel-seg ${i < releaseSegsFilled ? 'on' : ''}`} />
                  ))}
                </div>
                <div className="release-bar-foot">
                  {releasePct >= 100
                    ? t('Release 3.0 ishga tushirildi! Birgalikda yig‘ganingiz uchun rahmat.', 'Release 3.0 запущен! Спасибо за участие!')
                    : t('Kod topshiriqlarini bajaring va relizni 100% ga yetkazing!', 'Решайте задачи и доведите сборку до 100%!')}
                </div>
              </div>

              {/* macOS / Terminal Window Card: ~/hero.sh • live (Screenshot #2!) */}
              <div className={`hero-term-card ${hasAura ? 'aura-glow' : ''}`}>
                <div className="hero-term-bar">
                  <div className="mac-dots">
                    <span className="dot red" /><span className="dot yellow" /><span className="dot green" />
                  </div>
                  <span className="hero-term-path">~/hero.sh</span>
                  <span className="hero-term-live">• live</span>
                </div>

                <div className="hero-term-body">
                  <div className="hero-term-top">
                    <button
                      type="button"
                      className="hero-portrait-frame term-portrait"
                      style={{ borderColor: heroTier === 3 ? '#f44e5a' : hero.accent }}
                      onClick={() => {
                        playClick(save.settings.sound);
                        setPreviewHeroId(save.heroId);
                        setHeroModalOpen(true);
                      }}
                      title={t('Qahramonni almashtirish', 'Сменить героя')}
                    >
                      <img src={heroActiveImg} alt={hero.name[lang]} className="hero-portrait-img" />
                      <span className={`hero-tier-badge ${heroTier === 3 ? 'red-tier' : ''}`}>
                        LVL {Math.floor(heroLevelNum)}
                      </span>
                    </button>

                    <div className="hero-term-info">
                      {editingName ? (
                        <div className="inline-name-edit">
                          <input
                            className="onb-input"
                            value={nameDraft}
                            maxLength={24}
                            autoFocus
                            onChange={e => setNameDraft(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter' && nameDraft.trim()) {
                                setSave(prev => ({ ...prev, settings: { ...prev.settings, playerName: nameDraft.trim() } }));
                                setEditingName(false);
                              }
                            }}
                          />
                          <button
                            type="button"
                            className="btn-mint"
                            onClick={() => {
                              if (nameDraft.trim()) {
                                setSave(prev => ({ ...prev, settings: { ...prev.settings, playerName: nameDraft.trim() } }));
                              }
                              setEditingName(false);
                            }}
                          >
                            OK
                          </button>
                        </div>
                      ) : (
                        <>
                          <h2 className="hero-italic-name">
                            {save.settings.playerName}{hasGoldBadge ? ' 🏆' : ''}
                          </h2>
                          <button
                            type="button"
                            className="edit-name-link"
                            onClick={() => {
                              setNameDraft(save.settings.playerName);
                              setEditingName(true);
                              playClick(save.settings.sound);
                            }}
                          >
                            ✎ {t('ismni o‘zgartirish', 'изменить имя')}
                          </button>
                        </>
                      )}

                      <div className="hero-class-pills">
                        <button
                          type="button"
                          className="hero-role-pill"
                          onClick={() => {
                            playClick(save.settings.sound);
                            setPreviewHeroId(save.heroId);
                            setHeroModalOpen(true);
                          }}
                        >
                          {hero.name[lang]}
                        </button>
                        {editingGroup ? (
                          <div className="hero-name-edit" style={{ marginTop: 4 }}>
                            <input
                              type="text"
                              className="hero-name-input"
                              value={groupDraft}
                              maxLength={40}
                              placeholder={t('Kompyuter ilmlari • 221', 'Комп. науки • 221')}
                              onChange={e => setGroupDraft(e.target.value)}
                              onKeyDown={e => {
                                if (e.key === 'Enter' && groupDraft.trim()) {
                                  setSave(prev => ({ ...prev, studentGroup: groupDraft.trim() }));
                                  setEditingGroup(false);
                                }
                              }}
                              autoFocus
                            />
                            <button
                              type="button"
                              className="hero-name-save"
                              onClick={() => {
                                if (groupDraft.trim()) {
                                  setSave(prev => ({ ...prev, studentGroup: groupDraft.trim() }));
                                }
                                setEditingGroup(false);
                              }}
                            >
                              OK
                            </button>
                          </div>
                        ) : (
                          <>
                            <span className="hero-grp-txt">{displayGroup}</span>
                            <button
                              type="button"
                              className="edit-name-link"
                              onClick={() => {
                                setGroupDraft(save.studentGroup || '');
                                setEditingGroup(true);
                                playClick(save.settings.sound);
                              }}
                            >
                              ✎ {t('fakultet', 'факультет')}
                            </button>
                          </>
                        )}
                      </div>

                      <div className="hero-big-lvl">
                        <span className="big-lvl-num">{Math.floor(heroLevelNum)}</span>
                        <span className="big-lvl-den">/3 {t('daraja', 'уровень')}</span>
                        <span className="hero-mini-stats">⚔ {totalAtk} • ✨ {totalMana} • 🤖 {xp3d}XP</span>
                      </div>
                    </div>
                  </div>

                  {/* 10-Segment Level Progress + Next Evolution Preview */}
                  <div className="hero-term-progress">
                    <div className="term-segs-col">
                      <div className="term-segs-row">
                        {Array.from({ length: 10 }, (_, idx) => (
                          <span key={idx} className={`term-seg ${idx < lvlSegsFilled ? 'on' : ''}`} />
                        ))}
                      </div>
                      <span className="term-prog-hint">
                        {heroTier < 3
                          ? t(`${heroTier + 1}-darajagacha progress: ${heroLevelPct}% • +2 bit`, `Прогресс до ${heroTier + 1} ур.: ${heroLevelPct}% • +2 бит`)
                          : t('🔥 Maksimal Qizil LVL 3 ochildi!', '🔥 Максимальный Красный LVL 3 открыт!')}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="next-form-preview"
                      onClick={() => {
                        setPreviewHeroId(save.heroId);
                        setHeroModalOpen(true);
                        playClick(save.settings.sound);
                      }}
                    >
                      <span className="next-form-box">
                        <img src={heroTier === 1 ? hero.imageLvl2 : hero.imageLvl3} alt="Next tier" className={heroTier < 3 ? 'sil' : ''} />
                        {heroTier < 3 && <span className="next-q">?</span>}
                      </span>
                      <span>
                        {heroTier === 1
                          ? t('2-darajada yangi qiyofa', 'Новый облик на 2 ур.')
                          : heroTier === 2
                            ? t('3-darajada Qizil qiyofa 🔥', 'Красный облик на 3 ур. 🔥')
                            : t('Qizil LVL 3 faol 🔥', 'Красный LVL 3 активен 🔥')}
                      </span>
                    </button>
                  </div>

                  {/* Pinned Shop Goal Banner (if user starred a shop item!) */}
                  {pinnedGoal && (
                    <div className="term-chest-bar goal-bar" onClick={() => setTab('shop')}>
                      <span>⭐ {t('Maqsad:', 'Цель:')} <strong>{pinnedGoal.name[lang]}</strong></span>
                      <span className="mint-txt">
                        {isAdmin || save.bits >= pinnedGoal.price
                          ? t('Olishga tayyor! →', 'Можно забрать! →')
                          : t(`yana ${pinnedGoal.price - save.bits} bit qoldi`, `осталось ${pinnedGoal.price - save.bits} бит`)}
                      </span>
                    </div>
                  )}

                  {/* Sandiq Bar Inside Terminal Card (True 1x/day!) */}
                  <div className="term-chest-bar">
                    <span>
                      🧰 {t('Sandiq:', 'Сундук:')}{' '}
                      {chestClaimedToday
                        ? t('bugungi +3 bit olindi ✓', 'сегодняшние +3 бита получены ✓')
                        : t('ochishga tayyor (+3 Bit!)', 'готов к открытию (+3 Бит!)')}
                    </span>
                    {!chestClaimedToday ? (
                      <button type="button" className="btn-mint" style={{ padding: '5px 12px', fontSize: 12 }} onClick={claimChest}>
                        {t('Ochish +3 🪙', 'Открыть +3 🪙')}
                      </button>
                    ) : (
                      <div className="chest-pips">
                        {[0, 1, 2].map(i => (
                          <span key={i} className={`chest-pip ${i < chestDone ? 'on' : ''}`} />
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Full-Width Purple IT Fighters Bar (Screenshot #2!) */}
              <button
                type="button"
                className="purple-launch-bar full-width"
                onClick={() => {
                  playClick(save.settings.sound);
                  setActiveApp('fighters');
                }}
              >
                <span>▶ IT Fighters · {t(`qolgan mukofotlar: ${remainingBossRewards}`, `осталось наград: ${remainingBossRewards}`)}</span>
                <span className="launch-bit-tag">⚔️ 1v1 & ∞</span>
              </button>

              {/* Referral Invite + Top Ranking Quick Strip */}
              <div className="hero-social-row">
                <button type="button" className="social-card invite" onClick={shareInviteLink}>
                  <span>🤝</span>
                  <div>
                    <strong>{t('Do‘stni taklif qilish', 'Пригласить друга')}</strong>
                    <small>{t('Har bir yangi do‘st /start bossa +10 Bit', 'За каждого друга по /start +10 Бит')}</small>
                  </div>
                  <span className="bit-pill-sm">+10 🪙</span>
                </button>
                <button
                  type="button"
                  className="social-card rank"
                  onClick={() => {
                    playClick(save.settings.sound);
                    setLeaderboardOpen(true);
                  }}
                >
                  <span>🏆</span>
                  <div>
                    <strong>{t('Urganch Davlat Universiteti TOP-20 Reyting', 'ТОП-20 Рейтинг УрГУ')}</strong>
                    <small>{t(`Sizning o‘rningiz: #${myRank}`, `Ваше место: #${myRank}`)}</small>
                  </div>
                  <span className="mint-txt">→</span>
                </button>
              </div>

              <div className="hub-section-head">
                <span># {t('Hozir kampusda', 'Сейчас в кампусе')}</span>
                <span className="live-green-dot" />
              </div>
              {(() => {
                const liveFeed = cloudFeed.length > 0 ? cloudFeed : save.feed;
                if (liveFeed.length === 0) {
                  return (
                    <div className="journal-empty-box">
                      {t(
                        'Hozircha real faollik yo‘q. Birinchi topshiriqni bajaring va kampusdagi birinchi yozuvni qoldiring!',
                        'Пока нет реальной активности. Выполните первое задание и станьте первым в ленте кампуса!'
                      )}
                    </div>
                  );
                }
                return (
                  <div className="feed-list">
                    {liveFeed.slice(0, 6).map((ev, i) => (
                      <div key={i} className="feed-row">
                        <span className="feed-time">{ev.time}</span>
                        <strong className="feed-user">{typeof ev.user === 'string' ? ev.user : ev.user[lang]}</strong>
                        <span className="feed-sep">·</span>
                        <span className="feed-text">{ev.text[lang]}</span>
                        <span className={`feed-bit-badge ${ev.bits < 0 ? 'spent' : ''}`}>
                          🪙 {ev.bits > 0 ? `+${ev.bits}` : ev.bits}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              })()}

              {/* # Xususiyatlar — 5 RPG Stat Cards (Screenshot #1!) */}
              <div className="hub-section-head">
                <span># {t('Xususiyatlar', 'Характеристики')}</span>
                <span className="hub-section-sub">+10% / LVL</span>
              </div>
              <div className="rpg-stats-five">
                <div className="rpg-stat-box hp"><small>HP</small><strong>{totalHp}</strong></div>
                <div className="rpg-stat-box atk"><small>ATK</small><strong>{totalAtk}</strong></div>
                <div className="rpg-stat-box def"><small>DEF</small><strong>{totalDef}</strong></div>
                <div className="rpg-stat-box mana"><small>MANA</small><strong>{totalMana}</strong></div>
                <div className="rpg-stat-box cha"><small>CHA</small><strong>{totalCha}</strong></div>
              </div>

              {/* ~/secret.sh — Secret Sticker Code Terminal (Screenshot #1!) */}
              <div className="hero-term-card">
                <div className="hero-term-bar">
                  <div className="mac-dots">
                    <span className="dot red" /><span className="dot yellow" /><span className="dot green" />
                  </div>
                  <span className="hero-term-path">~/secret.sh</span>
                  <span />
                </div>
                <div className="hero-term-body">
                  <div style={{ fontSize: 13.5, fontWeight: 700, color: '#e2e8f0' }}>
                    {t('Stiker yoki dars kodini topdingmi? Kodni kirit', 'Нашёл секретный стикер или код? Введи его')}
                  </div>
                  <div className="promo-row">
                    <input
                      type="text"
                      className="onb-input"
                      style={{ flex: 1 }}
                      placeholder="URDU1935"
                      value={promoInput}
                      onChange={e => setPromoInput(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && redeemPromo()}
                    />
                    <button type="button" className="play-mint-btn" onClick={redeemPromo}>
                      {t('Olish', 'Забрать')}
                    </button>
                  </div>
                  {promoMsg && <div className={`promo-msg ${promoMsg.ok ? 'ok' : 'bad'}`}>{promoMsg.text}</div>}
                </div>
              </div>

              {/* ./print --card — Hero Badge Card Print/Download Terminal (Screenshots #1 & #2!) */}
              <div className="hero-term-card">
                <div className="hero-term-bar">
                  <div className="mac-dots">
                    <span className="dot red" /><span className="dot yellow" /><span className="dot green" />
                  </div>
                  <span className="hero-term-path">./print --card</span>
                  <span />
                </div>
                <div className="hero-term-body">
                  <p style={{ margin: 0, fontSize: 13, color: '#cbd5e1', lineHeight: 1.55 }}>
                    {t(
                      'Qahramon kartochkangni stiker yoki beyj sifatida yuklab olishing va Urganch Davlat Universiteti Sun’iy Intellekt Laboratoriyasi tadbirida chop ettirishing mumkin.',
                      'Скачай свою карточку героя как цифровой бейдж или распечатай её на стойке Лаборатории ИИ УрГУ.'
                    )}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', fontSize: 13 }}>
                    <span>
                      {t('Kartochkada:', 'На карточке:')} <strong style={{ fontStyle: 'italic' }}>{save.settings.playerName}</strong>
                    </span>
                    <button
                      type="button"
                      className="edit-name-link"
                      onClick={() => {
                        setNameDraft(save.settings.playerName);
                        setEditingName(true);
                        playClick(save.settings.sound);
                      }}
                    >
                      · {t('ismni o‘zgartirish', 'изменить имя')}
                    </button>
                  </div>
                  <div className="print-note-box">
                    {t(
                      'Kartochka Urganch Davlat Universiteti talaba beyji vazifasini bajaradi — haqiqiy isming va guruhing ko‘rinadi.',
                      'Карточка служит бейджем студента УрГУ — на ней отображаются твоё имя, уровень и статы.'
                    )}
                  </div>
                  <button type="button" className="btn-mint" style={{ alignSelf: 'flex-start' }} onClick={downloadHeroBadge}>
                    🪪 {t('Kartochkani yuklab olish (PNG)', 'Скачать карточку (PNG)')}
                  </button>
                </div>
              </div>

              {/* ./fortune --print — Daily Developer Fortune Terminal (Screenshot #2!) */}
              <div className="hero-term-card">
                <div className="hero-term-bar">
                  <div className="mac-dots">
                    <span className="dot red" /><span className="dot yellow" /><span className="dot green" />
                  </div>
                  <span className="hero-term-path">./fortune --print</span>
                  <span />
                </div>
                <div className="hero-term-body">
                  <div className="fortune-quote-box">
                    {FORTUNES[fortuneIdx % FORTUNES.length][lang]}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 11.5, color: '#7c92ac' }}>
                      {t('Sun’iy Intellekt Laboratoriyasi bashoratlar terminali • 1-qavat', 'Терминал предсказаний Sun’iy Intellekt Laboratoriyasi • 1 этаж')}
                    </span>
                    <button
                      type="button"
                      className="btn-ghost"
                      style={{ padding: '6px 12px', fontSize: 12 }}
                      onClick={() => {
                        setFortuneIdx(i => (i + 1) % FORTUNES.length);
                        playPickup(save.settings.sound);
                      }}
                    >
                      🎲 {t('Yangi bashorat', 'Новое предсказание')}
                    </button>
                  </div>
                </div>
              </div>

              {/* ~/bits --audit — Transparent Anti-Cheat Daily Limits & Bit Ledger! */}
              <div className="hero-term-card">
                <div className="hero-term-bar">
                  <div className="mac-dots">
                    <span className="dot red" /><span className="dot yellow" /><span className="dot green" />
                  </div>
                  <span className="hero-term-path">~/bits --audit</span>
                  <span style={{ fontSize: 11, color: '#42f0a0' }}>🛡 {t('Halol tizim', 'Анти-чит')}</span>
                </div>
                <div className="hero-term-body">
                  <div className="audit-caps-grid">
                    <div className="audit-cap-pill">
                      <small>3D Lab ∞</small>
                      <strong>{todayDailyLog.labInfinite} / {DAILY_BIT_CAPS.labInfinite} 🪙</strong>
                    </div>
                    <div className="audit-cap-pill">
                      <small>{t('Onlayn Duel', 'Онлайн Дуэль')}</small>
                      <strong>{todayDailyLog.onlineDuel} / {DAILY_BIT_CAPS.onlineDuel} 🪙</strong>
                    </div>
                    <div className="audit-cap-pill">
                      <small>{t('Arena / Turnir', 'Арена / Турнир')}</small>
                      <strong>{todayDailyLog.arenaEndless + todayDailyLog.tournament} / {DAILY_BIT_CAPS.arenaEndless + DAILY_BIT_CAPS.tournament} 🪙</strong>
                    </div>
                    <div className="audit-cap-pill">
                      <small>Type Fight ∞</small>
                      <strong>{todayDailyLog.typingEndless} / {DAILY_BIT_CAPS.typingEndless} 🪙</strong>
                    </div>
                  </div>
                  <div style={{ fontSize: 11.5, color: '#7c92ac' }}>
                    {t(
                      'Har bir xona va boss bonusi faqat 1 marta beriladi. Takroriy urinishlar XP oshiradi, ammo qo‘shimcha Bit yozmaydi.',
                      'Награда за каждую комнату и босса выдаётся ровно 1 раз. Повторы качают XP без накрутки Бит.'
                    )}
                  </div>
                </div>
              </div>

              {/* # O'zgarishlar jurnali | Eng kuchli qahramonlar -> (Screenshot #2!) */}
              <div className="hub-section-head">
                <span># {t('Bit hisoboti va jurnal', 'Журнал Бит и операций')}</span>
                <button
                  type="button"
                  className="link-mint"
                  onClick={() => {
                    playClick(save.settings.sound);
                    setLeaderboardOpen(true);
                  }}
                >
                  {t('Eng kuchli qahramonlar →', 'Топ сильных героев →')}
                </button>
              </div>
              {save.bitLedger.length === 0 ? (
                <div className="journal-empty-box">
                  {t('Hozircha bo‘sh. Birinchi yozuv birinchi topshiriqdan keyin paydo bo‘ladi.', 'Пока пусто. Первая запись появится после первого задания.')}
                </div>
              ) : (
                <div className="feed-list">
                  {save.bitLedger.slice(0, 8).map((ev, i) => (
                    <div key={i} className="feed-row">
                      <span className="feed-time">{ev.time}</span>
                      <span className="feed-text">{ev.reason[lang]}</span>
                      <span className={`feed-bit-badge ${ev.delta < 0 ? 'spent' : ''}`} style={{ marginLeft: 'auto' }}>
                        🪙 {ev.delta > 0 ? `+${ev.delta}` : ev.delta}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        {/* TAB 2: TOPSHIRIQLAR (~/quests) */}
        {tab === 'quests' && (
          <div className="hub-container">
            {!save.duckDismissed && (
              <div className="duck-tip-card">
                <DuckPixelSvg />
                <div className="duck-tip-body">
                  <div className="duck-tip-title"># {t("o'rdak maslahati", 'совет уточки')}</div>
                  <p>
                    {t(
                      'IT Fighters’da endi 5 ta tilda (Python, JS, C++, Java, SQL) cheksiz noyob savollar generatori ishlaydi! Bit yig‘ib Do‘kondan yangi qahramonlar va talaba imtiyozlarini oling.',
                      'В IT Fighters работает бесконечный генератор уникальных задач на 5 языках (Python, JS, C++, Java, SQL)! Копи Биты на героев и бонусы студента.'
                    )}
                  </p>
                  <button
                    type="button"
                    className="btn-purple"
                    onClick={() => {
                      playClick(save.settings.sound);
                      setSave(prev => ({ ...prev, duckDismissed: true }));
                    }}
                  >
                    {t('Tushunarli', 'Понятно')}
                  </button>
                </div>
              </div>
            )}

            <div className="quest-filters">
              {(
                [
                  ['all', t('Hammasi', 'Все')],
                  ['games', t("O'yinlar", 'Игры')],
                  ['challenges', t('Chellenjlar', 'Челленджи')],
                  ['zones', t('Zonalar', 'Зоны')],
                  ['secrets', t('Sirlar', 'Секреты')],
                ] as Array<[QuestFilter, string]>
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`filter-pill ${questFilter === key ? 'active' : ''}`}
                  onClick={() => {
                    setQuestFilter(key);
                    playClick(save.settings.sound);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="quest-subbar">
              <button type="button" className={`open-toggle-btn ${onlyOpenQuests ? 'active' : ''}`} onClick={() => setOnlyOpenQuests(v => !v)}>
                <span>{onlyOpenQuests ? '[✓]' : '[ ]'}</span>
                <span>{t('Ochiqlari', 'Открытые')} · {openCount}</span>
              </button>

              <div className="view-seg">
                <button type="button" className={questView === 'floors' ? 'active' : ''} onClick={() => setQuestView('floors')}>
                  {t("qavatlar bo'yicha", 'по этажам')}
                </button>
                <button type="button" className={questView === 'map' ? 'active' : ''} onClick={() => setQuestView('map')}>
                  {t('xarita', 'карта')}
                </button>
              </div>
            </div>

            {questView === 'map' && (
              <div className="campus-map-box">
                <div className="campus-map-title">🗺 {t('Urganch Davlat Universiteti · Sun’iy Intellekt Laboratoriyasi — Kampus xaritasi', 'УрГУ · Лаборатория ИИ — Карта кампуса')}</div>
                <div className="campus-map-grid">
                  <button type="button" className="map-room" onClick={() => setActiveApp('robot3d')}>
                    <span className="map-tag">{t('1-QAVAT • S-021–S-∞', '1 ЭТАЖ • S-021–S-∞')}</span>
                    <strong>🤖 AI 3D Robot Lab ∞</strong>
                    <span>{completed3dCount} {t('xona • Mushukcha & Lazerlar', 'комнат • Котик и Лазеры')}</span>
                  </button>
                  <button type="button" className="map-room" onClick={() => setActiveApp('fighters')}>
                    <span className="map-tag">{t('2-QAVAT • CHEKSIZ & 1v1 DUEL', '2 ЭТАЖ • ∞ И 1v1 ДУЭЛЬ')}</span>
                    <strong>⚔️ {t('IT Fighters (5 til)', 'IT Fighters (5 языков)')}</strong>
                    <span>{save.defeatedBosses.length}/5 {t('Boss', 'Боссов')} • 👥 1v1 • 🔥{save.bestEndlessStreak}</span>
                  </button>
                  <button type="button" className="map-room" onClick={() => setActiveApp('typing')}>
                    <span className="map-tag">{t('2-QAVAT • 60s & CHEKSIZ ∞', '2 ЭТАЖ • 60с И ∞')}</span>
                    <strong>⚡ {t('Tezkor Kod Terish ∞', 'Скоростной код ∞')}</strong>
                    <span>{save.bestWpm} WPM {t('rekord', 'рекорд')}</span>
                  </button>
                  <button type="button" className="map-room" onClick={() => setTab('shop')}>
                    <span className="map-tag">{t('1-QAVAT • URDU DO‘KON', '1 ЭТАЖ • ЛАВКА УРГУ')}</span>
                    <strong>🛍 {t('Qahramonlar & Imtiyozlar', 'Герои и Бонусы')}</strong>
                    <span>{isAdmin ? t('∞ Bit (Admin)', '∞ Бит (Админ)') : `${save.bits} ${t('Bit mavjud', 'Бит доступно')}`}</span>
                  </button>
                </div>
              </div>
            )}

            {(questFilter === 'all' || questFilter === 'games') && (
              <>
                <div className="hub-section-head">
                  <span># {t("Telefondagi o'yinlar", 'Игры на телефоне')}</span>
                  <span className="hub-section-sub">{t('ulardan boshla', 'начни с них')}</span>
                </div>

                <div className="games-cards-grid">
                  <article className="game-banner-card">
                    <div className="game-banner-img-wrap">
                      <img src="/assets/banner-fighters.jpg" alt="IT Fighters" />
                    </div>
                    <div className="game-banner-body">
                      <h3>IT Fighters ∞</h3>
                      <div className="game-banner-sub">
                        {t(`5 boss + ∞ + 1v1 Duel • ${codeLangLabel(save.codeLang, lang)}`, `5 боссов + ∞ + 1v1 Дуэль • ${codeLangLabel(save.codeLang, lang)}`)}
                      </div>
                      <div className="game-banner-foot">
                        <span className="bit-pill-sm">🪙 +32 & ∞</span>
                        <button type="button" className="play-mint-btn" onClick={() => { playClick(save.settings.sound); setActiveApp('fighters'); }}>
                          {t("O'ynash", 'Играть')}
                        </button>
                      </div>
                    </div>
                  </article>

                  <article className="game-banner-card">
                    <div className="game-banner-img-wrap">
                      <img src="/assets/banner-typing.jpg" alt="60 soniyada terish" />
                    </div>
                    <div className="game-banner-body">
                      <h3>{t('60 soniyada terish ∞', 'Набор за 60 секунд ∞')}</h3>
                      <div className="game-banner-sub">
                        {t(`60s & Cheksiz to‘lqin • ${save.typingTiers}/3`, `60с и Бесконечная волна • ${save.typingTiers}/3`)}
                      </div>
                      <div className="game-banner-foot">
                        <span className="bit-pill-sm">🪙 +9 & ∞</span>
                        <button type="button" className="play-mint-btn" onClick={() => { playClick(save.settings.sound); setActiveApp('typing'); }}>
                          {t("O'ynash", 'Играть')}
                        </button>
                      </div>
                    </div>
                  </article>

                  <article className="game-banner-card">
                    <div className="game-banner-img-wrap">
                      <img src="/assets/banner-robot3d.jpg" alt="AI Lab 3D" />
                    </div>
                    <div className="game-banner-body">
                      <h3>AI Lab 3D ∞</h3>
                      <div className="game-banner-sub">
                        {t(`xonalar: ${completed3dCount} / 10+ ∞ • Mushukcha & Lazer`, `комнаты: ${completed3dCount} / 10+ ∞ • Котик и Лазер`)}
                      </div>
                      <div className="game-banner-foot">
                        <span className="bit-pill-sm">🪙 +30 & ∞</span>
                        <button type="button" className="play-mint-btn" onClick={() => { playClick(save.settings.sound); setActiveApp('robot3d'); }}>
                          {t("O'ynash", 'Играть')}
                        </button>
                      </div>
                    </div>
                  </article>
                </div>
              </>
            )}

            {visibleCampusQuests.length > 0 && (
              <>
                <div className="hub-section-head">
                  <span># {t('Chellenjlar', 'Челленджи')}</span>
                  <span className="hub-section-sub">{t('kunning eng qimmat topshiriqlari', 'самые ценные задания')}</span>
                </div>

                <div className="next-steps-list">
                  {visibleCampusQuests.map(q => {
                    const claimed = save.claimedQuests.includes(q.id);
                    const ready = !claimed && isQuestReady(q.autoCheckKey);
                    return (
                      <div key={q.id} className={`step-quest-row ${claimed ? 'claimed' : ''} ${ready ? 'ready' : ''}`}>
                        <span className="sq-box">{claimed ? '[✓]' : '[ ]'}</span>
                        <div className="sq-body">
                          <strong>{q.title[lang]}</strong>
                          <span>{q.floor}-{t('qavat', 'этаж')} · {q.subtitle[lang]}</span>
                        </div>
                        <div className="sq-rewards">
                          {ready ? (
                            <button type="button" className="btn-mint" style={{ padding: '6px 12px', fontSize: 12 }} onClick={() => claimQuest(q.id, q.bits, q.title.UZ, q.title.RU)}>
                              {t(`Olish +${q.bits}`, `Забрать +${q.bits}`)}
                            </button>
                          ) : q.promoCode && !claimed ? (
                            <button type="button" className="btn-ghost" style={{ padding: '5px 10px', fontSize: 11.5 }} onClick={() => setTab('qr')}>
                              QR →
                            </button>
                          ) : (
                            <>
                              <span className="sq-stat purple">{q.statLabel}</span>
                              <span className="sq-bit">🪙 +{q.bits}</span>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 3: LIVE 30s ANTI-SCREENSHOT QR PASS (EXACT MATCH TO SCREENSHOT #11!) */}
        {tab === 'qr' && (() => {
          const filledSegs = Math.max(1, Math.ceil((qrSecLeft / 30) * 15));
          return (
            <div className="hub-container narrow-hub qr-live-wrap">
              <div className="qr-live-head">
                <h2>{t('Sening QR koding', 'Твой QR-код')}</h2>
                <p>{t('Zonadagi yoki do‘kondagi o‘qituvchi / volontyorga ko‘rsat', 'Покажи преподавателю или волонтёру на зоне или в лавке')}</p>
              </div>

              <div className="qr-white-card">
                <QrCodeSvg
                  value={`URDU-TOTP:${qrSlot}:${save.sessionId.slice(0, 10)}:${save.settings.playerName}:${qrSixDigit.replace(/\s/g, '')}`}
                  size={238}
                />
                <span className="qr-center-logo">
                  <img src="/assets/urdu-mark.png" alt="Urganch Davlat Universiteti" />
                </span>
              </div>

              {/* 15-Segment Live 30s Countdown Bar */}
              <div className="qr-timer-segs">
                {Array.from({ length: 15 }, (_, idx) => (
                  <span key={idx} className={`qr-tseg ${idx < filledSegs ? 'on' : ''}`} />
                ))}
              </div>
              <div className="qr-timer-txt">
                {t(`${qrSecLeft} soniyadan keyin yangilanadi`, `Обновится через ${qrSecLeft} сек`)}
              </div>

              <div className="qr-backup-label">{t('Skanerlanmasa, kodni aytib ber', 'Если не сканируется, назови код')}</div>
              <div className="qr-six-digits">{qrSixDigit}</div>
              <div className="qr-bright-tip">
                {t('Ekran yorqinligini oshir — shunda tezroq skanerlanadi.', 'Увеличь яркость экрана — так сканируется быстрее.')}
              </div>

              <div className="tg-id-pill-row">
                <span>
                  🆔 Telegram ID:{' '}
                  <strong>
                    {numericTgId > 0 ? numericTgId : t('botda /id yozing', 'напишите /id в боте')}
                  </strong>
                  {cleanTgUser ? ` • @${cleanTgUser}` : ''}
                </span>
                {numericTgId > 0 && (
                  <button
                    type="button"
                    className="aic-btn"
                    onClick={() => {
                      navigator.clipboard?.writeText(String(numericTgId)).catch(() => {});
                      playPickup(save.settings.sound);
                      flashToast(`📋 Telegram ID nusxalandi: ${numericTgId}`);
                    }}
                  >
                    📋 {t('Nusxalash', 'Копир.')}
                  </button>
                )}
              </div>

              {!qrDuckDismissed && (
                <div className="duck-tip-card" style={{ width: '100%' }}>
                  <DuckPixelSvg />
                  <div className="duck-tip-body">
                    <div className="duck-tip-title"># {t('o‘rdak maslahati', 'совет уточки')}</div>
                    <p>
                      {t(
                        'Bu kodni zonadagi o‘qituvchi va do‘kondagi volontyorga ko‘rsatasan. U har 30 soniyada o‘zi yangilanadi, skrinshot ishlamaydi.',
                        'Этот код показывай на станциях и в лавке. Он сам обновляется каждые 30 секунд — скриншот не сработает.'
                      )}
                    </p>
                    <button type="button" className="btn-purple" onClick={() => setQrDuckDismissed(true)}>
                      {t('Tushunarli', 'Понятно')}
                    </button>
                  </div>
                </div>
              )}

              {/* Teacher / Mentor Audit & Receipt Verification Panel (Zero Free-Bit Cheat!) */}
              <div className="promo-card" style={{ width: '100%' }}>
                <button type="button" className="btn-ghost" onClick={() => setAdminOpen(v => !v)}>
                  🛡 {t('O‘qituvchi / Volontyor Audit & Chek Tekshiruvi', 'Аудит преподавателя и проверка купонов')}
                </button>
                {adminOpen && (
                  <div style={{ marginTop: 12, textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {!adminUnlocked ? (
                      <div className="promo-row">
                        <input
                          type="password"
                          className="setting-input"
                          placeholder={t('O‘qituvchi maxfiy kaliti', 'Секретный ключ преподавателя')}
                          value={adminPin}
                          onChange={e => setAdminPin(e.target.value)}
                        />
                        <button
                          type="button"
                          className="btn-mint"
                          onClick={() => {
                            const entered = adminPin.trim().toUpperCase();
                            if (entered === 'URDU-STAFF' || entered === 'ANVAR_SN_2026') {
                              setAdminUnlocked(true);
                              setAdminPin('');
                              playPickup(save.settings.sound);
                              flashToast(t('👑 Admin rejimi yoqildi: ∞ Bit va Do‘kon tahriri faol!', '👑 Режим Админа включён: ∞ Бит и редактор лавки!'));
                            } else {
                              playError(save.settings.sound);
                              flashToast(t('Noto‘g‘ri kalit!', 'Неверный ключ!'));
                            }
                          }}
                        >
                          OK
                        </button>
                      </div>
                    ) : (
                      <div className="audit-teacher-box">
                        <div className="atb-summary">
                          <span>👤 {save.settings.playerName}</span>
                          <strong>🪙 {save.bits} Bit • 🏆 #{myRank}</strong>
                        </div>
                        <div className="atb-meta">
                          {t(
                            `Yechilgan 3D Lab: ${save.rewardedLabIds.length} • Bosslar: ${save.defeatedBosses.length}/5 • Xaridlar: ${save.purchases.length}`,
                            `Пройдено 3D Лаб: ${save.rewardedLabIds.length} • Боссы: ${save.defeatedBosses.length}/5 • Покупок: ${save.purchases.length}`
                          )}
                        </div>
                        {save.purchases.length > 0 ? (
                          <div className="atb-receipts">
                            {save.purchases.slice(0, 5).map(p => {
                              const it = effectiveShopItems.find(s => s.id === p.itemId);
                              return (
                                <div key={p.id} className="atb-rec-row">
                                  <span>{it?.icon || '🛍'} {it ? it.name[lang] : p.itemId}</span>
                                  <code>{p.code}</code>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div style={{ fontSize: 12, color: '#94a3b8' }}>
                            {t('Hali do‘kondan xarid cheklari yo‘q.', 'Пока нет купонов из лавки.')}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })()}

        {/* TAB 4: DO'KON (REAL PRODUCT PHOTOS + @anvar_sn LIVE ADMIN SHOP MANAGER!) */}
        {tab === 'shop' && (
          <div className="hub-container narrow-hub">
            {isAdmin && (
              <div className="admin-shop-bar">
                <div className="admin-shop-bar-top">
                  <div className="admin-shop-id">
                    <span className="admin-crown-pill">
                      👑 {isSuperAdmin ? t('BOSH ADMIN', 'ГЛАВНЫЙ АДМИН') : 'ADMIN'}
                      {cleanTgUser ? ` @${cleanTgUser}` : ''} • ID: {numericTgId || SUPER_ADMIN_TG_ID}
                    </span>
                    <span className="admin-inf-pill">∞ {t('Cheksiz Bit', 'Безлимит Бит')}</span>
                  </div>
                  <span className={`admin-sync-tag ${shopSyncStatus}`}>
                    {shopSyncStatus === 'saving'
                      ? t('⏳ Saqlanmoqda...', '⏳ Сохранение...')
                      : shopSyncStatus === 'saved'
                        ? t('✓ Serverga saqlandi', '✓ Сохранено на сервере')
                        : shopSyncStatus === 'error'
                          ? t('⚠ Lokal saqlandi', '⚠ Локально')
                          : t('⚡ Global boshqaruv', '⚡ Глобальное управление')}
                  </span>
                </div>
                <div className="admin-shop-actions">
                  <button
                    type="button"
                    className={`admin-act-btn ${adminEditMode ? 'active' : ''}`}
                    onClick={() => {
                      playClick(save.settings.sound);
                      setAdminEditMode(v => !v);
                    }}
                  >
                    {adminEditMode
                      ? t('✅ Tahrirni yopish', '✅ Закрыть редактор')
                      : t('⚙️ Do‘konni tahrirlash', '⚙️ Редактировать лавку')}
                  </button>
                  <button type="button" className="admin-act-btn mint" onClick={openCreateShopItem}>
                    ➕ {t('Yangi mahsulot', 'Новый товар')}
                  </button>
                  <button
                    type="button"
                    className="admin-act-btn purple"
                    onClick={() => {
                      playClick(save.settings.sound);
                      setAdminManagerMsg(null);
                      setAdminManagerOpen(true);
                    }}
                  >
                    👥 {t(`Adminlar (${adminEntries.length})`, `Админы (${adminEntries.length})`)}
                  </button>
                  <button
                    type="button"
                    className="admin-act-btn ghost"
                    onClick={() => {
                      playClick(save.settings.sound);
                      void persistShopConfig(emptyShopConfig(), 'reset');
                      flashToast(t('🔄 Barcha narxlar standart holatga qaytarildi!', '🔄 Все цены сброшены по умолчанию!'));
                    }}
                  >
                    🔄 {t('Standart narxlar', 'Сбросить цены')}
                  </button>
                </div>
              </div>
            )}

            {!save.shopDuckDismissed && (
              <div className="duck-tip-card">
                <DuckPixelSvg />
                <div className="duck-tip-body">
                  <div className="duck-tip-title"># {t('o‘rdak maslahati', 'совет уточки')}</div>
                  <p>
                    {t(
                      'Bu yerda narxlar va qoldiqlar. Xarid — do‘kon peshtaxtasida: volontyor yoki o‘qituvchi QR kodingni skanerlab, bitlarni yechadi.',
                      'Здесь цены и остатки. Покупка на стойке лавки: волонтёр или преподаватель сканирует твой QR-код и списывает Биты.'
                    )}
                  </p>
                  <button
                    type="button"
                    className="btn-purple"
                    onClick={() => {
                      playClick(save.settings.sound);
                      setSave(prev => ({ ...prev, shopDuckDismissed: true }));
                    }}
                  >
                    {t('Tushunarli', 'Понятно')}
                  </button>
                </div>
              </div>
            )}

            <div className="auction-strip">
              <strong>{t('Urganch Davlat Universiteti Auksion · 17:45 · konferens-zal', 'Аукцион УрГУ · 17:45 · конференц-зал')}</strong>
              <span>{t('lotlar ↓', 'лоты ↓')}</span>
            </div>

            <div className="shop-helper-copy">
              <p>{t('Mahsulot yonidagi ☆ ni bos — u maqsadga aylanadi va qahramon ekranida qanchasi qolgani ko‘rinadi.', 'Нажми ☆ рядом с товаром — он станет целью на экране героя.')}</p>
              <p>{t('Mahsulotni bos — uning QR kodi va tezkor xarid oynasi ochiladi.', 'Нажми на товар — откроется его QR-код и мгновенная покупка.')}</p>
            </div>

            <div className="shop-tabs-row">
              <button type="button" className={`filter-pill ${shopTab === 'perks' ? 'active' : ''}`} onClick={() => { setShopTab('perks'); playClick(save.settings.sound); }}>
                # {t('Merch & Talaba Imtiyozlari', 'Мерч и Бонусы студента')}
              </button>
              <button type="button" className={`filter-pill ${shopTab === 'heroes' ? 'active' : ''}`} onClick={() => { setShopTab('heroes'); playClick(save.settings.sound); }}>
                ⚔️ {t(`Qahramonlar (${save.ownedHeroes.length}/${effectiveHeroes.length})`, `Герои (${save.ownedHeroes.length}/${effectiveHeroes.length})`)}
              </button>
            </div>

            {shopTab === 'perks' ? (
              <div className="shop-list-rows">
                {effectiveShopItems
                  .filter(item => !item.hidden || (isAdmin && adminEditMode))
                  .map(item => {
                    const canAfford = isAdmin || save.bits >= item.price;
                    const pinned = save.pinnedGoalItemId === item.id;
                    const missing = Math.max(0, item.price - save.bits);
                    return (
                      <div
                        key={item.id}
                        className={`shop-list-row ${pinned ? 'pinned' : ''} ${item.hidden ? 'is-hidden-item' : ''}`}
                        onClick={() => {
                          playClick(save.settings.sound);
                          if (isAdmin && adminEditMode) {
                            setShopEditor({ mode: 'edit', draft: { ...item, name: { ...item.name }, desc: { ...item.desc }, tag: { ...item.tag } } });
                          } else {
                            setQrShopItemId(item.id);
                          }
                        }}
                      >
                        <button
                          type="button"
                          className={`shop-star-btn ${pinned ? 'on' : ''}`}
                          aria-label="Pin goal"
                          onClick={e => {
                            e.stopPropagation();
                            playClick(save.settings.sound);
                            setSave(prev => ({
                              ...prev,
                              pinnedGoalItemId: prev.pinnedGoalItemId === item.id ? null : item.id,
                            }));
                            flashToast(
                              pinned
                                ? t('Maqsad olib tashlandi', 'Цель снята')
                                : t(`⭐ «${item.name.UZ}» maqsad qilib belgilandi!`, `⭐ «${item.name.RU}» выбран целью!`)
                            );
                          }}
                        >
                          {pinned ? '★' : '☆'}
                        </button>

                        <div className="shop-row-thumb has-photo">
                          {item.image ? (
                            <img src={item.image} alt={item.name[lang]} className="shop-row-img" loading="lazy" />
                          ) : (
                            <span>{item.icon}</span>
                          )}
                        </div>

                        <div className="shop-row-mid">
                          <strong>
                            {item.name[lang]}
                            {item.hidden && <em className="hidden-pill">{t('Yashirin', 'Скрыт')}</em>}
                          </strong>
                          <span>
                            {item.stock <= 10
                              ? t(`oxirgi ${item.stock} ta`, `осталось ${item.stock} шт`)
                              : t(`mavjud: ${item.stock}`, `в наличии: ${item.stock}`)}{' '}
                            · {item.tag[lang]}
                          </span>
                          {isAdmin && adminEditMode && (
                            <div className="admin-inline-ctrls" onClick={e => e.stopPropagation()}>
                              <button type="button" className="aic-btn" onClick={() => adminAdjustItemPrice(item, -5)}>-5</button>
                              <button type="button" className="aic-btn" onClick={() => adminAdjustItemPrice(item, -1)}>-1</button>
                              <button type="button" className="aic-btn" onClick={() => adminAdjustItemPrice(item, 1)}>+1</button>
                              <button type="button" className="aic-btn" onClick={() => adminAdjustItemPrice(item, 5)}>+5</button>
                              <button
                                type="button"
                                className="aic-btn edit"
                                onClick={() => {
                                  playClick(save.settings.sound);
                                  setShopEditor({
                                    mode: 'edit',
                                    draft: { ...item, name: { ...item.name }, desc: { ...item.desc }, tag: { ...item.tag } },
                                  });
                                }}
                              >
                                ✏️ {t('Tahrir', 'Изм.')}
                              </button>
                              <button
                                type="button"
                                className={`aic-btn ${item.hidden ? 'warn' : ''}`}
                                onClick={() => adminToggleHideItem(item)}
                                title={item.hidden ? t('Ko‘rsatish', 'Показать') : t('Yashirish', 'Скрыть')}
                              >
                                {item.hidden ? '👁' : '🙈'}
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="shop-row-right">
                          <div className="shop-row-price">🪙 {item.price}</div>
                          <small className={canAfford ? 'can-buy' : ''}>
                            {isAdmin
                              ? t('👑 ∞ olish →', '👑 ∞ взять →')
                              : canAfford
                                ? t('olish mumkin →', 'можно забрать →')
                                : t(`${missing} bit yetmaydi`, `не хватает ${missing} бит`)}
                          </small>
                        </div>
                      </div>
                    );
                  })}
              </div>
            ) : (
              <>
                <div className="hero-faction-tabs" style={{ marginBottom: 12 }}>
                  <button
                    type="button"
                    className={heroFactionTab === 'hero' ? 'active' : ''}
                    onClick={() => {
                      setHeroFactionTab('hero');
                      playClick(save.settings.sound);
                    }}
                  >
                    ⚔️ {t('Qahramonlar', 'Герои')} ({effectiveHeroes.filter(x => x.faction === 'hero').length})
                  </button>
                  <button
                    type="button"
                    className={heroFactionTab === 'villain' ? 'active crimson' : ''}
                    onClick={() => {
                      setHeroFactionTab('villain');
                      playClick(save.settings.sound);
                    }}
                  >
                    😈 {t('Yovuz qahramonlar', 'Тёмные герои')} ({effectiveHeroes.filter(x => x.faction === 'villain').length})
                  </button>
                </div>

                <div className="shop-grid">
                  {effectiveHeroes.filter(h => h.faction === heroFactionTab).map(h => {
                    const owned = save.ownedHeroes.includes(h.id);
                    const equipped = save.heroId === h.id;
                    const canAfford = isAdmin || save.bits >= h.priceBits;
                    const isVillain = h.faction === 'villain';
                    return (
                      <div key={h.id} className={`shop-card hero-shop-card ${equipped ? 'equipped' : ''} ${isVillain ? 'villain-shop-card' : ''}`}>
                        <div className="hero-shop-img-wrap">
                          <img
                            src={getHeroTierImage(h, heroTier)}
                            alt={h.name[lang]}
                          />
                          <span className="hero-tier-badge">ATK {h.baseAtk} • MANA {h.baseMana}</span>
                        </div>
                        <h3>{h.name[lang]}</h3>
                        <p>{h.perk[lang]}</p>
                        {isAdmin && adminEditMode && (
                          <div className="admin-hero-price-bar">
                            <button type="button" className="aic-btn" onClick={() => adminAdjustHeroPrice(h.id, h.priceBits, -5)}>-5</button>
                            <span>🪙 {h.priceBits}</span>
                            <button type="button" className="aic-btn" onClick={() => adminAdjustHeroPrice(h.id, h.priceBits, 5)}>+5</button>
                          </div>
                        )}
                        <div className="shop-card-foot">
                          <span className="bit-pill-sm">
                            {owned ? t('Ochilgan ✓', 'Открыт ✓') : `🪙 ${h.priceBits} ${t('Bit', 'Бит')}`}
                          </span>
                          <button
                            type="button"
                            className={equipped ? 'btn-ghost' : owned || canAfford ? 'play-mint-btn' : 'btn-ghost'}
                            disabled={equipped}
                            onClick={() => selectOrBuyHero(h.id)}
                          >
                            {equipped ? t('Faol ✓', 'Активен ✓') : owned ? t('Tanlash', 'Выбрать') : isAdmin ? t('👑 Ochish', '👑 Открыть') : t('Sotib olish', 'Купить')}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {save.purchases.length > 0 && (
              <>
                <div className="hub-section-head">
                  <span># {t('Mening kuponlarim (O‘qituvchiga ko‘rsating)', 'Мои купоны и чеки')}</span>
                </div>
                <div className="feed-list">
                  {save.purchases.map(p => {
                    const it = effectiveShopItems.find(s => s.id === p.itemId);
                    return (
                      <div key={p.id} className="feed-row">
                        <span className="feed-time">{p.at}</span>
                        {it?.image ? (
                          <img src={it.image} alt={it.name[lang]} className="coupon-mini-img" />
                        ) : (
                          <span>{it?.icon || '🛍'}</span>
                        )}
                        <strong>{it ? it.name[lang] : p.itemId}</strong>
                        <span className="feed-bit-badge" style={{ marginLeft: 'auto', color: '#38e89e' }}>
                          {t('Kupon:', 'Код:')} {p.code}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}
      </main>

      <nav className="hub-bottom-nav">
        <button type="button" className={tab === 'hero' ? 'active' : ''} onClick={() => { setTab('hero'); playClick(save.settings.sound); }}>
          <span className="nav-ic">👾</span><span>{t('Qahramon', 'Герой')}</span>
        </button>
        <button type="button" className={tab === 'quests' ? 'active' : ''} onClick={() => { setTab('quests'); playClick(save.settings.sound); }}>
          <span className="nav-ic">📋</span><span>{t('Topshiriqlar', 'Задания')}</span>
        </button>
        <button type="button" className={tab === 'qr' ? 'active' : ''} onClick={() => { setTab('qr'); playClick(save.settings.sound); }}>
          <span className="nav-ic">⊞</span><span>QR</span>
        </button>
        <button type="button" className={tab === 'shop' ? 'active' : ''} onClick={() => { setTab('shop'); playClick(save.settings.sound); }}>
          <span className="nav-ic">🛍</span><span>{t("Do'kon", 'Лавка')}</span>
        </button>
      </nav>

      {/* HERO SELECTOR, BUY & EVOLUTION MODAL (heroes/ — Screenshots #2 & #3!) */}
      {heroModalOpen && (() => {
        const previewHero = effectiveHeroes.find(h => h.id === previewHeroId) || hero;
        const pOwned = save.ownedHeroes.includes(previewHero.id);
        const pSelected = previewHero.id === save.heroId;
        return (
          <div className="modal-backdrop" onClick={() => setHeroModalOpen(false)}>
            <div className="heroes-modal evo" onClick={e => e.stopPropagation()}>
              <div className="heroes-modal-bar">
                <div className="mac-dots">
                  <span className="dot red" /><span className="dot yellow" /><span className="dot green" />
                </div>
                <span className="heroes-path">heroes/ • {isAdmin ? '👑 ∞' : `🪙 ${save.bits}`} {t('Bit', 'Бит')}</span>
                <button type="button" className="heroes-close" onClick={() => setHeroModalOpen(false)}>×</button>
              </div>
              <div className="heroes-modal-body">
                <h2>{t('Qahramoningni tanla', 'Выбери своего героя')}</h2>
                <p>
                  {t(
                    'Bular IT Fighters jangchilari. Qahramon darajang bilan birga o‘sadi va 2- hamda 3-darajada qiyofasini kuchaytiradi!',
                    'Это бойцы IT Fighters. Герой растёт вместе с твоим уровнем и усиливает свой облик на 2 и 3 уровне!'
                  )}
                </p>

                <div className="hero-faction-tabs">
                  <button
                    type="button"
                    className={heroFactionTab === 'hero' ? 'active' : ''}
                    onClick={() => {
                      setHeroFactionTab('hero');
                      const firstLight = HEROES.find(x => x.faction === 'hero');
                      if (firstLight) setPreviewHeroId(firstLight.id);
                      playClick(save.settings.sound);
                    }}
                  >
                    ⚔️ {t('Qahramonlar (LVL 3)', 'Герои (LVL 3)')}
                  </button>
                  <button
                    type="button"
                    className={heroFactionTab === 'villain' ? 'active crimson' : ''}
                    onClick={() => {
                      setHeroFactionTab('villain');
                      const firstDark = HEROES.find(x => x.faction === 'villain');
                      if (firstDark) setPreviewHeroId(firstDark.id);
                      playClick(save.settings.sound);
                    }}
                  >
                    😈 {t('Yovuz qahramonlar', 'Тёмные боссы')}
                  </button>
                </div>

                <div className={`heroes-grid transparent-grid ${heroFactionTab === 'villain' ? 'villain-grid' : ''}`}>
                  {effectiveHeroes.filter(h => h.faction === heroFactionTab).map(h => {
                    const owned = save.ownedHeroes.includes(h.id);
                    const isPreview = h.id === previewHero.id;
                    const isVillain = h.faction === 'villain';
                    return (
                      <button
                        key={h.id}
                        type="button"
                        className={`hero-pick-card clean-sprite ${isVillain ? 'anime-villain-tile' : ''} ${isPreview ? 'selected' : ''} ${!owned ? 'purchasable' : ''}`}
                        onClick={() => {
                          setPreviewHeroId(h.id);
                          playClick(save.settings.sound);
                        }}
                      >
                        {!owned && <span className="hero-price-pill">🔒 {h.priceBits}</span>}
                        <img
                          src={h.image}
                          alt={h.name[lang]}
                          className={`hero-clean-img ${!owned ? 'dim-img' : ''}`}
                        />
                        <div className="hero-pick-label">{h.name[lang]}</div>
                      </button>
                    );
                  })}
                </div>

                {/* # U qanday o'sadi — LVL 1 -> LVL 2 -> LVL 3 Evolution Showcase */}
                <div className={`hero-evo-panel ${previewHero.faction === 'villain' ? 'villain-evo' : ''}`}>
                  <div className="hero-evo-head">
                    <strong>{previewHero.name[lang].toUpperCase()}</strong>
                    <span>--class {previewHero.weaponTag[lang].toLowerCase()}</span>
                  </div>
                  <div className="hero-evo-kicker">
                    # {previewHero.faction === 'villain' ? t('Qorong‘u Evolyutsiya (LVL 1 → LVL 3)', 'Тёмная Эволюция (LVL 1 → LVL 3)') : t('U qanday o‘sadi (LVL 1 → LVL 3)', 'Как он растёт (LVL 1 → LVL 3)')}
                  </div>

                  <div className="hero-evo-stages">
                    <div className="evo-stage">
                      <img
                        src={previewHero.image}
                        alt="LVL 1"
                        className="evo-sprite real-lvl0"
                      />
                      <span>LVL 1</span>
                    </div>
                    <span className="evo-arrow">→</span>
                    <div className="evo-stage">
                      <img
                        src={previewHero.imageLvl2}
                        alt="LVL 2"
                        className="evo-sprite real-lvl2"
                      />
                      <span>LVL 2</span>
                    </div>
                    <span className="evo-arrow">→</span>
                    <div className="evo-stage">
                      <img
                        src={previewHero.imageLvl3}
                        alt="LVL 3"
                        className="evo-sprite real-lvl3"
                      />
                      <span className="lvl3-txt red">LVL 3</span>
                    </div>
                  </div>

                  <div className="hero-evo-perk">
                    ⚔ ATK {previewHero.baseAtk} • ✨ MANA {previewHero.baseMana} • {previewHero.perk[lang]}
                  </div>

                  <button
                    type="button"
                    className="hero-evo-cta"
                    onClick={() => selectOrBuyHero(previewHero.id)}
                  >
                    {pSelected
                      ? t('Faol qahramon ✓', 'Активный герой ✓')
                      : pOwned
                        ? t('Tanlash', 'Выбрать')
                        : t(`Sotib olish — 🪙 ${previewHero.priceBits} Bit`, `Купить за 🪙 ${previewHero.priceBits} Бит`)}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 🏆 Urganch Davlat Universiteti TOP-20 LEADERBOARD MODAL */}
      {leaderboardOpen && (
        <div className="modal-backdrop" onClick={() => setLeaderboardOpen(false)}>
          <div className="heroes-modal lb-modal" onClick={e => e.stopPropagation()}>
            <div className="heroes-modal-bar">
              <div className="mac-dots">
                <span className="dot red" /><span className="dot yellow" /><span className="dot green" />
              </div>
              <span className="heroes-path">🏆 {t('Urganch Davlat Universiteti · Sun’iy Intellekt Laboratoriyasi — TOP-20 Reyting', 'УрГУ · Лаборатория ИИ — ТОП-20 Рейтинг')}</span>
              <button type="button" className="heroes-close" onClick={() => setLeaderboardOpen(false)}>×</button>
            </div>
            <div className="heroes-modal-body">
              <div className="lb-my-banner">
                <span>
                  {t('Sizning joriy o‘rningiz:', 'Ваше текущее место:')} <strong>#{myRank}</strong>
                  <em style={{ marginLeft: 8, fontSize: 11, fontStyle: 'normal', color: dbConnected ? '#42f0a0' : '#94a3b8' }}>
                    {dbConnected ? t('● Real DB', '● Реальная БД') : t('● Jonli reyting', '● Живой рейтинг')}
                  </em>
                </span>
                <span className="mint-txt">{heroXpTotal} XP • {isAdmin ? '👑 ∞' : `🪙 ${save.bits}`} {t('Bit', 'Бит')}</span>
              </div>

              <div className="lb-list">
                {rankedLeaderboard.map((entry, idx) => {
                  const hDef = HEROES.find(h => h.id === entry.heroId) || HEROES[0];
                  const eTier: 1 | 2 | 3 = entry.lvl >= 3 ? 3 : entry.lvl >= 2 ? 2 : 1;
                  const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
                  return (
                    <div key={entry.id} className={`lb-row ${entry.isMe ? 'me' : ''}`}>
                      <span className="lb-rank">{medal}</span>
                      <span className="lb-av">
                        <img src={getHeroTierImage(hDef, eTier)} alt={entry.name} />
                      </span>
                      <div className="lb-info">
                        <strong>
                          {entry.name} {entry.isMe && <em className="lb-me-tag">{t('SIZ', 'ВЫ')}</em>}
                        </strong>
                        <span>{entry.group[lang]} • LVL {entry.lvl.toFixed(1)}</span>
                      </div>
                      <div className="lb-score">
                        <strong>{entry.xp} XP</strong>
                        <small>🪙 {entry.bits}</small>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SHOP ITEM QR & PURCHASE MODAL (Real Product Photo + QR + Admin ∞!) */}
      {qrShopItemId && (() => {
        const it = effectiveShopItems.find(s => s.id === qrShopItemId);
        if (!it) return null;
        const canAfford = isAdmin || save.bits >= it.price;
        return (
          <div className="modal-backdrop" onClick={() => setQrShopItemId(null)}>
            <div className="chat-modal" style={{ maxWidth: 468 }} onClick={e => e.stopPropagation()}>
              <div className="os-window-head">
                <div className="os-window-title">{it.name[lang]}</div>
                <button type="button" className="os-window-close" onClick={() => setQrShopItemId(null)}>×</button>
              </div>
              <div className="chat-body" style={{ alignItems: 'center', textAlign: 'center' }}>
                <div className="shop-modal-hero-row">
                  {it.image ? (
                    <img src={it.image} alt={it.name[lang]} className="shop-modal-img" />
                  ) : (
                    <div className="shop-modal-emoji">{it.icon}</div>
                  )}
                  <div className="qr-frame" style={{ padding: 10 }}>
                    <QrCodeSvg value={`URDU-SHOP:${it.id}:${save.settings.playerName}:${save.sessionId.slice(0, 8)}`} size={136} />
                  </div>
                </div>
                <p style={{ margin: 0, fontSize: 13, color: '#cbd5e1', lineHeight: 1.45 }}>{it.desc[lang]}</p>
                <div style={{ fontSize: 14, fontWeight: 800, color: '#fde047' }}>
                  🪙 {it.price} {t('Bit', 'Бит')} • {t('Balansingiz:', 'Ваш баланс:')}{' '}
                  {isAdmin ? t('👑 ∞ (Admin)', '👑 ∞ (Админ)') : save.bits}
                </div>
              </div>
              <div className="chat-foot" style={{ gap: 8, flexWrap: 'wrap' }}>
                {isAdmin && (
                  <button
                    type="button"
                    className="btn-ghost"
                    style={{ marginRight: 'auto', whiteSpace: 'nowrap', padding: '9px 12px' }}
                    onClick={() => {
                      setQrShopItemId(null);
                      setShopEditor({
                        mode: 'edit',
                        draft: { ...it, name: { ...it.name }, desc: { ...it.desc }, tag: { ...it.tag } },
                      });
                    }}
                  >
                    ✏️ {t('Tahrirlash', 'Изм.')}
                  </button>
                )}
                <button type="button" className="btn-ghost" style={{ whiteSpace: 'nowrap' }} onClick={() => setQrShopItemId(null)}>{t('Yopish', 'Закрыть')}</button>
                <button
                  type="button"
                  className={canAfford ? 'btn-mint' : 'btn-ghost'}
                  style={{ whiteSpace: 'nowrap' }}
                  onClick={() => {
                    buyShopItem(it.id);
                    if (canAfford) setQrShopItemId(null);
                  }}
                >
                  {isAdmin
                    ? t('👑 Test xarid (∞)', '👑 Тест-покупка (∞)')
                    : canAfford
                      ? t(`Xarid qilish (${it.price} 🪙)`, `Купить (${it.price} 🪙)`)
                      : t(`Yana ${it.price - save.bits} bit kerak`, `Нужно ещё ${it.price - save.bits} бит`)}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 👑 ADMIN (@anvar_sn) LIVE SHOP ITEM EDITOR / CREATOR MODAL */}
      {isAdmin && shopEditor && (
        <div className="modal-backdrop" onClick={() => setShopEditor(null)}>
          <div className="heroes-modal admin-edit-modal" onClick={e => e.stopPropagation()}>
            <div className="heroes-modal-bar">
              <div className="mac-dots">
                <span className="dot red" /><span className="dot yellow" /><span className="dot green" />
              </div>
              <span className="heroes-path">
                👑 {shopEditor.mode === 'create' ? t('Yangi mahsulot qo‘shish', 'Новый товар в лавку') : t('Mahsulotni tahrirlash', 'Редактор товара')}
              </span>
              <button type="button" className="heroes-close" onClick={() => setShopEditor(null)}>×</button>
            </div>

            <div className="heroes-modal-body admin-edit-body">
              <div className="admin-edit-preview-row">
                <div className="admin-edit-thumb">
                  {shopEditor.draft.image ? (
                    <img src={shopEditor.draft.image} alt="preview" />
                  ) : (
                    <span>{shopEditor.draft.icon || '🎁'}</span>
                  )}
                </div>
                <div className="admin-edit-url-col">
                  <label>{t('Mahsulot rasmi (URL yoki pastdan tanlang)', 'Фото товара (URL или выберите ниже)')}</label>
                  <input
                    className="onb-input"
                    value={shopEditor.draft.image || ''}
                    placeholder="/assets/shop/shop-esp32.jpg yoki https://..."
                    onChange={e =>
                      setShopEditor(prev => (prev ? { ...prev, draft: { ...prev.draft, image: e.target.value } } : null))
                    }
                  />
                </div>
              </div>

              <div className="preset-img-strip">
                {SHOP_PRESET_IMAGES.map(preset => (
                  <button
                    key={preset.url}
                    type="button"
                    className={`preset-img-btn ${shopEditor.draft.image === preset.url ? 'active' : ''}`}
                    onClick={() =>
                      setShopEditor(prev => (prev ? { ...prev, draft: { ...prev.draft, image: preset.url } } : null))
                    }
                    title={preset.label}
                  >
                    <img src={preset.url} alt={preset.label} />
                    <span>{preset.label}</span>
                  </button>
                ))}
              </div>

              <div className="admin-edit-grid">
                <div className="aeg-field">
                  <label>{t('Nomi (O‘zbekcha)', 'Название (Узб)')}</label>
                  <input
                    className="onb-input"
                    value={shopEditor.draft.name.UZ}
                    onChange={e =>
                      setShopEditor(prev =>
                        prev ? { ...prev, draft: { ...prev.draft, name: { ...prev.draft.name, UZ: e.target.value } } } : null
                      )
                    }
                  />
                </div>
                <div className="aeg-field">
                  <label>{t('Nomi (Ruscha)', 'Название (Рус)')}</label>
                  <input
                    className="onb-input"
                    value={shopEditor.draft.name.RU}
                    onChange={e =>
                      setShopEditor(prev =>
                        prev ? { ...prev, draft: { ...prev.draft, name: { ...prev.draft.name, RU: e.target.value } } } : null
                      )
                    }
                  />
                </div>
                <div className="aeg-field">
                  <label>🪙 {t('Narxi (Bit)', 'Цена (Бит)')}</label>
                  <input
                    type="number"
                    min={0}
                    max={99999}
                    className="onb-input"
                    value={shopEditor.draft.price}
                    onChange={e =>
                      setShopEditor(prev =>
                        prev ? { ...prev, draft: { ...prev.draft, price: Math.max(0, Number(e.target.value) || 0) } } : null
                      )
                    }
                  />
                </div>
                <div className="aeg-field">
                  <label>📦 {t('Qoldiq (dona)', 'Остаток (шт)')}</label>
                  <input
                    type="number"
                    min={0}
                    max={9999}
                    className="onb-input"
                    value={shopEditor.draft.stock}
                    onChange={e =>
                      setShopEditor(prev =>
                        prev ? { ...prev, draft: { ...prev.draft, stock: Math.max(0, Number(e.target.value) || 0) } } : null
                      )
                    }
                  />
                </div>
                <div className="aeg-field">
                  <label>{t('Kategoriya', 'Категория')}</label>
                  <select
                    className="onb-input"
                    value={shopEditor.draft.category}
                    onChange={e =>
                      setShopEditor(prev =>
                        prev
                          ? { ...prev, draft: { ...prev.draft, category: e.target.value as ShopItem['category'] } }
                          : null
                      )
                    }
                  >
                    <option value="merch">{t('Merch (Buyum)', 'Мерч')}</option>
                    <option value="student_perks">{t('Talaba Imtiyozi / Lab', 'Бонус студента / Лаб')}</option>
                    <option value="skins">{t('Skin / Effekt', 'Скин / Эффект')}</option>
                  </select>
                </div>
                <div className="aeg-field">
                  <label>{t('Teg / Yorliq (UZ)', 'Тег (Узб)')}</label>
                  <input
                    className="onb-input"
                    value={shopEditor.draft.tag.UZ}
                    onChange={e =>
                      setShopEditor(prev =>
                        prev
                          ? {
                              ...prev,
                              draft: {
                                ...prev.draft,
                                tag: { UZ: e.target.value, RU: prev.draft.tag.RU || e.target.value },
                              },
                            }
                          : null
                      )
                    }
                  />
                </div>
                <div className="aeg-field full">
                  <label>{t('Tavsif (O‘zbekcha)', 'Описание (Узб)')}</label>
                  <input
                    className="onb-input"
                    value={shopEditor.draft.desc.UZ}
                    onChange={e =>
                      setShopEditor(prev =>
                        prev ? { ...prev, draft: { ...prev.draft, desc: { ...prev.draft.desc, UZ: e.target.value } } } : null
                      )
                    }
                  />
                </div>
                <div className="aeg-field full">
                  <label>{t('Tavsif (Ruscha)', 'Описание (Рус)')}</label>
                  <input
                    className="onb-input"
                    value={shopEditor.draft.desc.RU}
                    onChange={e =>
                      setShopEditor(prev =>
                        prev ? { ...prev, draft: { ...prev.draft, desc: { ...prev.draft.desc, RU: e.target.value } } } : null
                      )
                    }
                  />
                </div>
              </div>

              <label className="admin-hide-check">
                <input
                  type="checkbox"
                  checked={Boolean(shopEditor.draft.hidden)}
                  onChange={e =>
                    setShopEditor(prev =>
                      prev ? { ...prev, draft: { ...prev.draft, hidden: e.target.checked } } : null
                    )
                  }
                />
                <span>{t('Talabalardan vaqtincha yashirish (sotuvdan olish)', 'Временно скрыть от студентов')}</span>
              </label>

              <div className="admin-edit-foot">
                {shopEditor.mode === 'edit' && (
                  <button type="button" className="btn-danger-sm" onClick={deleteOrResetEditorItem}>
                    {shopEditor.draft.isCustom ? t('🗑 O‘chirish', '🗑 Удалить') : t('↺ Asliga qaytarish', '↺ Сбросить')}
                  </button>
                )}
                <div style={{ display: 'flex', gap: 8, marginLeft: 'auto' }}>
                  <button type="button" className="btn-ghost" onClick={() => setShopEditor(null)}>
                    {t('Bekor qilish', 'Отмена')}
                  </button>
                  <button type="button" className="btn-mint" onClick={saveShopEditorDraft}>
                    💾 {t('Saqlash', 'Сохранить')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 👑 ADMIN ROLE MANAGER MODAL (Assign / Remove Admins by Telegram ID!) */}
      {isAdmin && adminManagerOpen && (
        <div className="modal-backdrop" onClick={() => setAdminManagerOpen(false)}>
          <div className="heroes-modal admin-edit-modal" onClick={e => e.stopPropagation()}>
            <div className="heroes-modal-bar">
              <div className="mac-dots">
                <span className="dot red" /><span className="dot yellow" /><span className="dot green" />
              </div>
              <span className="heroes-path">
                👥 {t('Adminlarni tayinlash (Telegram ID)', 'Управление админами (Telegram ID)')}
              </span>
              <button type="button" className="heroes-close" onClick={() => setAdminManagerOpen(false)}>×</button>
            </div>

            <div className="heroes-modal-body admin-edit-body">
              <div className="admin-id-hint-box">
                <div>
                  <strong>👑 {t('Bosh Admin ID:', 'Главный Админ ID:')}</strong> <code>{SUPER_ADMIN_TG_ID}</code> (@anvar_sn)
                </div>
                <p>
                  {t(
                    'Yangi admin tayinlash uchun uning Telegram ID raqamini kiriting (botda /id buyrug‘ini yozsa chiqadi). Tayinlangan admin avtomatik ∞ cheksiz Bit va Do‘konni boshqarish huquqini oladi!',
                    'Чтобы назначить нового админа, введите его Telegram ID (можно узнать командой /id в боте). Назначенный админ автоматически получает ∞ Бит и управление Лавкой!'
                  )}
                </p>
              </div>

              <div className="admin-add-box">
                <div className="admin-edit-grid">
                  <div className="aeg-field">
                    <label>🆔 {t('Telegram ID (raqam) *', 'Telegram ID (число) *')}</label>
                    <input
                      className="onb-input"
                      inputMode="numeric"
                      placeholder="masalan: 543219876"
                      value={newAdminTgId}
                      onChange={e => setNewAdminTgId(e.target.value.replace(/[^\d]/g, ''))}
                      onKeyDown={e => e.key === 'Enter' && void handleAddAdminById()}
                    />
                  </div>
                  <div className="aeg-field">
                    <label>@ {t('Username (ixtiyoriy)', 'Username (необяз.)')}</label>
                    <input
                      className="onb-input"
                      placeholder="username"
                      value={newAdminUsername}
                      onChange={e => setNewAdminUsername(e.target.value)}
                    />
                  </div>
                  <div className="aeg-field full">
                    <label>👤 {t('Ism / Lavozim (ixtiyoriy)', 'Имя / Роль (необяз.)')}</label>
                    <input
                      className="onb-input"
                      placeholder={t('Masalan: Alisher — O‘qituvchi / Volontyor', 'Например: Алишер — Преподаватель')}
                      value={newAdminLabel}
                      onChange={e => setNewAdminLabel(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && void handleAddAdminById()}
                    />
                  </div>
                </div>
                <button type="button" className="btn-mint" style={{ width: '100%' }} onClick={() => void handleAddAdminById()}>
                  ➕ {t('Telegram ID orqali Admin tayinlash', 'Назначить админом по Telegram ID')}
                </button>
                {adminManagerMsg && (
                  <div className={`promo-msg ${adminManagerMsg.ok ? 'ok' : 'bad'}`}>{adminManagerMsg.text}</div>
                )}
              </div>

              <div className="hub-section-head" style={{ marginTop: 4 }}>
                <span># {t(`Faol adminlar (${adminEntries.length})`, `Активные админы (${adminEntries.length})`)}</span>
                <span className="hub-section-sub">∞ Bit + Do‘kon</span>
              </div>

              <div className="admin-roster-list">
                {adminEntries.map(entry => {
                  const isOwner = entry.role === 'super' || entry.tgId === SUPER_ADMIN_TG_ID;
                  return (
                    <div key={entry.tgId} className={`admin-roster-row ${isOwner ? 'super' : ''}`}>
                      <span className="ar-icon">{isOwner ? '👑' : '🛡'}</span>
                      <div className="ar-info">
                        <div className="ar-top">
                          <code>ID: {entry.tgId}</code>
                          {entry.username && <span className="ar-user">@{entry.username}</span>}
                        </div>
                        <small>{entry.label || (isOwner ? 'Anvarbek (Bosh Admin)' : 'Urganch Davlat Universiteti Admin')}</small>
                      </div>
                      {isOwner ? (
                        <span className="ar-super-lock">🔒 {t('Bosh Admin', 'Владелец')}</span>
                      ) : (
                        <button
                          type="button"
                          className="btn-danger-sm"
                          style={{ padding: '5px 10px', fontSize: 11.5 }}
                          onClick={() => void handleRemoveAdminById(entry.tgId)}
                        >
                          🗑 {t('Olib tashlash', 'Убрать')}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* `man release` — FULL HELP, LANGUAGE SWITCHER, FAQ ACCORDION & REPLAYS (Screenshots #9 & #10!) */}
      {storyModalOpen && (() => {
        const screenDesc =
          tab === 'hero'
            ? t(
                'Qahramon — sening profiling. Tepada umumiy yig‘ish, qahramon, daraja va sandiq. Pastda — kampus lentasi, xususiyatlar (HP/ATK/DEF/MANA/CHA), sirli kod, kartochka, bashorat va jurnal.',
                'Герой — твой профиль. Сверху сборка, уровень и сундук. Ниже — лента кампуса, характеристики (HP/ATK/DEF/MANA/CHA), секретный код, карточка, предсказания и журнал.'
              )
            : tab === 'quests'
              ? t(
                  'Topshiriqlar — bu yerda 3 ta asosiy cheksiz o‘yin (IT Fighters 1v1, 60s Type Fight, AI Lab 3D ∞) hamda kampus chellenjlari joylashgan.',
                  'Задания — здесь 3 бесконечные игры (IT Fighters 1v1, 60с Type Fight, AI Lab 3D ∞) и челленджи кампуса.'
                )
              : tab === 'qr'
                ? t(
                    'QR — sening har 30 soniyada yangilanuvchi shaxsiy talaba pasporting va 6 xonali zaxira koding.',
                    'QR — твой личный паспорт студента с автообновлением каждые 30 секунд и 6-значным кодом.'
                  )
                : t(
                    'Do‘kon — Bitlarni Urganch Davlat Universiteti merch, +1 Lab bonus ball, deadline uzaytirish va yangi qahramonlarga almashtirish joyi.',
                    'Лавка — обменивай Биты на мерч УрГУ, +1 бонус-балл на лабах, продление дедлайна и новых героев.'
                  );

        const faqs: Array<{ q: { UZ: string; RU: string }; a: { UZ: string; RU: string } }> = [
          {
            q: { UZ: 'Topshirig‘im hisobga olinmadi', RU: 'Задание не засчиталось' },
            a: {
              UZ: 'Zona o‘qituvchisi yoki volontyoriga borib QR kodingni yana ko‘rsat. Yoki Topshiriqlar ro‘yxatida tayyor tugmani bosib Bitlarni ol.',
              RU: 'Покажи QR-код волонтёру ещё раз или нажми кнопку «Забрать» напротив готового задания.',
            },
          },
          {
            q: { UZ: 'QR skanerlanmayapti', RU: 'QR не сканируется' },
            a: {
              UZ: 'Ekran yorqinligini oshir va telefonni tekis tut. Yordam bermasa — QR ostidagi 6 ta raqamni aytib ber.',
              RU: 'Увеличь яркость экрана. Если не помогает — продиктуй 6-значный код под QR.',
            },
          },
          {
            q: { UZ: 'Qahramon darajasi va Qizil LVL 3 nima?', RU: 'Что даёт уровень героя и Красный LVL 3?' },
            a: {
              UZ: 'Hamma 0-darajadan boshlaydi. Topshiriqlar darajani 1, 2 va 3 ga oshiradi: har daraja +10% xususiyat va 3-darajada Qizil afsonaviy qiyofa ochadi!',
              RU: 'Все начинают с 0 уровня. Задания повышают уровень до 1, 2 и 3: +10% ко всем статам и Красный легендарный облик на LVL 3!',
            },
          },
          {
            q: { UZ: 'Bitlarni do‘stimga berishim mumkinmi?', RU: 'Можно передать Биты другу?' },
            a: {
              UZ: 'Yo‘q, Bitlar qahramonga bog‘langan. Lekin «Do‘stni taklif qilish» orqali ikkalangiz ham +5 Bit bonus olasiz!',
              RU: 'Нет, Биты привязаны к профилю. Но через «Пригласить друга» вы оба получите по +5 Бит!',
            },
          },
          {
            q: { UZ: 'Men o‘qituvchi / adminman. Boshqaruv qayerda?', RU: 'Я преподаватель / админ. Где управление?' },
            a: {
              UZ: 'Telegram admin akkaunti (@anvar_sn) bilan kirilganda cheksiz Bit (∞) va Do‘konni jonli tahrirlash paneli avtomatik ochiladi. «QR» bo‘limida esa o‘qituvchi chek auditi mavjud.',
              RU: 'При входе с Telegram-аккаунта админа (@anvar_sn) автоматически открывается безлимит Бит (∞) и живой редактор лавки. Во вкладке «QR» доступен аудит купонов.',
            },
          },
        ];

        return (
          <div className="modal-backdrop" onClick={() => setStoryModalOpen(false)}>
            <div className="heroes-modal man-modal" onClick={e => e.stopPropagation()}>
              <div className="heroes-modal-bar">
                <div className="mac-dots">
                  <span className="dot red" /><span className="dot yellow" /><span className="dot green" />
                </div>
                <span className="heroes-path">man release</span>
                <button type="button" className="heroes-close" onClick={() => setStoryModalOpen(false)}>×</button>
              </div>

              <div className="heroes-modal-body">
                <h2 style={{ marginTop: 0 }}>{t('Yordam', 'Помощь')}</h2>

                {/* Language Switcher Cards (Screenshot #9!) */}
                <div className="man-lang-grid">
                  <button
                    type="button"
                    className={`man-lang-card ${lang === 'RU' ? 'active' : ''}`}
                    onClick={() => {
                      setSave(p => ({ ...p, settings: { ...p.settings, lang: 'RU' } }));
                      playClick(save.settings.sound);
                    }}
                  >
                    <strong>Русский</strong>
                    <span>полный интерфейс</span>
                  </button>
                  <button
                    type="button"
                    className={`man-lang-card ${lang === 'UZ' ? 'active' : ''}`}
                    onClick={() => {
                      setSave(p => ({ ...p, settings: { ...p.settings, lang: 'UZ' } }));
                      playClick(save.settings.sound);
                    }}
                  >
                    <strong>O‘zbekcha</strong>
                    <span>lotin: o‘ g‘ sh ch</span>
                  </button>
                </div>

                <div className="man-sec-kicker"># {t('Shu ekran haqida', 'Об этом экране')}</div>
                <p className="man-desc">{screenDesc}</p>

                <div className="man-sec-kicker"># {t('Ko‘p beriladigan savollar', 'Частые вопросы')}</div>
                <div className="man-faq-list">
                  {faqs.map((item, idx) => {
                    const open = faqOpenIdx === idx;
                    return (
                      <div key={idx} className={`man-faq-item ${open ? 'open' : ''}`}>
                        <button
                          type="button"
                          className="man-faq-q"
                          onClick={() => {
                            setFaqOpenIdx(open ? null : idx);
                            playClick(save.settings.sound);
                          }}
                        >
                          <span>{item.q[lang]}</span>
                          <span className="mint-txt">{open ? '−' : '+'}</span>
                        </button>
                        {open && <p className="man-faq-a">{item.a[lang]}</p>}
                      </div>
                    );
                  })}
                </div>

                {/* 3 Full-Width Replay Action Buttons (Screenshot #10!) */}
                <div className="man-action-btns">
                  <button
                    type="button"
                    className="man-act-btn"
                    onClick={() => {
                      setStoryModalOpen(false);
                      setShowIntroGate(true);
                    }}
                  >
                    🎬 {t('«99,9 %» syujetini ko‘rish', 'Посмотреть сюжет «99,9 %»')}
                  </button>
                  <button
                    type="button"
                    className="man-act-btn"
                    onClick={() => {
                      setStoryModalOpen(false);
                      setTab('hero');
                      setTourStep(1);
                      playClick(save.settings.sound);
                    }}
                  >
                    🧭 {t('Ilovada nima qayerdaligini ko‘rsatish', 'Показать, что где находится')}
                  </button>
                  <button
                    type="button"
                    className="man-act-btn"
                    onClick={() => {
                      setStoryModalOpen(false);
                      setOnboardStartStep(1);
                      setSave(prev => ({ ...prev, onboarded: false }));
                    }}
                  >
                    ↻ {t('O‘rganishni qaytadan boshlash', 'Пройти обучение заново')}
                  </button>
                </div>

                <div className="man-brand-foot">
                  <img src="/assets/urdu-logo-light.png" alt="Urganch Davlat Universiteti 1935" style={{ height: 32, objectFit: 'contain' }} />
                  <span>{t('release 3.0 · Urganch Davlat Universiteti · Sun’iy Intellekt Laboratoriyasi · v3.0', 'release 3.0 · Ургенчский госуниверситет · Лаборатория ИИ · v3.0')}</span>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 6-STEP INTERACTIVE GUIDED SPOTLIGHT TOUR (EXACT MATCH TO SCREENSHOT #8!) */}
      {tourStep !== null && (() => {
        const steps: Array<{ targetTab?: HubTab; text: { UZ: string; RU: string } }> = [
          {
            targetTab: 'hero',
            text: {
              UZ: 'Qahramon: profiling, darajang (LVL 0 → Qizil LVL 3), 5 ta RPG xususiyat, sirli kod va kunlik bashoratlar shu yerda!',
              RU: 'Герой: твой профиль, эволюция (LVL 0 → Красный LVL 3), 5 характеристик, секретный код и предсказания!',
            },
          },
          {
            targetTab: 'quests',
            text: {
              UZ: 'Topshiriqlar: IT Fighters (1v1 Do‘st bilan!), 60s Type Fight va cheksiz 3D Robot Laboratoriyasi shu bo‘limda!',
              RU: 'Задания: IT Fighters (1v1 с другом!), 60с Type Fight и бесконечная 3D Робот-лаборатория здесь!',
            },
          },
          {
            targetTab: 'qr',
            text: {
              UZ: 'QR: har 30 soniyada yangilanadigan talaba pasporting va 6 xonali zaxira koding — o‘qituvchi yoki do‘konda ko‘rsat!',
              RU: 'QR: твой паспорт студента с автообновлением каждые 30 секунд и 6-значным кодом!',
            },
          },
          {
            targetTab: 'shop',
            text: {
              UZ: 'Do‘kon: yig‘ilgan Bitlarga Urganch Davlat Universiteti merch, +1 Lab bonus ball va elita qahramonlarni ol! ☆ bosib maqsad belgilash mumkin.',
              RU: 'Лавка: обменивай Биты на мерч УрГУ, +1 бонус-балл и элитных героев! Жми ☆, чтобы поставить цель.',
            },
          },
          {
            text: {
              UZ: 'Yuqori panelda 🏆 TOP-20 reytinging, darajang, Bitlaring, dasturlash tili (Python/JS/C++/Java/SQL) va ovoz tugmasi bor!',
              RU: 'В верхней панели — 🏆 ТОП-20 рейтинг, уровень, Биты, язык кода и звук!',
            },
          },
          {
            text: {
              UZ: 'Savol tug‘ilsa yuqori o‘ngdagi «?» tugmasini bos — u yerda to‘liq Yordam, FAQ va 99,9% intro videosi bor!',
              RU: 'Если возникнут вопросы — жми «?» справа сверху: там полная Помощь, FAQ и интро «99,9 %»!',
            },
          },
        ];
        const cur = steps[tourStep - 1];
        return (
          <div className="tour-overlay" onClick={() => setTourStep(null)}>
            <div className="tour-popover" onClick={e => e.stopPropagation()}>
              <div className="tour-step-tag">{tourStep} / 6</div>
              <p>{cur.text[lang]}</p>
              <div className="tour-actions">
                <button type="button" className="tour-skip" onClick={() => setTourStep(null)}>
                  {t('O‘tkazib yuborish', 'Пропустить')}
                </button>
                <button
                  type="button"
                  className="play-mint-btn"
                  onClick={() => {
                    playClick(save.settings.sound);
                    if (tourStep >= 6) {
                      setTourStep(null);
                    } else {
                      const nextStep = tourStep + 1;
                      const nextTarget = steps[nextStep - 1]?.targetTab;
                      if (nextTarget) setTab(nextTarget);
                      setTourStep(nextStep);
                    }
                  }}
                >
                  {tourStep >= 6 ? t('Tayyor ✓', 'Готово ✓') : t('Keyingi', 'Далее')}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
