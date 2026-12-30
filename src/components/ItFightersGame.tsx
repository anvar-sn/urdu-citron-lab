import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Language } from '../game';
import {
  ARENA_THEMES,
  BUG_BOSSES,
  getHeroTierImage,
  HEROES,
  type HeroDef,
} from '../data/superAppData';
import {
  generateUniqueQuestion,
  type CodeLang,
  type GeneratedQuestion,
} from '../data/questionEngine';
import { playClick, playError, playPickup, playVictory } from '../sound';

type ScreenStage = 'lobby' | 'select' | 'duel_room' | 'battle';
type FighterMode = 'online_duel' | '2p' | 'bot' | 'survival' | 'blitz' | 'tournament';
type DiffLevel = 'easy' | 'medium' | 'hard' | 'mixed';
type DurationPreset = 'fast' | 'normal' | 'long';
type DuelRole = 'host' | 'guest';

type DuelPlayer = {
  name: string;
  fighterId: string;
  skinTier: 1 | 2 | 3;
  hp: number;
  combo: number;
  qIdx: number;
  correct: number;
  wrong: number;
};

type DuelRoomClient = {
  code: string;
  status: 'waiting' | 'active' | 'finished';
  codeLang: CodeLang;
  tier: number;
  maxHp: number;
  arenaIdx: number;
  questions?: GeneratedQuestion[];
  questionCount?: number;
  host: DuelPlayer;
  guest: DuelPlayer | null;
  winner: DuelRole | null;
  eventSeq: number;
  lastHit: { seq: number; attacker: DuelRole; label: string; crit: boolean } | null;
  logs: Array<{ seq: number; side: DuelRole | 'sys'; text: string }>;
};

type RosterFighter = {
  id: string;
  kind: 'hero' | 'boss';
  bossId?: number;
  name: { UZ: string; RU: string };
  weaponTag: { UZ: string; RU: string };
  image: string;
  accent: string;
  bitReward: number;
  atkBonus: number;
  tier: number;
};

type StrikeFx = {
  dir: 'ltr' | 'rtl';
  label: string;
  crit?: boolean;
};

type LogEntry = {
  id: number;
  side: 'left' | 'right' | 'sys';
  text: string;
};

type Props = {
  lang: Language;
  codeLang: CodeLang;
  onChangeCodeLang: (l: CodeLang) => void;
  playerName: string;
  hero: HeroDef;
  heroTier?: 1 | 2 | 3;
  ownedHeroIds?: string[];
  heroAtk: number;
  heroMana: number;
  defeatedIds: number[];
  bestStreak: number;
  sound: boolean;
  initialDuelCode?: string;
  onDefeatBoss: (bossId: number, bits: number, atkBonus: number, bossName: string) => void;
  onEndlessReward: (streak: number, bitsEarned: number) => void;
  onDuelWin: (
    winnerName: string,
    bitsEarned: number,
    source: 'online_duel' | 'local_2p' | 'tournament' | 'bot_hero'
  ) => void;
  onClose: () => void;
};

const HP_PRESETS: Record<DurationPreset, number> = {
  fast: 800,
  normal: 1500,
  long: 2400,
};

const DIFF_TO_TIER: Record<DiffLevel, number> = {
  easy: 1,
  medium: 3,
  hard: 5,
  mixed: 3,
};

const BOT_PACE_MS: Record<'easy' | 'medium' | 'hard', number> = {
  easy: 9200,
  medium: 6400,
  hard: 4300,
};

type FighterTrait = {
  hpBonus: number;
  atkMult: number;
  comboMult: number;
  errorReduce: number; // 0..0.35
  badge: { UZ: string; RU: string };
};

const FREE_STARTER_IDS = new Set(['casual', 'casual_girl', 'witch']);

function getDailyTrialHeroId(): string {
  const paid = HEROES.filter(h => !FREE_STARTER_IDS.has(h.id)).map(h => h.id);
  if (!paid.length) return 'samurai';
  const daySeed = Math.floor(Date.now() / 86400000);
  return paid[daySeed % paid.length];
}

function getFighterTrait(id: string): FighterTrait {
  if (id === 'cyber' || id === 'dragonlord' || id === 'boss-4') {
    return { hpBonus: 250, atkMult: 1.0, comboMult: 1.0, errorReduce: 0.1, badge: { UZ: '🛡️ +250 HP · Himoyachi', RU: '🛡️ +250 HP · Танк' } };
  }
  if (id === 'samurai' || id === 'reaper' || id === 'monarch' || id === 'boss-1' || id === 'boss-5') {
    return { hpBonus: 0, atkMult: 1.18, comboMult: 1.0, errorReduce: 0, badge: { UZ: '⚔️ +18% Zarba · Hujumchi', RU: '⚔️ +18% Урон · Боец' } };
  }
  if (id === 'ninja' || id === 'valkyrie' || id === 'loop' || id === 'boss-2' || id === 'boss-3') {
    return { hpBonus: 0, atkMult: 1.05, comboMult: 1.35, errorReduce: 0, badge: { UZ: '⚡ +35% Kombo · Tezkor', RU: '⚡ +35% Комбо · Скорость' } };
  }
  if (id === 'mage' || id === 'girl-mage') {
    return { hpBonus: 50, atkMult: 1.12, comboMult: 1.0, errorReduce: 0.25, badge: { UZ: '✨ +12% Zarba · -25% Xato', RU: '✨ +12% Урон · -25% Штраф' } };
  }
  return { hpBonus: 100, atkMult: 1.08, comboMult: 1.0, errorReduce: 0.1, badge: { UZ: '⚖️ +100 HP · +8% Zarba', RU: '⚖️ +100 HP · +8% Урон' } };
}

export function ItFightersGame({
  lang,
  codeLang,
  onChangeCodeLang,
  playerName,
  hero,
  heroTier = 1,
  ownedHeroIds = [],
  heroAtk,
  heroMana,
  defeatedIds,
  bestStreak,
  sound,
  initialDuelCode = '',
  onDefeatBoss,
  onEndlessReward,
  onDuelWin,
  onClose,
}: Props) {
  const t = (uz: string, ru: string) => (lang === 'UZ' ? uz : ru);

  const [arenaIdx, setArenaIdx] = useState(0);
  const [selectedSkinTier, setSelectedSkinTier] = useState<1 | 2 | 3>(heroTier);

  const heroRoster: RosterFighter[] = useMemo(
    () =>
      HEROES.map(h => ({
        id: h.id,
        kind: 'hero',
        name: h.name,
        weaponTag: h.weaponTag,
        image: getHeroTierImage(h, selectedSkinTier),
        accent: selectedSkinTier === 3 ? '#f44e5a' : h.accent,
        bitReward: 4,
        atkBonus: 1,
        tier: selectedSkinTier,
      })),
    [selectedSkinTier]
  );

  const bossRoster: RosterFighter[] = useMemo(
    () =>
      BUG_BOSSES.map(b => ({
        id: `boss-${b.id}`,
        kind: 'boss',
        bossId: b.id,
        name: { UZ: b.name, RU: b.name },
        weaponTag: b.subtitle,
        image: b.image,
        accent: b.color,
        bitReward: b.bitReward,
        atkBonus: b.atkBonus,
        tier: b.tier,
      })),
    []
  );

  const opponentRoster: RosterFighter[] = useMemo(
    () => [...bossRoster, ...heroRoster.filter(h => !h.id.startsWith('villain_'))],
    [bossRoster, heroRoster]
  );

  const seenRef = useRef<Set<string>>(new Set());

  // Navigation & Setup State
  const [stage, setStage] = useState<ScreenStage>(() => (initialDuelCode ? 'duel_room' : 'lobby'));
  const [mode, setMode] = useState<FighterMode>(() => (initialDuelCode ? 'online_duel' : 'bot'));
  const [difficulty, setDifficulty] = useState<DiffLevel>('mixed');
  const [botAiLevel, setBotAiLevel] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [durationPreset, setDurationPreset] = useState<DurationPreset>('normal');

  // Online ID Duel State (2 separate devices / windows, shared test, independent live pace!)
  const [duelRoom, setDuelRoom] = useState<DuelRoomClient | null>(null);
  const [duelDeck, setDuelDeck] = useState<GeneratedQuestion[]>([]);
  const [duelRole, setDuelRole] = useState<DuelRole | null>(null);
  const [joinCodeInput, setJoinCodeInput] = useState(initialDuelCode);
  const [duelError, setDuelError] = useState('');
  const [duelBusy, setDuelBusy] = useState(false);
  const [duelCopied, setDuelCopied] = useState(false);
  const lastHitSeqRef = useRef(0);
  const duelRewardedRef = useRef(false);
  const duelStatusRef = useRef<'waiting' | 'active' | 'finished' | null>(null);
  const duelDeckLenRef = useRef(0);
  duelDeckLenRef.current = duelDeck.length;

  // Fighter Selections
  const [p1Name, setP1Name] = useState(playerName || 'Anvarbek');
  const [p2Name, setP2Name] = useState(lang === 'UZ' ? 'Do‘stim' : 'Друг');
  const [p1FighterId, setP1FighterId] = useState(hero.id);
  const [p2FighterId, setP2FighterId] = useState<string>(() => {
    const firstUndefeated = BUG_BOSSES.find(b => !defeatedIds.includes(b.id));
    return firstUndefeated ? `boss-${firstUndefeated.id}` : 'boss-1';
  });

  const p1Fighter = useMemo(
    () => heroRoster.find(f => f.id === p1FighterId) || heroRoster[0],
    [heroRoster, p1FighterId]
  );
  const p2Fighter = useMemo(
    () => opponentRoster.find(f => f.id === p2FighterId) || bossRoster[0],
    [opponentRoster, bossRoster, p2FighterId]
  );
  const arenaTheme = ARENA_THEMES[arenaIdx % ARENA_THEMES.length];

  // Live Battle State
  const [maxHpP1, setMaxHpP1] = useState(1500);
  const [maxHpP2, setMaxHpP2] = useState(1500);
  const [hp1, setHp1] = useState(1500);
  const [hp2, setHp2] = useState(1500);
  const [combo1, setCombo1] = useState(0);
  const [combo2, setCombo2] = useState(0);
  const [mana1, setMana1] = useState(heroMana);
  const [super1, setSuper1] = useState(false);
  const [elim1, setElim1] = useState<number[]>([]);

  const [roundNum, setRoundNum] = useState(1);
  const [survivalWave, setSurvivalWave] = useState(1);
  const [survivalStreak, setSurvivalStreak] = useState(0);
  const [blitzLeft, setBlitzLeft] = useState(60);
  const [tournamentRound, setTournamentRound] = useState<1 | 2>(1);
  const [tournamentFinalist, setTournamentFinalist] = useState<RosterFighter>(bossRoster[4]);

  const [p1Q, setP1Q] = useState<GeneratedQuestion>(() =>
    generateUniqueQuestion(codeLang, 2, seenRef.current)
  );
  const [p2Q, setP2Q] = useState<GeneratedQuestion>(() =>
    generateUniqueQuestion(codeLang, 2, seenRef.current)
  );
  const p1QRef = useRef<GeneratedQuestion>(p1Q);
  const p2QRef = useRef<GeneratedQuestion>(p2Q);
  p1QRef.current = p1Q;
  p2QRef.current = p2Q;
  const [p1QNum, setP1QNum] = useState(1);
  const [p2QNum, setP2QNum] = useState(1);
  const [p1Clock, setP1Clock] = useState(12);
  const [p2Clock, setP2Clock] = useState(12);
  const [p1Feedback, setP1Feedback] = useState<{ ok: boolean; idx: number; qIdx?: number } | null>(null);
  const [p2Feedback, setP2Feedback] = useState<{ ok: boolean; idx: number } | null>(null);

  const [botCharge, setBotCharge] = useState(0);
  const [fightSplash, setFightSplash] = useState(false);
  const [lungeSide, setLungeSide] = useState<'left' | 'right' | null>(null);
  const [shakeSide, setShakeSide] = useState<'left' | 'right' | null>(null);
  const [strikeFx, setStrikeFx] = useState<StrikeFx | null>(null);
  const [combatLog, setCombatLog] = useState<LogEntry[]>([]);
  const [battleOutcome, setBattleOutcome] = useState<'none' | 'p1_win' | 'p2_win'>('none');

  // Pause Modal & Audio/Vibration Settings (Screenshot #9!)
  const [paused, setPaused] = useState(false);
  const [sfxVol, setSfxVol] = useState(sound ? 85 : 0);
  const [bgmVol, setBgmVol] = useState(35);
  const [vibrateOn, setVibrateOn] = useState(true);

  const sfxEnabled = sound && sfxVol > 0;
  const logSeqRef = useRef(1);

  const pushLog = useCallback((side: 'left' | 'right' | 'sys', text: string) => {
    logSeqRef.current += 1;
    setCombatLog(prev => [{ id: logSeqRef.current, side, text }, ...prev].slice(0, 5));
  }, []);

  const buzz = useCallback(
    (ms: number) => {
      if (vibrateOn && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        try {
          navigator.vibrate(ms);
        } catch {
          // ignore
        }
      }
    },
    [vibrateOn]
  );

  const nextTierForMode = useCallback(
    (waveOverride?: number) => {
      if (mode === 'survival') return Math.min(5, 1 + Math.floor(((waveOverride ?? survivalWave) - 1) / 1));
      if (difficulty === 'mixed') return 1 + Math.floor(Math.random() * 5);
      return DIFF_TO_TIER[difficulty];
    },
    [mode, difficulty, survivalWave]
  );

  const triggerHitVisual = useCallback(
    (attacker: 'left' | 'right', label: string, crit?: boolean) => {
      setLungeSide(attacker);
      setShakeSide(attacker === 'left' ? 'right' : 'left');
      setStrikeFx({ dir: attacker === 'left' ? 'ltr' : 'rtl', label, crit });
      buzz(crit ? 65 : 30);
      window.setTimeout(() => setLungeSide(null), 260);
      window.setTimeout(() => setShakeSide(null), 420);
      window.setTimeout(() => setStrikeFx(null), 620);
    },
    [buzz]
  );

  const launchMatch = useCallback(
    (opts?: { wave?: number; tourneyRound?: 1 | 2; forcedOpponentId?: string }) => {
      const wave = opts?.wave ?? 1;
      const tRound = opts?.tourneyRound ?? 1;
      const baseHp = mode === 'blitz' ? 1200 : HP_PRESETS[durationPreset];
      const oppHp =
        mode === 'survival'
          ? Math.round(700 + (wave - 1) * 260)
          : mode === 'tournament'
            ? tRound === 2
              ? Math.round(baseHp * 1.15)
              : Math.round(baseHp * 0.85)
            : baseHp;

      if (opts?.forcedOpponentId) {
        setP2FighterId(opts.forcedOpponentId);
      } else if (mode === 'survival') {
        const waveBoss = bossRoster[(wave - 1) % bossRoster.length];
        setP2FighterId(waveBoss.id);
      } else if (mode === 'tournament' && tRound === 1) {
        setP2FighterId(bossRoster[1].id); // Semi-final vs Loop Gremlin
        setTournamentFinalist(bossRoster[4]); // Final vs Release Bug 99.9%
      }

      const p1Trait = getFighterTrait(p1FighterId);
      const lvlHpBonus = selectedSkinTier === 3 ? 350 : selectedSkinTier === 2 ? 150 : 0;
      const p1Max = baseHp + p1Trait.hpBonus + lvlHpBonus;
      setMaxHpP1(p1Max);
      setMaxHpP2(oppHp);
      setHp1(mode === 'survival' && wave > 1 ? Math.min(p1Max, Math.round(hp1 + p1Max * 0.35)) : p1Max);
      setHp2(oppHp);
      setCombo1(0);
      setCombo2(0);
      setMana1(heroMana);
      setSuper1(false);
      setElim1([]);
      setRoundNum(mode === 'survival' ? wave : mode === 'tournament' ? tRound : 1);
      setSurvivalWave(wave);
      if (wave === 1) setSurvivalStreak(0);
      setTournamentRound(tRound);
      setBlitzLeft(60);
      setBotCharge(0);
      setBattleOutcome('none');
      setPaused(false);
      setP1Feedback(null);
      setP2Feedback(null);
      setP1Clock(12);
      setP2Clock(12);
      const q1Init = generateUniqueQuestion(codeLang, nextTierForMode(wave), seenRef.current);
      const q2Init = generateUniqueQuestion(
        codeLang,
        nextTierForMode(wave),
        seenRef.current,
        q1Init.topic
      );
      p1QRef.current = q1Init;
      p2QRef.current = q2Init;
      setP1Q(q1Init);
      setP2Q(q2Init);
      setP1QNum(1);
      setP2QNum(1);
      setCombatLog([
        {
          id: ++logSeqRef.current,
          side: 'sys',
          text:
            mode === '2p'
              ? t(
                  '1 ekranda duel! Ikkala tomonda BOSHQA-BOSHQA savollar • Chap [1-4] vs O‘ng [J K L ;]',
                  'Дуэль на 1 экране! У каждого СВОЯ отдельная задача • Слева [1-4] vs Справа [J K L ;]'
                )
              : t('Jang boshlandi! To‘g‘ri javob berib kombo to‘plang!', 'Бой начался! Собирайте комбо точными ответами!'),
        },
      ]);
      setStage('battle');
      setFightSplash(true);
      playPickup(sfxEnabled);
      window.setTimeout(() => setFightSplash(false), 950);
    },
    [mode, durationPreset, bossRoster, hp1, heroMana, codeLang, nextTierForMode, t, sfxEnabled]
  );

  // ============================================================================
  // ONLINE 1v1 ID DUEL HELPERS (2 Separate Devices / Windows, 1 Shared Test!)
  // ============================================================================

  const resolveFighterById = useCallback(
    (fid: string, skin: 1 | 2 | 3): RosterFighter => {
      const h = HEROES.find(x => x.id === fid) || HEROES[0];
      return {
        id: h.id,
        kind: 'hero',
        name: h.name,
        weaponTag: h.weaponTag,
        image: getHeroTierImage(h, skin),
        accent: skin === 3 ? '#f44e5a' : h.accent,
        bitReward: 10,
        atkBonus: 2,
        tier: skin,
      };
    },
    []
  );

  const notifyLocalDuelChannel = useCallback((code: string) => {
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        const bc = new BroadcastChannel('citron-duel-v1');
        bc.postMessage({ code, ts: Date.now() });
        bc.close();
      }
    } catch {
      // ignore
    }
  }, []);

  const applyOnlineRoomSnapshot = useCallback(
    (room: DuelRoomClient, role: DuelRole) => {
      const prevStatus = duelStatusRef.current;
      duelStatusRef.current = room.status;
      setDuelRoom(room);
      if (room.questions && room.questions.length > 0) {
        setDuelDeck(room.questions);
      }

      // Trigger real-time hit visuals when either player lands a strike!
      if (room.lastHit && room.lastHit.seq > lastHitSeqRef.current) {
        lastHitSeqRef.current = room.lastHit.seq;
        const attackerIsMe = room.lastHit.attacker === role;
        triggerHitVisual(attackerIsMe ? 'left' : 'right', room.lastHit.label, room.lastHit.crit);
        if (!attackerIsMe) {
          playError(sfxEnabled);
        }
      }

      // Transition waiting host -> battle automatically when guest joins!
      if (prevStatus === 'waiting' && room.status === 'active') {
        setArenaIdx(room.arenaIdx);
        setMana1(heroMana);
        setSuper1(false);
        setElim1([]);
        setP1Feedback(null);
        duelRewardedRef.current = false;
        setStage('battle');
        setFightSplash(true);
        playPickup(sfxEnabled);
        window.setTimeout(() => setFightSplash(false), 950);
      }

      // Reset on rematch when opponent clicked Rematch
      if (prevStatus === 'finished' && room.status === 'active') {
        duelRewardedRef.current = false;
        setMana1(heroMana);
        setSuper1(false);
        setElim1([]);
        setP1Feedback(null);
        setFightSplash(true);
        playPickup(sfxEnabled);
        window.setTimeout(() => setFightSplash(false), 950);
      }

      // Award Bits once when duel concludes!
      if (room.status === 'finished' && room.winner && !duelRewardedRef.current) {
        duelRewardedRef.current = true;
        const iWon = room.winner === role;
        const winnerName = room.winner === 'host' ? room.host.name : room.guest?.name || 'Raqib';
        if (iWon) {
          playVictory(sfxEnabled);
          onDuelWin(`${winnerName} (ID #${room.code})`, 6, 'online_duel');
        } else {
          playError(sfxEnabled);
          onDuelWin(`${p1Name} (Duel #${room.code})`, 2, 'online_duel');
        }
      }
    },
    [heroMana, onDuelWin, p1Name, sfxEnabled, triggerHitVisual]
  );

  const createOnlineDuel = useCallback(async () => {
    setDuelError('');
    setDuelBusy(true);
    try {
      const resp = await fetch('/api/duel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'create',
          name: p1Name.trim() || 'Anvarbek',
          fighterId: p1FighterId,
          skinTier: selectedSkinTier,
          codeLang,
          tier: DIFF_TO_TIER[difficulty],
          maxHp: HP_PRESETS[durationPreset],
          arenaIdx,
        }),
      });
      const data = (await resp.json()) as { ok?: boolean; room?: DuelRoomClient; error?: string };
      if (!resp.ok || !data.room) {
        setDuelError(data.error || t('Duel yaratib bo‘lmadi', 'Не удалось создать дуэль'));
        return;
      }
      lastHitSeqRef.current = 0;
      duelRewardedRef.current = false;
      duelStatusRef.current = data.room.status;
      setDuelRole('host');
      setDuelRoom(data.room);
      setDuelDeck(data.room.questions || []);
      notifyLocalDuelChannel(data.room.code);
      playPickup(sfxEnabled);
    } catch {
      setDuelError(t('Server bilan aloqa uzildi', 'Нет связи с сервером'));
    } finally {
      setDuelBusy(false);
    }
  }, [
    p1Name,
    p1FighterId,
    selectedSkinTier,
    codeLang,
    difficulty,
    durationPreset,
    arenaIdx,
    notifyLocalDuelChannel,
    sfxEnabled,
    t,
  ]);

  const joinOnlineDuel = useCallback(async () => {
    const clean = joinCodeInput.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (clean.length < 4) {
      setDuelError(t('4 xonali Duel ID ni kiriting!', 'Введите 4-значный ID дуэли!'));
      playError(sfxEnabled);
      return;
    }
    setDuelError('');
    setDuelBusy(true);
    try {
      const resp = await fetch('/api/duel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'join',
          roomCode: clean,
          name: p1Name.trim() || t('Do‘stim', 'Друг'),
          fighterId: p1FighterId,
          skinTier: selectedSkinTier,
        }),
      });
      const data = (await resp.json()) as { ok?: boolean; room?: DuelRoomClient; error?: string };
      if (!resp.ok || !data.room) {
        setDuelError(data.error || t('Duel ID topilmadi!', 'ID дуэли не найден!'));
        playError(sfxEnabled);
        return;
      }
      lastHitSeqRef.current = data.room.lastHit?.seq || 0;
      duelRewardedRef.current = false;
      duelStatusRef.current = data.room.status;
      setMode('online_duel');
      setDuelRole('guest');
      setDuelRoom(data.room);
      setDuelDeck(data.room.questions || []);
      setArenaIdx(data.room.arenaIdx);
      setMana1(heroMana);
      setSuper1(false);
      setElim1([]);
      setP1Feedback(null);
      setStage('battle');
      setFightSplash(true);
      notifyLocalDuelChannel(data.room.code);
      playPickup(sfxEnabled);
      window.setTimeout(() => setFightSplash(false), 950);
    } catch {
      setDuelError(t('Server bilan aloqa uzildi', 'Нет связи с сервером'));
    } finally {
      setDuelBusy(false);
    }
  }, [
    joinCodeInput,
    p1Name,
    p1FighterId,
    selectedSkinTier,
    heroMana,
    notifyLocalDuelChannel,
    sfxEnabled,
    t,
  ]);

  const submitOnlineAnswer = useCallback(
    async (optIdx: number) => {
      if (
        stage !== 'battle' ||
        mode !== 'online_duel' ||
        !duelRoom ||
        !duelRole ||
        duelRoom.status !== 'active' ||
        paused ||
        p1Feedback ||
        elim1.includes(optIdx)
      ) {
        return;
      }
      const meState = duelRole === 'host' ? duelRoom.host : duelRoom.guest;
      if (!meState) return;
      const qIdx = meState.qIdx;
      const curQ = duelDeck[qIdx];
      if (!curQ) return;

      const okLocal = optIdx === curQ.answerIndex;
      const armedSuper = super1;
      setP1Feedback({ ok: okLocal, idx: optIdx, qIdx });
      setSuper1(false);
      if (okLocal) {
        setMana1(m => Math.min(heroMana + 12, m + 3));
        playPickup(sfxEnabled);
      } else {
        playError(sfxEnabled);
      }

      try {
        const resp = await fetch('/api/duel', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'answer',
            roomCode: duelRoom.code,
            role: duelRole,
            qIdx,
            optIdx,
            superArmed: armedSuper,
          }),
        });
        const data = (await resp.json()) as { ok?: boolean; room?: DuelRoomClient };
        if (resp.ok && data.room) {
          applyOnlineRoomSnapshot(data.room, duelRole);
          notifyLocalDuelChannel(data.room.code);
        }
      } catch {
        // poll will recover state
      }

      window.setTimeout(() => {
        setP1Feedback(null);
        setElim1([]);
        setP1Clock(15);
      }, 420);
    },
    [
      stage,
      mode,
      duelRoom,
      duelRole,
      paused,
      p1Feedback,
      elim1,
      duelDeck,
      super1,
      heroMana,
      sfxEnabled,
      applyOnlineRoomSnapshot,
      notifyLocalDuelChannel,
    ]
  );

  const requestOnlineRematch = useCallback(async () => {
    if (!duelRoom || !duelRole) return;
    setDuelBusy(true);
    try {
      const resp = await fetch('/api/duel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'rematch', roomCode: duelRoom.code }),
      });
      const data = (await resp.json()) as { ok?: boolean; room?: DuelRoomClient };
      if (resp.ok && data.room) {
        lastHitSeqRef.current = 0;
        duelRewardedRef.current = false;
        duelStatusRef.current = 'active';
        setDuelRoom(data.room);
        setDuelDeck(data.room.questions || []);
        setMana1(heroMana);
        setSuper1(false);
        setElim1([]);
        setP1Feedback(null);
        setFightSplash(true);
        notifyLocalDuelChannel(data.room.code);
        playPickup(sfxEnabled);
        window.setTimeout(() => setFightSplash(false), 950);
      }
    } finally {
      setDuelBusy(false);
    }
  }, [duelRoom, duelRole, heroMana, notifyLocalDuelChannel, sfxEnabled]);

  // Live Real-time Polling + Same-Browser BroadcastChannel Sync for Online ID Duel
  useEffect(() => {
    if (mode !== 'online_duel' || !duelRoom?.code || !duelRole) return;
    if (stage !== 'duel_room' && stage !== 'battle') return;

    let cancelled = false;
    const roomCode = duelRoom.code;

    const pollOnce = async (forceFull = false) => {
      try {
        const wantFull = forceFull || duelDeckLenRef.current === 0;
        const r = await fetch(`/api/duel?room=${encodeURIComponent(roomCode)}${wantFull ? '' : '&lite=1'}`);
        if (!r.ok || cancelled) return;
        const data = (await r.json()) as { ok?: boolean; room?: DuelRoomClient };
        if (!data.room || cancelled) return;

        // If server appended more questions or rematch regenerated questions, pull full deck once
        const needFreshDeck =
          !wantFull &&
          ((data.room.questionCount || 0) > duelDeckLenRef.current ||
            (duelStatusRef.current === 'finished' && data.room.status === 'active'));
        if (needFreshDeck) {
          const fullR = await fetch(`/api/duel?room=${encodeURIComponent(roomCode)}`);
          if (fullR.ok && !cancelled) {
            const fullData = (await fullR.json()) as { ok?: boolean; room?: DuelRoomClient };
            if (fullData.room) {
              applyOnlineRoomSnapshot(fullData.room, duelRole);
              return;
            }
          }
        }
        applyOnlineRoomSnapshot(data.room, duelRole);
      } catch {
        // silent retry
      }
    };

    const timer = window.setInterval(() => {
      void pollOnce(false);
    }, 550);

    let bc: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel('citron-duel-v1');
        bc.onmessage = ev => {
          if (ev.data?.code === roomCode) void pollOnce(false);
        };
      }
    } catch {
      bc = null;
    }

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      bc?.close();
    };
  }, [mode, duelRoom?.code, duelRole, stage, applyOnlineRoomSnapshot]);

  // Finish battle helper & rewards
  const concludeBattle = useCallback(
    (winner: 'p1_win' | 'p2_win') => {
      setBattleOutcome(winner);
      if (winner === 'p1_win') {
        playVictory(sfxEnabled);
        if (mode === '2p') {
          onDuelWin(p1Name, 3, 'local_2p');
        } else if (mode === 'survival') {
          const reward = 2;
          onEndlessReward(Math.max(survivalStreak, survivalWave * 3), reward);
        } else if (mode === 'tournament') {
          if (tournamentRound === 2) {
            onDuelWin(`${p1Name} (Turnir 🏆)`, 10, 'tournament');
            onDefeatBoss(5, 12, 4, tournamentFinalist.name[lang]);
          }
        } else if (p2Fighter.kind === 'boss' && p2Fighter.bossId) {
          onDefeatBoss(p2Fighter.bossId, p2Fighter.bitReward, p2Fighter.atkBonus, p2Fighter.name[lang]);
        } else {
          onDuelWin(p1Name, 2, 'bot_hero');
        }
      } else {
        playError(sfxEnabled);
      }
    },
    [
      sfxEnabled,
      mode,
      p1Name,
      p2Name,
      survivalWave,
      survivalStreak,
      tournamentRound,
      tournamentFinalist,
      p2Fighter,
      lang,
      onDuelWin,
      onEndlessReward,
      onDefeatBoss,
    ]
  );

  // Player 1 Answer Handler
  const answerP1 = useCallback(
    (optIdx: number) => {
      if (stage !== 'battle' || paused || battleOutcome !== 'none' || p1Feedback || elim1.includes(optIdx)) return;
      const ok = optIdx === p1Q.answerIndex;
      setP1Feedback({ ok, idx: optIdx });

      if (ok) {
        const nextCombo = combo1 + 1;
        setCombo1(nextCombo);
        setSurvivalStreak(s => s + 1);
        const trait = getFighterTrait(p1FighterId);
        const lvlMult = selectedSkinTier === 3 ? 1.35 : selectedSkinTier === 2 ? 1.15 : 1.0;
        const lvlComboBoost = selectedSkinTier === 3 ? 1.15 : 1.0;
        const comboBonus = Math.min(nextCombo - 1, 6) * 0.16 * trait.comboMult * lvlComboBoost;
        const mult = (1 + comboBonus) * trait.atkMult * lvlMult * (super1 ? 2 : 1);
        const dmg = Math.round((150 + heroAtk * 4) * mult);
        const wasCrit = super1 || nextCombo >= 3;
        setSuper1(false);
        setMana1(m => Math.min(heroMana + 12, m + 3));
        triggerHitVisual('left', `${wasCrit ? '🔥 ' : '⚡ '}-${dmg} HP`, wasCrit);
        pushLog('left', `${p1Name}: -${dmg} HP ${nextCombo >= 2 ? `(COMBO ×${nextCombo})` : ''}`);

        setHp2(prev => {
          const next = Math.max(0, prev - dmg);
          if (next <= 0) {
            window.setTimeout(() => concludeBattle('p1_win'), 260);
          }
          return next;
        });
        playPickup(sfxEnabled);
      } else {
        setCombo1(0);
        setSuper1(false);
        const trait = getFighterTrait(p1FighterId);
        const recoil = Math.round(95 * (1 - trait.errorReduce));
        triggerHitVisual('right', `💥 -${recoil} HP`);
        pushLog('right', `${p1Name}: ${t('Xato!', 'Ошибка!')} -${recoil} HP`);
        setHp1(prev => {
          const next = Math.max(0, prev - recoil);
          if (next <= 0) {
            window.setTimeout(() => concludeBattle('p2_win'), 260);
          }
          return next;
        });
        playError(sfxEnabled);
      }

      window.setTimeout(() => {
        setP1Feedback(null);
        setElim1([]);
        setP1Clock(12);
        const nextQ1 = generateUniqueQuestion(
          codeLang,
          nextTierForMode(),
          seenRef.current,
          mode === '2p' ? p2QRef.current?.topic : undefined
        );
        p1QRef.current = nextQ1;
        setP1Q(nextQ1);
        setP1QNum(n => n + 1);
      }, 560);
    },
    [
      stage,
      mode,
      paused,
      battleOutcome,
      p1Feedback,
      elim1,
      p1Q,
      combo1,
      super1,
      heroAtk,
      heroMana,
      p1Name,
      codeLang,
      sfxEnabled,
      nextTierForMode,
      triggerHitVisual,
      pushLog,
      concludeBattle,
      t,
    ]
  );

  // Player 2 Answer Handler (Simultaneous 2-Player Mode!)
  const answerP2 = useCallback(
    (optIdx: number) => {
      if (stage !== 'battle' || mode !== '2p' || paused || battleOutcome !== 'none' || p2Feedback) return;
      const ok = optIdx === p2Q.answerIndex;
      setP2Feedback({ ok, idx: optIdx });

      if (ok) {
        const nextCombo = combo2 + 1;
        setCombo2(nextCombo);
        const dmg = Math.round(215 * (1 + Math.min(nextCombo - 1, 6) * 0.16));
        triggerHitVisual('right', `${nextCombo >= 3 ? '🔥 ' : '⚡ '}-${dmg} HP`, nextCombo >= 3);
        pushLog('right', `${p2Name}: -${dmg} HP ${nextCombo >= 2 ? `(COMBO ×${nextCombo})` : ''}`);

        setHp1(prev => {
          const next = Math.max(0, prev - dmg);
          if (next <= 0) {
            window.setTimeout(() => concludeBattle('p2_win'), 260);
          }
          return next;
        });
        playPickup(sfxEnabled);
      } else {
        setCombo2(0);
        const recoil = 95;
        triggerHitVisual('left', `💥 -${recoil} HP`);
        pushLog('left', `${p2Name}: ${t('Xato!', 'Ошибка!')} -${recoil} HP`);
        setHp2(prev => {
          const next = Math.max(0, prev - recoil);
          if (next <= 0) {
            window.setTimeout(() => concludeBattle('p1_win'), 260);
          }
          return next;
        });
        playError(sfxEnabled);
      }

      window.setTimeout(() => {
        setP2Feedback(null);
        setP2Clock(12);
        const nextQ2 = generateUniqueQuestion(
          codeLang,
          nextTierForMode(),
          seenRef.current,
          p1QRef.current?.topic
        );
        p2QRef.current = nextQ2;
        setP2Q(nextQ2);
        setP2QNum(n => n + 1);
      }, 560);
    },
    [
      stage,
      mode,
      paused,
      battleOutcome,
      p2Feedback,
      p2Q,
      combo2,
      p2Name,
      codeLang,
      sfxEnabled,
      nextTierForMode,
      triggerHitVisual,
      pushLog,
      concludeBattle,
      t,
    ]
  );

  // Keyboard shortcuts: P1 = [1,2,3,4], P2 = [J,K,L,;], Esc = Pause!
  useEffect(() => {
    if (stage !== 'battle') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setPaused(p => !p);
        return;
      }
      if (paused || (mode !== 'online_duel' && battleOutcome !== 'none')) return;
      const fireLeft = (idx: number) => {
        if (mode === 'online_duel') {
          void submitOnlineAnswer(idx);
        } else {
          answerP1(idx);
        }
      };
      if (e.key === '1') fireLeft(0);
      else if (e.key === '2') fireLeft(1);
      else if (e.key === '3') fireLeft(2);
      else if (e.key === '4') fireLeft(3);
      else if (mode === '2p') {
        const k = e.key.toLowerCase();
        if (k === 'j') answerP2(0);
        else if (k === 'k') answerP2(1);
        else if (k === 'l') answerP2(2);
        else if (k === ';') answerP2(3);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [stage, paused, battleOutcome, mode, answerP1, answerP2, submitOnlineAnswer]);

  // Question Clocks (12s) + Blitz Countdown (60s)
  useEffect(() => {
    if (stage !== 'battle' || mode === 'online_duel' || paused || battleOutcome !== 'none') return;
    const id = window.setInterval(() => {
      setP1Clock(c => {
        if (c <= 1) {
          setCombo1(0);
          const nextQ1 = generateUniqueQuestion(
            codeLang,
            nextTierForMode(),
            seenRef.current,
            mode === '2p' ? p2QRef.current?.topic : undefined
          );
          p1QRef.current = nextQ1;
          setP1Q(nextQ1);
          setP1QNum(n => n + 1);
          setElim1([]);
          return 12;
        }
        return c - 1;
      });

      if (mode === '2p') {
        setP2Clock(c => {
          if (c <= 1) {
            setCombo2(0);
            const nextQ2 = generateUniqueQuestion(
              codeLang,
              nextTierForMode(),
              seenRef.current,
              p1QRef.current?.topic
            );
            p2QRef.current = nextQ2;
            setP2Q(nextQ2);
            setP2QNum(n => n + 1);
            return 12;
          }
          return c - 1;
        });
      }

      if (mode === 'blitz') {
        setBlitzLeft(b => {
          if (b <= 1) {
            concludeBattle(hp1 >= hp2 ? 'p1_win' : 'p2_win');
            return 0;
          }
          return b - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [stage, paused, battleOutcome, mode, codeLang, nextTierForMode, hp1, hp2, concludeBattle]);

  // Real-time AI Bot Attack Loop (BOT, Survival, Blitz, Tournament)
  useEffect(() => {
    if (stage !== 'battle' || mode === '2p' || mode === 'online_duel' || paused || battleOutcome !== 'none') return;
    const paceMs =
      mode === 'survival'
        ? Math.max(3600, 7400 - (survivalWave - 1) * 550)
        : BOT_PACE_MS[botAiLevel];
    const stepMs = 150;
    const stepInc = (stepMs / paceMs) * 100;

    const id = window.setInterval(() => {
      setBotCharge(prev => {
        const next = prev + stepInc;
        if (next >= 100) {
          const botDmg =
            mode === 'survival'
              ? 110 + survivalWave * 18
              : botAiLevel === 'hard'
                ? 185
                : botAiLevel === 'medium'
                  ? 145
                  : 105;
          setCombo2(c => c + 1);
          triggerHitVisual('right', `💥 -${botDmg} HP`);
          pushLog('right', `${p2Fighter.name[lang]}: -${botDmg} HP!`);
          playError(sfxEnabled);
          setHp1(cur => {
            const after = Math.max(0, cur - botDmg);
            if (after <= 0) {
              window.setTimeout(() => concludeBattle('p2_win'), 260);
            }
            return after;
          });
          return 0;
        }
        return next;
      });
    }, stepMs);

    return () => window.clearInterval(id);
  }, [stage, mode, paused, battleOutcome, survivalWave, botAiLevel, p2Fighter, lang, sfxEnabled, triggerHitVisual, pushLog, concludeBattle]);

  const useSuper = () => {
    if (mana1 < 8 || super1 || paused || battleOutcome !== 'none') return;
    setMana1(m => m - 8);
    setSuper1(true);
    playPickup(sfxEnabled);
  };

  const useFifty = () => {
    const activeQ =
      mode === 'online_duel' && duelRoom && duelRole
        ? duelDeck[(duelRole === 'host' ? duelRoom.host : duelRoom.guest)?.qIdx ?? 0]
        : p1Q;
    if (!activeQ || mana1 < 6 || elim1.length > 0 || paused) return;
    if (mode !== 'online_duel' && battleOutcome !== 'none') return;
    if (mode === 'online_duel' && duelRoom?.status !== 'active') return;
    const wrong = [0, 1, 2, 3].filter(i => i !== activeQ.answerIndex);
    setElim1(wrong.slice(0, 2));
    setMana1(m => m - 6);
    playClick(sfxEnabled);
  };

  const allLangs: Array<[CodeLang, string]> = [
    ['python', 'Python'],
    ['javascript', 'JS'],
    ['cpp', 'C++'],
    ['java', 'Java'],
    ['sql', 'SQL'],
    ['mixed', t('5 Til', 'Микс')],
  ];

  // Reset scroll to top whenever moving between Lobby -> Select -> Online Duel -> Battle
  useEffect(() => {
    document.querySelector('.minigame-shell')?.scrollTo({ top: 0 });
  }, [stage]);

  // Helper: 15 segmented arcade HP blocks (Screenshot #8!)
  const renderSegments = (hp: number, maxHp: number, colorCls: 'purple' | 'mint') => {
    const filled = Math.ceil((hp / Math.max(1, maxHp)) * 15);
    return (
      <div className="arc-hp-segs">
        {Array.from({ length: 15 }, (_, idx) => (
          <span key={idx} className={`arc-seg ${colorCls} ${idx < filled ? 'on' : ''}`} />
        ))}
      </div>
    );
  };

  // ============================================================================
  // STAGE 1: ARCADE MODE LOBBY (SCREENSHOT #6!)
  // ============================================================================
  if (stage === 'lobby') {
    const modes: Array<{ id: FighterMode; icon: string; title: string; sub: string; badge?: string }> = [
      {
        id: 'online_duel',
        icon: '🌐',
        title: t('ONLAYN DUEL', 'ОНЛАЙН ДУЭЛЬ'),
        sub: t('2 qurilma • ID bilan (+6 Bit)', '2 устройства • По ID (+6 Бит)'),
        badge: 'NEW',
      },
      {
        id: '2p',
        icon: '👥',
        title: t('2 O‘YINCHI', '2 ИГРОКА'),
        sub: t('1 ekranda • Boshqa-boshqa savol', 'На 1 экране • Разные задачи'),
      },
      { id: 'bot', icon: '🤖', title: 'BOT', sub: t('Kompyuter & Bosslarga qarshi', 'Против ИИ и Боссов') },
      { id: 'survival', icon: '❤️', title: t('OMON QOLISH', 'ВЫЖИВАНИЕ'), sub: t('Cheksiz to‘lqin (∞)', 'Бесконечная волна (∞)') },
      { id: 'blitz', icon: '⚡', title: t('BLITS', 'БЛИЦ'), sub: t('60s vaqtga qarshi o‘yin', '60с игра на время') },
      { id: 'tournament', icon: '🏆', title: t('TURNIR', 'ТУРНИР'), sub: t('4 jangchi kubogi (+10 Bit)', 'Кубок 4 бойцов (+10 Бит)') },
    ];

    return (
      <div className="minigame-shell arcade-shell">
        <header className="minigame-head">
          <button type="button" className="mini-back-btn" onClick={onClose}>
            ← {t('Topshiriqlar', 'Квесты')}
          </button>
          <div className="minigame-title-wrap">
            <img src="/assets/urdu-mark.png" alt="Urganch Davlat Universiteti" className="urdu-mark-logo sm" />
            <span className="arcade-logo-title">IT FIGHTERS</span>
            <span className="mini-sub">
              {t(`Bosslar: ${defeatedIds.length}/5 • 🔥${bestStreak}`, `Боссы: ${defeatedIds.length}/5 • 🔥${bestStreak}`)}
            </span>
          </div>
          <div className="lang-pills">
            {allLangs.map(([cl, label]) => (
              <button
                key={cl}
                type="button"
                className={codeLang === cl ? 'active' : ''}
                onClick={() => {
                  onChangeCodeLang(cl);
                  playClick(sfxEnabled);
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </header>

        {/* Full-Width Panoramic Transparent Hero Lineup Banner (Screenshot #6!) */}
        <section className="arcade-hero-banner">
          <img src="/assets/banner-fighters.jpg" alt="" className="arcade-banner-bg" aria-hidden="true" />
          <div className="arcade-banner-floor" aria-hidden="true" />
          <div className="arcade-lineup-row">
            {HEROES.map((h, i) => (
              <div
                key={h.id}
                className={`lineup-char ${p1FighterId === h.id ? 'featured' : ''}`}
                style={{ animationDelay: `${i * 0.25}s` }}
                onClick={() => {
                  setP1FighterId(h.id);
                  playClick(sfxEnabled);
                }}
                title={h.name[lang]}
              >
                <img src={h.image} alt={h.name[lang]} />
                <span className="lineup-shadow" />
              </div>
            ))}
          </div>
        </section>

        {/* 5 Arcade Modes Grid */}
        <section className="arcade-lobby-panel">
          <div className="arcade-modes-grid">
            {modes.map(m => (
              <button
                key={m.id}
                type="button"
                className={`arcade-mode-card ${mode === m.id ? 'active' : ''}`}
                onClick={() => {
                  setMode(m.id);
                  playClick(sfxEnabled);
                }}
              >
                {m.badge && <span className="am-new-tag">{m.badge}</span>}
                <span className="am-ic">{m.icon}</span>
                <div className="am-txt">
                  <strong>{m.title}</strong>
                  <span>{m.sub}</span>
                </div>
              </button>
            ))}
          </div>

          <div className="arcade-config-row">
            <div className="arcade-cfg-block">
              <div className="arcade-cfg-lbl">{t('SAVOLLAR DARAJASI', 'СЛОЖНОСТЬ ЗАДАЧ')}</div>
              <div className="arcade-seg-pills">
                {(
                  [
                    ['easy', t('OSON', 'ЛЕГКО')],
                    ['medium', t('O‘RTA', 'СРЕДНЕ')],
                    ['hard', t('QIYIN', 'СЛОЖНО')],
                    ['mixed', t('ARALASH', 'МИКС')],
                  ] as Array<[DiffLevel, string]>
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={difficulty === key ? 'active' : ''}
                    onClick={() => {
                      setDifficulty(key);
                      playClick(sfxEnabled);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="arcade-cfg-hint">
                {t('Cheksiz noyob kod savollari: Python, JS, C++, Java, SQL', 'Бесконечный генератор задач: Python, JS, C++, Java, SQL')}
              </p>
            </div>

            <div className="arcade-cfg-block">
              <div className="arcade-cfg-lbl">{t('JANG DAVOMIYLIGI', 'ДЛИТЕЛЬНОСТЬ БОЯ')}</div>
              <div className="arcade-seg-pills">
                {(
                  [
                    ['fast', t('TEZ', 'БЫСТРО')],
                    ['normal', t('ODDIY', 'ОБЫЧНО')],
                    ['long', t('UZOQ', 'ДОЛГО')],
                  ] as Array<[DurationPreset, string]>
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    className={durationPreset === key ? 'active' : ''}
                    onClick={() => {
                      setDurationPreset(key);
                      playClick(sfxEnabled);
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="arcade-cfg-hint">
                {t(
                  `Har bir jangchida ${HP_PRESETS[durationPreset]} HP • Kombo seriya zarbani 2× oshiradi`,
                  `У каждого бойца ${HP_PRESETS[durationPreset]} HP • Серия комбо усиливает урон`
                )}
              </p>
            </div>

            <button
              type="button"
              className="arcade-cta-big"
              onClick={() => {
                playClick(sfxEnabled);
                if (mode === 'online_duel') {
                  setDuelError('');
                  setStage('duel_room');
                } else {
                  setStage('select');
                }
              }}
            >
              {mode === 'online_duel'
                ? t('🌐 ID BILAN DUELGA KIRISH', '🌐 ВОЙТИ В ОНЛАЙН ДУЭЛЬ (ID)')
                : t('JANGCHINI TANLASH', 'ВЫБРАТЬ БОЙЦА')}
            </button>
          </div>
        </section>
      </div>
    );
  }

  // ============================================================================
  // STAGE 2B: ONLINE 1v1 ID DUEL MATCHMAKING ROOM (2 DEVICES / 2 WINDOWS!)
  // ============================================================================
  if (stage === 'duel_room') {
    const copyDuelInvite = async (asLink: boolean) => {
      if (!duelRoom) return;
      const shareText = asLink
        ? `${window.location.origin}${window.location.pathname}?duel=${duelRoom.code}`
        : duelRoom.code;
      try {
        await navigator.clipboard.writeText(shareText);
        setDuelCopied(true);
        playPickup(sfxEnabled);
        window.setTimeout(() => setDuelCopied(false), 1800);
      } catch {
        // ignore clipboard error
      }
    };

    return (
      <div className="minigame-shell arcade-shell">
        <header className="minigame-head">
          <button
            type="button"
            className="mini-back-btn"
            onClick={() => {
              playClick(sfxEnabled);
              setDuelRoom(null);
              setDuelRole(null);
              setDuelError('');
              setStage('lobby');
            }}
          >
            ← {t('ORQAGA', 'НАЗАД')}
          </button>
          <div className="minigame-title-wrap">
            <span className="mini-badge mint">🌐 {t('ONLAYN ID DUEL (2 QURILMA)', 'ОНЛАЙН ID ДУЭЛЬ (2 ОКНА)')}</span>
            <span className="mini-sub">
              {t(
                'Alohida ekran • Bitta umumiy test • Har biri pramoy ketadi!',
                'Отдельные экраны • Один общий тест • Каждый идёт в своём темпе!'
              )}
            </span>
          </div>
          <div className="lang-pills">
            {allLangs.map(([cl, label]) => (
              <button
                key={cl}
                type="button"
                className={codeLang === cl ? 'active' : ''}
                onClick={() => {
                  onChangeCodeLang(cl);
                  playClick(sfxEnabled);
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </header>

        {/* Compact Fighter & Profile Strip */}
        <section className="duel-hero-bar">
          <div className="duel-me-preview">
            <img src={p1Fighter.image} alt={p1Fighter.name[lang]} />
            <div className="duel-me-fields">
              <label>{t('SIZNING ISMINGIZ', 'ВАШЕ ИМЯ')}</label>
              <input
                className="select-name-input p1"
                value={p1Name}
                maxLength={18}
                onChange={e => setP1Name(e.target.value)}
              />
              <div className="duel-skin-row">
                {([1, 2, 3] as const).map(lv => (
                  <button
                    key={lv}
                    type="button"
                    className={`sel-tier-btn ${selectedSkinTier === lv ? 'active' : ''} ${lv === 3 ? 'red' : ''}`}
                    onClick={() => {
                      setSelectedSkinTier(lv);
                      playClick(sfxEnabled);
                    }}
                  >
                    LVL {lv}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="duel-roster-strip">
            {heroRoster.map(f => (
              <button
                key={f.id}
                type="button"
                className={`roster-tile ${p1FighterId === f.id ? 'sel-p1' : ''}`}
                onClick={() => {
                  setP1FighterId(f.id);
                  playClick(sfxEnabled);
                }}
              >
                <div className="roster-thumb-wrap">
                  <img src={f.image} alt={f.name[lang]} />
                </div>
                <span>{f.name[lang]}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Two Action Cards: HOST (Create ID) vs GUEST (Accept ID) */}
        <div className="duel-cards-grid">
          {/* HOST CARD */}
          <div className="duel-action-card host">
            <div className="duel-card-kicker">01 / HOST</div>
            <h3>⚔️ {t('Do‘stingizni duelga chaqirish', 'Вызвать друга на дуэль')}</h3>
            <p>
              {t(
                'Noyob 4 xonali ID yarating va do‘stingizga ayting. Ikkalangizga bitta umumiy test beriladi, lekin har kim o‘z ekranida mustaqil (pramoy) urishadi!',
                'Создайте 4-значный ID и передайте другу. У вас будет один общий тест, но каждый сражается на своём экране в прямом эфире!'
              )}
            </p>

            {duelRoom && duelRole === 'host' && duelRoom.status === 'waiting' ? (
              <div className="duel-waiting-box">
                <div className="duel-code-label">{t('SIZNING DUEL ID RAQAMINGIZ', 'ВАШ ID ДУЭЛИ')}</div>
                <div className="duel-code-big">
                  {duelRoom.code.split('').join(' ')}
                </div>
                <div className="duel-copy-row">
                  <button type="button" className="btn-mint" onClick={() => void copyDuelInvite(false)}>
                    📋 {duelCopied ? t('Nusxalandi ✓', 'Скопировано ✓') : t('ID nusxalash', 'Копировать ID')}
                  </button>
                  <button type="button" className="btn-ghost" onClick={() => void copyDuelInvite(true)}>
                    🔗 {t('Havola nusxalash', 'Копировать ссылку')}
                  </button>
                </div>
                <div className="duel-pulse-wait">
                  <span className="pulse-dot" />
                  <span>
                    {t(
                      `Do‘stingiz #${duelRoom.code} ID ni kiritishi kutilmoqda...`,
                      `Ожидаем, пока друг введёт ID #${duelRoom.code}...`
                    )}
                  </span>
                </div>
              </div>
            ) : (
              <button
                type="button"
                className="arcade-cta-big launch"
                disabled={duelBusy}
                onClick={() => void createOnlineDuel()}
              >
                ✨ {duelBusy ? t('Yaratilmoqda...', 'Создание...') : t('DUEL ID YARATISH', 'СОЗДАТЬ ID ДУЭЛИ')}
              </button>
            )}
          </div>

          {/* GUEST CARD */}
          <div className="duel-action-card guest">
            <div className="duel-card-kicker mint">02 / JOIN</div>
            <h3>🔗 {t('ID bilan duelni qabul qilish', 'Принять дуэль по ID')}</h3>
            <p>
              {t(
                'Do‘stingiz yaratgan 4 xonali Duel ID ni kiriting — darhol bitta umumiy testli jonli jangga ulanasiz!',
                'Введите 4-значный ID, который создал ваш друг — вы мгновенно подключитесь к бою!'
              )}
            </p>

            <div className="duel-join-row">
              <input
                className="duel-id-input"
                placeholder="4829"
                maxLength={8}
                value={joinCodeInput}
                onChange={e => setJoinCodeInput(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                onKeyDown={e => e.key === 'Enter' && void joinOnlineDuel()}
              />
              <button
                type="button"
                className="arcade-cta-big sm"
                disabled={duelBusy || joinCodeInput.trim().length < 4}
                onClick={() => void joinOnlineDuel()}
              >
                ⚔️ {t('QABUL QILISH', 'ПРИНЯТЬ')}
              </button>
            </div>

            {duelError && <div className="duel-err-banner">⚠️ {duelError}</div>}

            <div className="duel-info-tip">
              💡{' '}
              {t(
                'Maslahat: Bitta kompyuterda 2 ta brauzer oynasini ochib ham darhol sinab ko‘rishingiz mumkin!',
                'Совет: Можно протестировать прямо сейчас, открыв 2 вкладки браузера!'
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // STAGE 2: SPLIT ARCADE FIGHTER SELECT (SCREENSHOT #7!)
  // ============================================================================
  if (stage === 'select') {
    return (
      <div className="minigame-shell arcade-shell">
        <header className="minigame-head">
          <button
            type="button"
            className="mini-back-btn"
            onClick={() => {
              playClick(sfxEnabled);
              setStage('lobby');
            }}
          >
            ← {t('ORQAGA', 'НАЗАД')}
          </button>
          <div className="minigame-title-wrap">
            <span className="mini-badge purple">
              {mode === '2p'
                ? t('2 O‘YINCHI DUEL', 'ДУЭЛЬ 2 ИГРОКА')
                : mode === 'survival'
                  ? t('OMON QOLISH ∞', 'ВЫЖИВАНИЕ ∞')
                  : mode === 'blitz'
                    ? t('BLITS 60s', 'БЛИЦ 60с')
                    : mode === 'tournament'
                      ? t('TURNIR KUBOGI', 'ТУРНИР')
                      : t('BOT / BOSS JANGI', 'БОЙ С БОТОМ')}
            </span>
            <span className="mini-sub">
              {t('Arena:', 'Арена:')} {arenaTheme.name[lang]}
            </span>
          </div>
          <div className="lang-pills">
            {allLangs.map(([cl, label]) => (
              <button key={cl} type="button" className={codeLang === cl ? 'active' : ''} onClick={() => onChangeCodeLang(cl)}>
                {label}
              </button>
            ))}
          </div>
        </header>

        <div className="select-split-grid">
          {/* LEFT PLAYER 1 COLUMN */}
          <div className="select-col left">
            <input
              className="select-name-input p1"
              value={p1Name}
              maxLength={18}
              onChange={e => setP1Name(e.target.value)}
              aria-label="Player 1 Name"
            />
            <div className="select-name-hint">{t('ISMINGNI YOZ VA JANGCHINI TANLA', 'ВВЕДИ ИМЯ И ВЫБЕРИ БОЙЦА')}</div>

            {/* Full-Body Free-Standing Transparent Hero on Scenic Arena Backdrop! */}
            <div className="select-stage-preview" style={{ backgroundImage: arenaTheme.gradient }}>
              <img src={arenaTheme.bgImage} alt="" className="select-bg-photo" aria-hidden="true" />
              <div className="select-floor-line" style={{ borderColor: arenaTheme.floorColor }} />
              <button
                type="button"
                className="arena-nav-arr left"
                onClick={() => {
                  setArenaIdx(i => (i + ARENA_THEMES.length - 1) % ARENA_THEMES.length);
                  playClick(sfxEnabled);
                }}
              >
                ‹
              </button>
              <button
                type="button"
                className="arena-nav-arr right"
                onClick={() => {
                  setArenaIdx(i => (i + 1) % ARENA_THEMES.length);
                  playClick(sfxEnabled);
                }}
              >
                ›
              </button>
              <img src={p1Fighter.image} alt={p1Fighter.name[lang]} className="select-fullbody-sprite" />
              <span className="arena-pill-tag">{arenaTheme.name[lang]}</span>
              {/* LVL 0 / LVL 2 / RED LVL 3 Skin Selector (Screenshot #7!) */}
              <div className="select-tier-strip">
                {([1, 2, 3] as const).map(lv => (
                  <button
                    key={lv}
                    type="button"
                    className={`sel-tier-btn ${selectedSkinTier === lv ? 'active' : ''} ${lv === 3 ? 'red' : ''}`}
                    onClick={() => {
                      setSelectedSkinTier(lv);
                      playClick(sfxEnabled);
                    }}
                    title={lv === 3 ? t('Qizil LVL 3 qiyofa!', 'Красный облик LVL 3!') : `LVL ${lv}`}
                  >
                    {lv}
                  </button>
                ))}
              </div>
            </div>

            <div className="select-fighter-heading">
              <strong>{p1Fighter.name[lang].toUpperCase()}</strong>
              <span>
                {getFighterTrait(p1Fighter.id).badge[lang]} ·{' '}
                {selectedSkinTier === 3
                  ? t('🔥 LVL 3 (+35% Zarba, +350 HP)', '🔥 LVL 3 (+35% Урон, +350 HP)')
                  : selectedSkinTier === 2
                    ? t('⚡ LVL 2 (+15% Zarba, +150 HP)', '⚡ LVL 2 (+15% Урон, +150 HP)')
                    : 'LVL 1'}
              </span>
            </div>

            <div className="select-roster-grid">
              {(() => {
                const dailyTrialId = getDailyTrialHeroId();
                const allFreeMode = mode === '2p' || mode === 'blitz';
                const ownedSet = new Set([...ownedHeroIds, hero.id, ...FREE_STARTER_IDS]);
                return heroRoster.map(f => {
                  const isTrial = !allFreeMode && !ownedSet.has(f.id) && f.id === dailyTrialId;
                  const unlocked = allFreeMode || ownedSet.has(f.id) || isTrial;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      className={`roster-tile ${p1FighterId === f.id ? 'sel-p1' : ''}`}
                      style={!unlocked ? { opacity: 0.52 } : undefined}
                      title={
                        !unlocked
                          ? t('Do‘kondan Bit bilan oching!', 'Откройте в Лавке за Биты!')
                          : isTrial
                            ? t('🎁 Bugungi bepul sinov qahramoni!', '🎁 Бесплатный герой дня!')
                            : getFighterTrait(f.id).badge[lang]
                      }
                      onClick={() => {
                        if (!unlocked) {
                          playError(sfxEnabled);
                          return;
                        }
                        setP1FighterId(f.id);
                        playClick(sfxEnabled);
                      }}
                    >
                      <div className="roster-thumb-wrap" style={{ position: 'relative' }}>
                        <img src={f.image} alt={f.name[lang]} />
                        {!unlocked && (
                          <span style={{ position: 'absolute', top: 2, right: 2, fontSize: 11 }}>🔒</span>
                        )}
                        {isTrial && (
                          <span style={{ position: 'absolute', top: 2, right: 2, fontSize: 11 }}>🎁</span>
                        )}
                      </div>
                      <span>{f.name[lang]}</span>
                    </button>
                  );
                });
              })()}
            </div>
          </div>

          {/* CENTER VS DIAMOND */}
          <div className="select-vs-center">
            <div className="vs-diamond">VS</div>
          </div>

          {/* RIGHT PLAYER 2 / BOT / BOSS COLUMN */}
          <div className="select-col right">
            {mode === '2p' ? (
              <>
                <input
                  className="select-name-input p2"
                  value={p2Name}
                  maxLength={18}
                  onChange={e => setP2Name(e.target.value)}
                  aria-label="Player 2 Name"
                />
                <div className="select-name-hint">{t('2-O‘YINCHI (DO‘STING) • [J K L ;]', 'ИГРОК 2 (ДРУГ) • [J K L ;]')}</div>
              </>
            ) : (
              <>
                <div className="select-bot-title">{mode === 'survival' ? t('TO‘LQIN #1', 'ВОЛНА #1') : 'BOT / BOSS'}</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.06em', color: '#94a3b8' }}>
                    {t('BOT KUCHI:', 'СИЛА БОТА:')}
                  </span>
                  <div className="arcade-seg-pills small">
                  {(
                    [
                      ['easy', t('OSON', 'ЛЕГКО')],
                      ['medium', t('O‘RTA', 'СРЕДНЕ')],
                      ['hard', t('QIYIN', 'СЛОЖНО')],
                    ] as Array<['easy' | 'medium' | 'hard', string]>
                  ).map(([k, lbl]) => (
                    <button
                      key={k}
                      type="button"
                      className={botAiLevel === k ? 'active' : ''}
                      onClick={() => {
                        setBotAiLevel(k);
                        playClick(sfxEnabled);
                      }}
                    >
                      {lbl}
                    </button>
                  ))}
                  </div>
                </div>
              </>
            )}

            <div className="select-stage-preview right" style={{ backgroundImage: arenaTheme.gradient }}>
              <img src={arenaTheme.bgImage} alt="" className="select-bg-photo" aria-hidden="true" />
              <div className="select-floor-line" style={{ borderColor: arenaTheme.accentRight }} />
              <img
                src={p2Fighter.image}
                alt={p2Fighter.name[lang]}
                className={`select-fullbody-sprite ${p2Fighter.kind === 'hero' ? 'flip-x' : ''}`}
              />
              {p2Fighter.kind === 'boss' && (
                <span className="arena-pill-tag boss">🪙 +{p2Fighter.bitReward} {t('Bit', 'Бит')}</span>
              )}
            </div>

            <div className="select-fighter-heading">
              <strong style={{ color: p2Fighter.accent }}>{p2Fighter.name[lang].toUpperCase()}</strong>
              <span>{p2Fighter.weaponTag[lang]}</span>
            </div>

            <div className="select-roster-grid opp">
              {opponentRoster.map(f => {
                const done = f.bossId ? defeatedIds.includes(f.bossId) : false;
                return (
                  <button
                    key={f.id}
                    type="button"
                    className={`roster-tile ${p2FighterId === f.id ? 'sel-p2' : ''} ${done ? 'defeated' : ''}`}
                    onClick={() => {
                      setP2FighterId(f.id);
                      playClick(sfxEnabled);
                    }}
                  >
                    <div className="roster-thumb-wrap">
                      <img src={f.image} alt={f.name[lang]} />
                    </div>
                    <span>{done ? `✓ ${f.name[lang]}` : f.name[lang]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="select-launch-bar">
          <button type="button" className="arcade-cta-big launch" onClick={() => launchMatch({ wave: 1, tourneyRound: 1 })}>
            ⚔️ {t('TAYYOR — JANGNI BOSHLASH!', 'ГОТОВ — НАЧАТЬ БОЙ!')}
          </button>
        </div>
      </div>
    );
  }

  // ============================================================================
  // STAGE 3: LIVE SPLIT-SCREEN & ONLINE ID DUEL BATTLE ARENA
  // ============================================================================
  const isOnline = mode === 'online_duel' && Boolean(duelRoom) && Boolean(duelRole);
  const myOnline = isOnline && duelRoom ? (duelRole === 'host' ? duelRoom.host : duelRoom.guest) : null;
  const oppOnline = isOnline && duelRoom ? (duelRole === 'host' ? duelRoom.guest : duelRoom.host) : null;

  const leftFighter =
    isOnline && myOnline ? resolveFighterById(myOnline.fighterId, myOnline.skinTier) : p1Fighter;
  const rightFighter =
    isOnline && oppOnline ? resolveFighterById(oppOnline.fighterId, oppOnline.skinTier) : p2Fighter;

  const leftName = isOnline && myOnline ? myOnline.name : p1Name;
  const rightDisplayName =
    isOnline && oppOnline ? oppOnline.name : mode === '2p' ? p2Name : p2Fighter.name[lang];

  const dispHp1 = isOnline && myOnline ? myOnline.hp : hp1;
  const dispMaxHp1 = isOnline && duelRoom ? duelRoom.maxHp : maxHpP1;
  const dispCombo1 = isOnline && myOnline ? myOnline.combo : combo1;

  const dispHp2 = isOnline && oppOnline ? oppOnline.hp : hp2;
  const dispMaxHp2 = isOnline && duelRoom ? duelRoom.maxHp : maxHpP2;
  const dispCombo2 = isOnline && oppOnline ? oppOnline.combo : combo2;

  const effectiveOutcome: 'none' | 'p1_win' | 'p2_win' =
    isOnline && duelRoom
      ? duelRoom.status === 'finished' && duelRoom.winner
        ? duelRoom.winner === duelRole
          ? 'p1_win'
          : 'p2_win'
        : 'none'
      : battleOutcome;

  const displayedOnlineIdx =
    isOnline && p1Feedback && typeof p1Feedback.qIdx === 'number'
      ? p1Feedback.qIdx
      : myOnline?.qIdx ?? 0;
  const activeLeftQ: GeneratedQuestion =
    isOnline && duelDeck[displayedOnlineIdx] ? duelDeck[displayedOnlineIdx] : p1Q;

  return (
    <div className="minigame-shell arcade-battle-shell">
      {/* TOP ARCADE HUD BAR (Segmented HP + VS + MENYU Pause!) */}
      <div className="arc-top-hud">
        <div className="arc-hud-player left">
          <div className="arc-avatar-sq p1">
            <img src={leftFighter.image} alt={leftName} />
          </div>
          <div className="arc-hp-col">
            {renderSegments(dispHp1, dispMaxHp1, 'purple')}
            <div className="arc-hp-meta">
              <strong>{leftName.toUpperCase()}</strong>
              <span className="hp-num purple">{dispHp1} HP</span>
              <span className="combo-txt">COMBO ×{dispCombo1}</span>
            </div>
          </div>
        </div>

        <div className="arc-hud-center">
          <div className="vs-diamond sm">VS</div>
          <button
            type="button"
            className="arc-menu-btn"
            onClick={() => {
              playClick(sfxEnabled);
              setPaused(true);
            }}
          >
            {t('MENYU', 'МЕНЮ')}
          </button>
        </div>

        <div className="arc-hud-player right">
          <div className="arc-hp-col right">
            {renderSegments(dispHp2, dispMaxHp2, 'mint')}
            <div className="arc-hp-meta right">
              <span className="combo-txt">COMBO ×{dispCombo2}</span>
              <span className="hp-num mint">{dispHp2} HP</span>
              <strong>{rightDisplayName.toUpperCase()}</strong>
            </div>
          </div>
          <div className="arc-avatar-sq p2">
            <img src={rightFighter.image} alt={rightDisplayName} />
          </div>
        </div>
      </div>

      {/* FULL-WIDTH SCENIC BATTLE STAGE — FREE-STANDING TRANSPARENT FIGHTERS! */}
      <div className="arc-stage-canvas" style={{ backgroundImage: arenaTheme.gradient }}>
        <img src={arenaTheme.bgImage} alt="" className="arc-stage-bg-photo" aria-hidden="true" />
        <div className="arc-stage-floor" style={{ borderTopColor: arenaTheme.floorColor }} aria-hidden="true" />

        {/* Round / Mode Badge */}
        <div className="arc-round-pill">
          {isOnline && duelRoom
            ? `🌐 ID #${duelRoom.code} • ${t('UMUMIY TEST', 'ОБЩИЙ ТЕСТ')}`
            : mode === 'blitz'
              ? `⚡ BLITS • ${blitzLeft}s`
              : mode === 'survival'
                ? `♾️ ${t(`${survivalWave}-TO‘LQIN`, `ВОЛНА ${survivalWave}`)}`
                : mode === 'tournament'
                  ? tournamentRound === 2
                    ? `🏆 ${t('FINAL', 'ФИНАЛ')}`
                    : `🏆 ${t('YARIM FINAL', 'ПОЛУФИНАЛ')}`
                  : `${roundNum}-${t('RAUND', 'РАУНД')}`}
        </div>

        {/* Dramatic FIGHT! Zoom Splash */}
        {fightSplash && <div className="arc-fight-splash">FIGHT!</div>}

        {/* Free-Standing Transparent Left & Right Fighters (ZERO Square Boxes!) */}
        <div className="arc-fighters-floor">
          <div className={`arc-char left ${lungeSide === 'left' ? 'lunge-r' : ''} ${shakeSide === 'left' ? 'hit-shake' : ''}`}>
            <img src={leftFighter.image} alt={leftName} className="arc-char-sprite p1-glow" />
            <span className="arc-char-shadow" />
            <span className="arc-nameplate p1">{leftName}</span>
          </div>

          {/* Plasma Slash Beam & Floating Damage Number */}
          {strikeFx && (
            <div className={`strike-fx ${strikeFx.dir} ${strikeFx.crit ? 'crit' : ''}`}>
              <div className="strike-beam" />
              <div className="strike-dmg">{strikeFx.label}</div>
            </div>
          )}

          <div className={`arc-char right ${lungeSide === 'right' ? 'lunge-l' : ''} ${shakeSide === 'right' ? 'hit-shake' : ''}`}>
            <img
              src={rightFighter.image}
              alt={rightDisplayName}
              className={`arc-char-sprite p2-glow ${rightFighter.kind === 'hero' ? 'flip-x' : ''}`}
            />
            <span className="arc-char-shadow" />
            <span className="arc-nameplate p2">{mode === '2p' || isOnline ? rightDisplayName : 'BOT'}</span>
          </div>
        </div>
      </div>

      {/* Dedicated Tactical MANA Skill Strip BELOW Stage (Never overlaps Fighter Nameplates!) */}
      {effectiveOutcome === 'none' && (
        <div className="arc-mana-strip">
          <button
            type="button"
            className={`skill-btn ${super1 ? 'armed' : ''}`}
            disabled={mana1 < 8 || super1 || paused}
            onClick={useSuper}
          >
            ⚡ 2× {t('Zarba', 'Удар')} <small>({mana1}/8)</small>
          </button>
          <button
            type="button"
            className="skill-btn cyan"
            disabled={mana1 < 6 || elim1.length > 0 || paused}
            onClick={useFifty}
          >
            🛡 50/50 <small>(6)</small>
          </button>
        </div>
      )}

      {/* BOTTOM BATTLE DECK: OUTCOME / ONLINE PRIVATE DECK / LOCAL 2P DISTINCT DECK / BOT */}
      {effectiveOutcome !== 'none' ? (
        <div className="arc-outcome-card">
          <h2>
            {effectiveOutcome === 'p1_win'
              ? `🏆 ${leftName.toUpperCase()} — ${t('NOKAUT! G‘ALABA!', 'НОКАУТ! ПОБЕДА!')}`
              : `💥 ${rightDisplayName.toUpperCase()} ${t('G‘ALABA QOZONDI!', 'ПОБЕДИЛ!')}`}
          </h2>
          <p>
            {isOnline && duelRoom && myOnline && oppOnline
              ? t(
                  `Natija: Siz ${myOnline.correct}✓ / ${myOnline.wrong}✗ (${myOnline.qIdx}-savol) vs ${oppOnline.name} ${oppOnline.correct}✓ / ${oppOnline.wrong}✗ (${oppOnline.qIdx}-savol). ${effectiveOutcome === 'p1_win' ? '+6 Bit yutdingiz!' : '+2 Bit ishtirok bonusi!'}`,
                  `Счёт: Вы ${myOnline.correct}✓ / ${myOnline.wrong}✗ (№${myOnline.qIdx}) vs ${oppOnline.name} ${oppOnline.correct}✓ / ${oppOnline.wrong}✗ (№${oppOnline.qIdx}). ${effectiveOutcome === 'p1_win' ? '+6 Бит за победу!' : '+2 Бита за участие!'}`
                )
              : effectiveOutcome === 'p1_win'
                ? mode === 'survival'
                  ? t(`To‘lqin #${survivalWave} tozalandi! +Bit va +35% HP tiklandi — davom eting!`, `Волна #${survivalWave} пройдена! +Бит и +35% HP!`)
                  : mode === 'tournament' && tournamentRound === 1
                    ? t('Yarim finaldan o‘tdingiz! Endi FINAL kubogi uchun kurashing!', 'Вы в ФИНАЛЕ! Сразитесь за кубок (+12 Бит)!')
                    : t('Ajoyib jang! Bit mukofotlari hisobingizga qo‘shildi.', 'Отличный бой! Биты начислены на ваш баланс.')
                : t('Taslim bo‘lmang — yangi savollar bilan darhol revansh oling!', 'Не сдавайтесь — возьмите реванш с новыми задачами!')}
          </p>
          <div className="arena-res-actions">
            {isOnline && duelRoom ? (
              <button
                type="button"
                className="arcade-cta-big sm"
                disabled={duelBusy}
                onClick={() => void requestOnlineRematch()}
              >
                🔥 {t(`XUDDI SHU ID (#${duelRoom.code}) DA REVANSH`, `РЕВАНШ В КОМНАТЕ #${duelRoom.code}`)}
              </button>
            ) : effectiveOutcome === 'p1_win' && mode === 'survival' ? (
              <button type="button" className="arcade-cta-big sm" onClick={() => launchMatch({ wave: survivalWave + 1 })}>
                ♾️ {t(`Keyingi To‘lqin #${survivalWave + 1} →`, `Следующая волна #${survivalWave + 1} →`)}
              </button>
            ) : effectiveOutcome === 'p1_win' && mode === 'tournament' && tournamentRound === 1 ? (
              <button
                type="button"
                className="arcade-cta-big sm"
                onClick={() => launchMatch({ tourneyRound: 2, forcedOpponentId: tournamentFinalist.id })}
              >
                🏆 {t('FINAL JANGIGA CHIQISH →', 'ВЫЙТИ В ФИНАЛ →')}
              </button>
            ) : (
              <button type="button" className="arcade-cta-big sm" onClick={() => launchMatch({ wave: 1, tourneyRound: 1 })}>
                ⚔️ {t('QAYTADAN JANG', 'РЕВАНШ')}
              </button>
            )}
            {!isOnline && (
              <button type="button" className="btn-ghost" onClick={() => setStage('select')}>
                {t('Jangchi almashtirish', 'Сменить бойца')}
              </button>
            )}
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setDuelRoom(null);
                setDuelRole(null);
                setStage('lobby');
              }}
            >
              {t('Rejimlar menyusi', 'Меню режимов')}
            </button>
          </div>
        </div>
      ) : (
        <div className={`arc-split-questions ${isOnline ? 'online-duel-layout' : ''}`}>
          {/* LEFT PANEL: YOUR QUESTION [1 2 3 4] */}
          <div className="arc-q-panel p1">
            <div className="arc-q-head">
              <span className="arc-q-player p1">
                {leftName}
                {isOnline && myOnline && (
                  <em className="q-stream-pill online">
                    🌐 {t(`UMUMIY TEST #${myOnline.qIdx + 1}`, `ОБЩИЙ ТЕСТ #${myOnline.qIdx + 1}`)}
                  </em>
                )}
                {mode === '2p' && (
                  <em className="q-stream-pill local">
                    🔒 {t(`ALOHIDA #${p1QNum}`, `СВОЯ #${p1QNum}`)} • {p1Q.topic}
                  </em>
                )}
              </span>
              {!isOnline && (
                <>
                  <div className="arc-q-timer-track">
                    <div className="arc-q-timer-fill p1" style={{ width: `${(p1Clock / 12) * 100}%` }} />
                  </div>
                  <strong className="arc-q-sec">{p1Clock}</strong>
                </>
              )}
              {isOnline && myOnline && (
                <strong className="arc-q-sec" style={{ color: '#42f0a0', fontSize: 12 }}>
                  ⚡ {t('PRAMOY', 'LIVE')}
                </strong>
              )}
            </div>

            <div className="arc-q-title">
              <span className="q-lang-tag">{activeLeftQ.lang.toUpperCase()}</span>
              <span>{activeLeftQ.prompt[lang]}</span>
            </div>
            <pre className="arc-q-code">{activeLeftQ.code}</pre>

            <div className="arc-q-opts">
              {activeLeftQ.options.map((opt, idx) => {
                const hidden = elim1.includes(idx);
                let cls = 'arc-opt p1';
                if (hidden) cls += ' eliminated';
                else if (p1Feedback) {
                  if (idx === activeLeftQ.answerIndex) cls += ' ok';
                  else if (idx === p1Feedback.idx) cls += ' bad';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    className={cls}
                    disabled={hidden}
                    onClick={() => (isOnline ? void submitOnlineAnswer(idx) : answerP1(idx))}
                  >
                    <span className="arc-key p1">{idx + 1}</span>
                    <span>{hidden ? '—' : opt}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* RIGHT PANEL: ONLINE OPPONENT RADAR | LOCAL P2 DISTINCT QUESTION | AI BOT */}
          {isOnline && duelRoom && myOnline && oppOnline ? (
            <div className="arc-q-panel p2 bot-panel">
              <div className="arc-q-head">
                <span className="arc-q-player p2">
                  <span className="live-dot-inline" /> {oppOnline.name}
                </span>
                <strong className="arc-q-sec" style={{ color: '#42f0a0', fontSize: 12 }}>
                  #{oppOnline.qIdx + 1}
                </strong>
              </div>

              <div className="duel-opp-radar">
                <div className="dor-row">
                  <span>{t('Raqib holati', 'Статус соперника')}</span>
                  <strong>{t(`Savol #${oppOnline.qIdx + 1} da urishmoqda`, `На вопросе #${oppOnline.qIdx + 1}`)}</strong>
                </div>
                <div className="dor-compare">
                  <div>
                    <small>{leftName}</small>
                    <strong>
                      {myOnline.correct}✓ · {myOnline.wrong}✗
                    </strong>
                  </div>
                  <div>
                    <small>{oppOnline.name}</small>
                    <strong>
                      {oppOnline.correct}✓ · {oppOnline.wrong}✗
                    </strong>
                  </div>
                </div>
                <div className="dor-note">
                  🔒{' '}
                  {t(
                    'Alohida ekranlar: javoblar yashirin, lekin ikkalangiz ham bitta testdan pramoy ketayapsiz!',
                    'Отдельные экраны: ответы скрыты, но оба решаете один общий тест в реальном времени!'
                  )}
                </div>
              </div>

              <div className="combat-log-list">
                {duelRoom.logs.map(entry => (
                  <div
                    key={entry.seq}
                    className={`clog-row ${
                      entry.side === 'sys' ? 'sys' : entry.side === duelRole ? 'left' : 'right'
                    }`}
                  >
                    {entry.text}
                  </div>
                ))}
              </div>
            </div>
          ) : mode === '2p' ? (
            <div className="arc-q-panel p2">
              <div className="arc-q-head">
                <span className="arc-q-player p2">
                  {p2Name}
                  <em className="q-stream-pill local p2">
                    🔒 {t(`ALOHIDA #${p2QNum}`, `СВОЯ #${p2QNum}`)} • {p2Q.topic}
                  </em>
                </span>
                <div className="arc-q-timer-track">
                  <div className="arc-q-timer-fill p2" style={{ width: `${(p2Clock / 12) * 100}%` }} />
                </div>
                <strong className="arc-q-sec">{p2Clock}</strong>
              </div>

              <div className="arc-q-title">
                <span className="q-lang-tag">{p2Q.lang.toUpperCase()}</span>
                <span>{p2Q.prompt[lang]}</span>
              </div>
              <pre className="arc-q-code">{p2Q.code}</pre>

              <div className="arc-q-opts">
                {p2Q.options.map((opt, idx) => {
                  const keys = ['J', 'K', 'L', ';'];
                  let cls = 'arc-opt p2';
                  if (p2Feedback) {
                    if (idx === p2Q.answerIndex) cls += ' ok';
                    else if (idx === p2Feedback.idx) cls += ' bad';
                  }
                  return (
                    <button key={idx} type="button" className={cls} onClick={() => answerP2(idx)}>
                      <span className="arc-key p2">{keys[idx]}</span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="arc-q-panel p2 bot-panel">
              <div className="arc-q-head">
                <span className="arc-q-player p2">{rightDisplayName}</span>
                <div className="arc-q-timer-track">
                  <div className="arc-q-timer-fill bot" style={{ width: `${Math.min(100, botCharge)}%` }} />
                </div>
                <strong className="arc-q-sec">{Math.round(botCharge)}%</strong>
              </div>

              <div className="bot-status-box">
                <span>🤖 {t('Raqib hujumga tayyorlanmoqda...', 'Соперник заряжает атаку...')}</span>
                <small>
                  {mode === 'survival'
                    ? t(`To‘lqin #${survivalWave} • Cheksiz Arena`, `Волна #${survivalWave} • Бесконечный режим`)
                    : `${t('AI darajasi:', 'Сложность ИИ:')} ${botAiLevel.toUpperCase()}`}
                </small>
              </div>

              {mode === 'tournament' && (
                <div className="tourney-mini-box">
                  <div className={tournamentRound === 1 ? 't-row active' : 't-row done'}>
                    <span>1/2</span>
                    <strong>{p1Name} vs {bossRoster[1].name[lang]}</strong>
                    <span>{tournamentRound === 2 ? '✓' : '⚔️'}</span>
                  </div>
                  <div className={tournamentRound === 2 ? 't-row active' : 't-row'}>
                    <span>🏆</span>
                    <strong>{t('Final:', 'Финал:')} vs {tournamentFinalist.name[lang]}</strong>
                    <span>+12 🪙</span>
                  </div>
                </div>
              )}

              <div className="combat-log-list">
                {combatLog.map(entry => (
                  <div key={entry.id} className={`clog-row ${entry.side}`}>
                    {entry.text}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* PAUSE MODAL (EXACTLY LIKE SCREENSHOT #9!) */}
      {paused && (
        <div className="modal-backdrop" onClick={() => setPaused(false)}>
          <div className="arcade-pause-modal" onClick={e => e.stopPropagation()}>
            <h2>{t('PAUZA', 'ПАУЗА')}</h2>
            <button type="button" className="pause-btn-mint" onClick={() => { playClick(sfxEnabled); setPaused(false); }}>
              {t('DAVOM ETISH', 'ПРОДОЛЖИТЬ')}
            </button>
            <button
              type="button"
              className="pause-btn-dark"
              onClick={() => {
                setPaused(false);
                if (isOnline) {
                  void requestOnlineRematch();
                } else {
                  launchMatch({ wave: 1, tourneyRound: 1 });
                }
              }}
            >
              {t('QAYTADAN BOSHLASH', 'НАЧАТЬ ЗАНОВО')}
            </button>
            <button
              type="button"
              className="pause-btn-dark"
              onClick={() => {
                playClick(sfxEnabled);
                setPaused(false);
                setDuelRoom(null);
                setDuelRole(null);
                setStage('lobby');
              }}
            >
              {t('JANGDAN CHIQISH', 'ВЫЙТИ ИЗ БОЯ')}
            </button>

            <div className="pause-sliders">
              <label className="pause-slider-row">
                <span>{t('TOVUSHLAR', 'ЗВУКИ')}</span>
                <input type="range" min={0} max={100} value={sfxVol} onChange={e => setSfxVol(Number(e.target.value))} />
              </label>
              <label className="pause-slider-row">
                <span>{t('MUSIQA', 'МУЗЫКА')}</span>
                <input type="range" min={0} max={100} value={bgmVol} onChange={e => setBgmVol(Number(e.target.value))} />
              </label>
              <div className="pause-slider-row">
                <span>{t('TEBRANISH', 'ВИБРАЦИЯ')}</span>
                <button
                  type="button"
                  className={`pause-toggle ${vibrateOn ? 'on' : ''}`}
                  onClick={() => setVibrateOn(v => !v)}
                  aria-label="Toggle vibration"
                >
                  <span />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
