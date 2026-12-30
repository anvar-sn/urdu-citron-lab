import { useEffect, useMemo, useRef, useState } from 'react';
import {
  calculateLevelXp,
  countMeaningfulLines,
  getLevelBiome,
  getLevelById,
  HALL_BIOME_LIST,
  HALL_BIOMES,
  initialState,
  levels,
  ROBOT_MODELS,
  simulateProgram,
  type CommandName,
  type GameState,
  type HallBiome,
  type Language,
  type Level,
  type RobotModelKind,
} from '../game';
import { Scene } from '../Scene';
import { generateUniqueQuestion, type CodeLang, type GeneratedQuestion } from '../data/questionEngine';
import { playClick, playError, playPickup, playStep, playVictory } from '../sound';

export type LevelRecord = {
  completed: boolean;
  bestXp: number;
  bestSteps: number;
  bestTimeSec: number;
  attemptsUsed: number;
  lastCode: string[];
};

export type RobotSettings = {
  playerName: string;
  lang: Language;
  sound: boolean;
  motion: boolean;
  quality: 'high' | 'low';
};

type VictoryResult = {
  levelId: number;
  earnedXp: number;
  baseXp: number;
  bonusXp: number;
  bitReward: number;
  stepCount: number;
  elapsedSec: number;
  usedLoop: boolean;
};

type Props = {
  sessionId: string;
  sessionDeadline: number;
  codeLang: CodeLang;
  heroImage?: string;
  bits?: number;
  settings: RobotSettings;
  onUpdateSettings: (patch: Partial<RobotSettings>) => void;
  records: Record<number, LevelRecord>;
  rewardedLabIds: number[];
  hackedLabIds: number[];
  onUpdateRecord: (levelId: number, rec: LevelRecord, firstWinBits?: number) => number;
  onBonusQuizBits: (levelId: number, bits: number) => number;
  onResetLab: () => void;
  readMsgIds: string[];
  onMarkRead: (ids: string[]) => void;
  telegramSynced: boolean;
  onExitToHub: () => void;
};

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function formatUuidTwoLines(uuid: string): [string, string] {
  const parts = uuid.split('-');
  if (parts.length >= 5) return [`${parts[0]}-${parts[1]}-${parts[2]}-`, `${parts[3]}-${parts[4]}`];
  const mid = Math.ceil(uuid.length / 2);
  return [uuid.slice(0, mid), uuid.slice(mid)];
}

function FolderIcon({ color, badge }: { color: string; badge?: 'check' | 'star' | 'info' | 'none' }) {
  return (
    <svg viewBox="0 0 80 64" className="folder-svg" aria-hidden="true">
      <path
        d="M6 12 C6 8.7 8.7 6 12 6 H28 L34 13 H68 C71.3 13 74 15.7 74 19 V52 C74 55.3 71.3 58 68 58 H12 C8.7 58 6 55.3 6 52 Z"
        fill={color}
      />
      {badge === 'check' && (
        <g transform="translate(40,36)">
          <circle r="13.5" fill="none" stroke="#18202c" strokeWidth="2.8" />
          <path d="M-6 0.5 L-1.8 4.8 L6.5 -4.2" fill="none" stroke="#18202c" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
      {badge === 'star' && (
        <path
          d="M40 24 L43.4 31.2 L51.4 32.3 L45.6 37.9 L47 45.8 L40 42 L33 45.8 L34.4 37.9 L28.6 32.3 L36.6 31.2 Z"
          fill="none"
          stroke="#151d28"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}
      {badge === 'info' && (
        <g transform="translate(40,36)">
          <circle r="13.5" fill="none" stroke="#18202c" strokeWidth="2.8" />
          <circle cx="0" cy="-5.2" r="1.8" fill="#18202c" />
          <line x1="0" y1="-1" x2="0" y2="6.8" stroke="#18202c" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

function GearIcon() {
  return (
    <svg viewBox="0 0 64 64" className="gear-svg" aria-hidden="true">
      <path
        fill="#e3eaf3"
        d="M27.4 6 h9.2 l1.6 7.4 a19.5 19.5 0 0 1 5.1 2.1 l6.6 -4 l6.5 6.5 l-4 6.6 a19.5 19.5 0 0 1 2.1 5.1 L62 31.3 v9.2 l-7.4 1.6 a19.5 19.5 0 0 1 -2.1 5.1 l4 6.6 l-6.5 6.5 l-6.6 -4 a19.5 19.5 0 0 1 -5.1 2.1 L36.6 66 h-9.2 l-1.6 -7.4 a19.5 19.5 0 0 1 -5.1 -2.1 l-6.6 4 l-6.5 -6.5 l4 -6.6 a19.5 19.5 0 0 1 -2.1 -5.1 L2 40.5 v-9.2 l7.4 -1.6 a19.5 19.5 0 0 1 2.1 -5.1 l-4 -6.6 l6.5 -6.5 l6.6 4 a19.5 19.5 0 0 1 5.1 -2.1 Z M32 23.5 a12.5 12.5 0 1 0 0 25 a12.5 12.5 0 1 0 0 -25 Z"
        transform="translate(0,-4)"
      />
    </svg>
  );
}

export function RobotLab3D({
  sessionId,
  sessionDeadline,
  codeLang,
  heroImage,
  bits = 0,
  settings,
  onUpdateSettings,
  records,
  rewardedLabIds,
  hackedLabIds,
  onUpdateRecord,
  onBonusQuizBits,
  onResetLab,
  readMsgIds,
  onMarkRead,
  telegramSynced,
  onExitToHub,
}: Props) {
  const [screen, setScreen] = useState<'desktop' | 'game'>('desktop');
  const [desktopModal, setDesktopModal] = useState<null | 'tasks' | 'bonus' | 'gallery' | 'guide' | 'settings' | 'finish'>(null);
  const [selectedFolder, setSelectedFolder] = useState<'tasks' | 'bonus' | 'gallery' | 'guide' | 'settings'>('tasks');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [copiedId, setCopiedId] = useState(false);

  const [levelId, setLevelId] = useState<number>(1);
  const level: Level = useMemo(() => getLevelById(levelId), [levelId]);

  const [lines, setLines] = useState<string[]>(() => records[1]?.lastCode || []);
  const [selectedLine, setSelectedLine] = useState<number>(0);
  const [simState, setSimState] = useState<GameState>(() => initialState(levels[0]));
  const [cameraAngle, setCameraAngle] = useState<number>(0);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [runningLine, setRunningLine] = useState<number | null>(null);
  const [speedMult, setSpeedMult] = useState<1 | 2>(1);
  const [debugTrace, setDebugTrace] = useState<ReturnType<typeof simulateProgram> | null>(null);
  const [debugCursor, setDebugCursor] = useState<number>(0);
  const [missionStreak, setMissionStreak] = useState<number>(0);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [errorPulse, setErrorPulse] = useState<number>(0);
  const [levelStartedAt, setLevelStartedAt] = useState<number>(() => Date.now());
  const [laserHacked, setLaserHacked] = useState<boolean>(false);
  const [hackModalOpen, setHackModalOpen] = useState<boolean>(false);
  const [hackQ, setHackQ] = useState<GeneratedQuestion | null>(null);
  const [hackFeedback, setHackFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const hackSeenRef = useRef<Set<string>>(new Set());

  const [chatOpen, setChatOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [hallsOpen, setHallsOpen] = useState(false);
  const [mobileHudExpanded, setMobileHudExpanded] = useState(false);
  const [tasksTab, setTasksTab] = useState<'lessons' | 'halls'>('lessons');
  const [robotModel, setRobotModel] = useState<RobotModelKind>('rover');
  const [dismissedToasts, setDismissedToasts] = useState<Record<string, boolean>>({});
  const [victory, setVictory] = useState<VictoryResult | null>(null);

  const currentBiome = useMemo(() => getLevelBiome(level), [level]);
  const currentBiomeMeta = HALL_BIOMES[currentBiome];
  const emergencyLeftSec = level.emergencySec
    ? Math.max(0, level.emergencySec - Math.floor((nowMs - levelStartedAt) / 1000))
    : null;

  const findNextRoomForBiome = (targetBiome: HallBiome): number => {
    for (let id = 11; id < 180; id++) {
      const lvl = getLevelById(id);
      if (getLevelBiome(lvl) === targetBiome && !records[id]?.completed) {
        return id;
      }
    }
    return highestUnlockedInfinite;
  };

  const runCancelRef = useRef(false);
  const timerIdsRef = useRef<number[]>([]);

  const lang = settings.lang;
  const t = (uz: string, ru: string) => (lang === 'UZ' ? uz : ru);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const completedCount = useMemo(
    () => Object.values(records).filter(r => r?.completed).length,
    [records]
  );
  const totalXp = useMemo(
    () => Object.values(records).reduce((sum, r) => sum + (r?.bestXp || 0), 0),
    [records]
  );
  const highestUnlockedInfinite = useMemo(() => {
    const doneIds = Object.entries(records)
      .filter(([, r]) => r?.completed)
      .map(([k]) => Number(k));
    const maxDone = doneIds.length > 0 ? Math.max(...doneIds) : 10;
    return Math.max(11, maxDone + 1);
  }, [records]);
  const currentRecord = records[level.id];
  const attemptsLeft = Math.max(0, level.maxAttempts - (currentRecord?.attemptsUsed || 0));

  const unreadMessages = useMemo(
    () => level.messages.filter(m => !readMsgIds.includes(m.id)),
    [level.messages, readMsgIds]
  );
  const visibleToasts = useMemo(
    () => unreadMessages.filter(m => !dismissedToasts[m.id]),
    [unreadMessages, dismissedToasts]
  );
  const meaningfulLineCount = useMemo(() => countMeaningfulLines(lines.join('\n')), [lines]);

  const clearTimers = () => {
    runCancelRef.current = true;
    timerIdsRef.current.forEach(id => window.clearTimeout(id));
    timerIdsRef.current = [];
  };

  useEffect(() => clearTimers, []);

  const openLevel = (id: number, forcedRobot?: RobotModelKind) => {
    clearTimers();
    const nextLvl = getLevelById(id);
    setLevelId(nextLvl.id);
    setRobotModel(
      forcedRobot ||
        nextLvl.recommendedRobot ||
        (nextLvl.id >= 11 ? HALL_BIOMES[getLevelBiome(nextLvl)].defaultRobot : 'rover')
    );
    const savedLines = records[nextLvl.id]?.lastCode || [];
    setLines(savedLines);
    setSelectedLine(Math.max(0, savedLines.length - 1));
    setSimState(initialState(nextLvl));
    setCameraAngle(0);
    setIsRunning(false);
    setRunningLine(null);
    setDebugTrace(null);
    setDebugCursor(0);
    setLaserHacked(false);
    setHackModalOpen(false);
    setStatusError(null);
    setVictory(null);
    setInfoOpen(false);
    setChatOpen(false);
    setHallsOpen(false);
    setLevelStartedAt(Date.now());
    setDesktopModal(null);
    setScreen('game');
    playClick(settings.sound);
  };

  const openQuizHack = () => {
    setHackQ(generateUniqueQuestion(codeLang, Math.min(5, Math.ceil(level.id / 2)), hackSeenRef.current));
    setHackFeedback(null);
    setHackModalOpen(true);
    playClick(settings.sound);
  };

  const effectiveLevel: Level = useMemo(
    () => (laserHacked ? { ...level, lasers: [] } : level),
    [level, laserHacked]
  );

  const saveDraftLines = (nextLines: string[]) => {
    setLines(nextLines);
    const cur = records[level.id];
    onUpdateRecord(level.id, {
      completed: cur?.completed || false,
      bestXp: cur?.bestXp || 0,
      bestSteps: cur?.bestSteps || 0,
      bestTimeSec: cur?.bestTimeSec || 0,
      attemptsUsed: cur?.attemptsUsed || 0,
      lastCode: nextLines,
    });
  };

  const appendSnippet = (snippetLines: string[]) => {
    if (isRunning) return;
    const next = [...lines];
    if (snippetLines.length === 1 && selectedLine >= 0 && selectedLine < next.length && next[selectedLine].trim() === '') {
      next[selectedLine] = snippetLines[0];
      saveDraftLines(next);
      setSelectedLine(selectedLine);
    } else {
      next.push(...snippetLines);
      saveDraftLines(next);
      setSelectedLine(next.length - 1);
    }
    setStatusError(null);
    playClick(settings.sound);
  };

  const appendCommand = (cmd: CommandName) => {
    if (!level.allowed.includes(cmd)) {
      playError(settings.sound);
      return;
    }
    appendSnippet([`${cmd}();`]);
  };

  const deleteLine = (idx: number) => {
    if (isRunning) return;
    const next = lines.filter((_, i) => i !== idx);
    saveDraftLines(next);
    setSelectedLine(Math.max(0, Math.min(idx, next.length - 1)));
    setStatusError(null);
    playClick(settings.sound);
  };

  const updateLineText = (idx: number, value: string) => {
    if (isRunning) return;
    const next = [...lines];
    while (next.length <= idx) next.push('');
    next[idx] = value;
    while (next.length > idx + 1 && next[next.length - 1] === '') next.pop();
    saveDraftLines(next);
    setStatusError(null);
  };

  const stopExecution = () => {
    clearTimers();
    setIsRunning(false);
    setRunningLine(null);
    setDebugTrace(null);
    setDebugCursor(0);
    setSimState({ ...initialState(effectiveLevel), lasersDisabled: laserHacked || initialState(effectiveLevel).lasersDisabled });
    setStatusError(null);
    playClick(settings.sound);
  };

  const stepDebugOnce = () => {
    if (isRunning) return;
    setStatusError(null);
    let activeTrace = debugTrace;
    let nextIdx = debugCursor;
    if (!activeTrace) {
      try {
        activeTrace = simulateProgram(lines.join('\n'), effectiveLevel, lang);
        setDebugTrace(activeTrace);
        nextIdx = 0;
      } catch (err) {
        setStatusError(err instanceof Error ? err.message : String(err));
        setErrorPulse(p => p + 1);
        playError(settings.sound);
        return;
      }
    }
    if (nextIdx < activeTrace.trace.length) {
      const step = activeTrace.trace[nextIdx];
      setRunningLine(step.line - 1);
      setSimState(step.state);
      setDebugCursor(nextIdx + 1);
      if (step.command === 'pick_up' || step.command === 'insert') playPickup(settings.sound);
      else playStep(settings.sound);
    } else if (activeTrace.error) {
      if (activeTrace.failedState) setSimState(activeTrace.failedState);
      setStatusError(activeTrace.error);
      setErrorPulse(p => p + 1);
      playError(settings.sound);
      setDebugTrace(null);
      setDebugCursor(0);
    } else {
      setDebugTrace(null);
      setDebugCursor(0);
      if (activeTrace.completed) runProgram();
    }
  };

  const clearAllLines = () => {
    if (isRunning) stopExecution();
    saveDraftLines([]);
    setSelectedLine(0);
    setSimState({ ...initialState(effectiveLevel), lasersDisabled: laserHacked || initialState(effectiveLevel).lasersDisabled });
    setStatusError(null);
    playClick(settings.sound);
  };

  const runProgram = () => {
    if (isRunning) return;
    clearTimers();
    setStatusError(null);
    setVictory(null);

    const source = lines.join('\n');
    let sim;
    try {
      sim = simulateProgram(source, effectiveLevel, lang);
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : String(err));
      setErrorPulse(p => p + 1);
      playError(settings.sound);
      return;
    }

    const cur = records[level.id];
    onUpdateRecord(level.id, {
      completed: cur?.completed || false,
      bestXp: cur?.bestXp || 0,
      bestSteps: cur?.bestSteps || 0,
      bestTimeSec: cur?.bestTimeSec || 0,
      attemptsUsed: (cur?.attemptsUsed || 0) + 1,
      lastCode: lines,
    });

    setSimState({ ...initialState(effectiveLevel), lasersDisabled: laserHacked || initialState(effectiveLevel).lasersDisabled });
    setIsRunning(true);
    runCancelRef.current = false;

    const stepDelay = settings.motion ? (speedMult === 2 ? 150 : 320) : 90;

    const playStepAt = (idx: number) => {
      if (runCancelRef.current) return;

      if (idx >= sim.trace.length) {
        if (sim.error) {
          if (sim.failedState) setSimState(sim.failedState);
          setIsRunning(false);
          setRunningLine(sim.errorLine ? sim.errorLine - 1 : null);
          setStatusError(sim.error);
          setErrorPulse(p => p + 1);
          playError(settings.sound);
          return;
        }
        if (sim.completed) {
          const elapsedSec = Math.max(1, Math.round((Date.now() - levelStartedAt) / 1000));
          const xp = calculateLevelXp(level, sim.codeLineCount);
          const finishId = window.setTimeout(() => {
            if (runCancelRef.current) return;
            setIsRunning(false);
            setRunningLine(null);
            playVictory(settings.sound);

            const alreadyRewarded = rewardedLabIds.includes(level.id);
            const nextStreak = alreadyRewarded ? missionStreak : missionStreak + 1;
            if (!alreadyRewarded) setMissionStreak(nextStreak);
            const streakBonus = !alreadyRewarded && nextStreak > 0 && nextStreak % 3 === 0 ? 2 : 0;
            const requestedBits = alreadyRewarded ? 0 : level.bitReward + streakBonus;
            const actualBitWin = onUpdateRecord(
              level.id,
              {
                completed: true,
                bestXp: Math.max(records[level.id]?.bestXp || 0, xp.total),
                bestSteps: records[level.id]?.bestSteps
                  ? Math.min(records[level.id].bestSteps, sim.codeLineCount)
                  : sim.codeLineCount,
                bestTimeSec: records[level.id]?.bestTimeSec
                  ? Math.min(records[level.id].bestTimeSec, elapsedSec)
                  : elapsedSec,
                attemptsUsed: (records[level.id]?.attemptsUsed || 0) + 1,
                lastCode: lines,
              },
              requestedBits
            );

            setVictory({
              levelId: level.id,
              earnedXp: xp.total,
              baseXp: xp.base,
              bonusXp: xp.bonus,
              bitReward: actualBitWin,
              stepCount: sim.codeLineCount,
              elapsedSec,
              usedLoop: sim.usedLoop,
            });

            const jwt = sessionStorage.getItem('citron_jwt');
            if (jwt) {
              fetch('/api/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jwt}` },
                body: JSON.stringify({ levelId: level.id, code: source, elapsedSec }),
              }).catch(() => {});
            }
          }, settings.motion ? 360 : 110);
          timerIdsRef.current.push(finishId);
          return;
        }

        setIsRunning(false);
        setRunningLine(null);
        setStatusError(
          level.items.length > 0
            ? t('Dastur tugadi, lekin kartridj hali terminalga joylanmadi!', 'Программа завершилась, картридж не вставлен!')
            : t('Dastur tugadi, lekin robot havorang nishon katagiga yetib bormadi!', 'Робот не дошёл до целевой клетки!')
        );
        setErrorPulse(p => p + 1);
        playError(settings.sound);
        return;
      }

      const step = sim.trace[idx];
      setRunningLine(step.line - 1);
      setSimState(step.state);
      if (step.command === 'pick_up' || step.command === 'insert') playPickup(settings.sound);
      else playStep(settings.sound);

      const nextId = window.setTimeout(() => playStepAt(idx + 1), stepDelay);
      timerIdsRef.current.push(nextId);
    };

    const startId = window.setTimeout(() => playStepAt(0), 90);
    timerIdsRef.current.push(startId);
  };

  const openChat = () => {
    setChatOpen(true);
    setInfoOpen(false);
    onMarkRead(level.messages.map(m => m.id));
    playClick(settings.sound);
  };

  const handleCopyId = () => {
    navigator.clipboard?.writeText(sessionId).catch(() => {});
    setCopiedId(true);
    playClick(settings.sound);
    window.setTimeout(() => setCopiedId(false), 1800);
  };

  const countdownStr = formatCountdown(sessionDeadline - nowMs);
  const [uuidLine1, uuidLine2] = formatUuidTwoLines(sessionId);
  const editorRowCount = Math.max(18, lines.length + 2, level.par1 + 2);

  if (screen === 'desktop') {
    const nextSuggestedId = levels.find(l => !records[l.id]?.completed)?.id || 1;
    return (
      <div className="os-desktop">
        <svg className="os-waves" viewBox="0 0 1440 900" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="waveGrad1" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#09111a" />
              <stop offset="55%" stopColor="#0f2528" />
              <stop offset="100%" stopColor="#163c38" />
            </linearGradient>
            <linearGradient id="waveGrad2" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0e2226" />
              <stop offset="60%" stopColor="#1a4640" />
              <stop offset="100%" stopColor="#266153" />
            </linearGradient>
            <linearGradient id="waveGrad3" x1="15%" y1="100%" x2="85%" y2="0%">
              <stop offset="0%" stopColor="#0c1722" />
              <stop offset="50%" stopColor="#133333" />
              <stop offset="100%" stopColor="#1d4d44" />
            </linearGradient>
          </defs>
          <rect width="1440" height="900" fill="#090f17" />
          <path d="M-80 260 C 260 660, 560 80, 1080 110 C 1300 120, 1460 190, 1520 260 L1520 960 L-80 960 Z" fill="url(#waveGrad2)" opacity="0.88" />
          <path d="M-80 560 C 310 210, 660 690, 1140 310 C 1320 170, 1440 240, 1520 340 L1520 960 L-80 960 Z" fill="url(#waveGrad1)" opacity="0.92" />
          <path d="M-40 820 C 360 540, 780 610, 1180 710 C 1340 750, 1450 670, 1520 620 L1520 960 L-40 960 Z" fill="url(#waveGrad3)" opacity="0.95" />
        </svg>

        <header className="os-topbar">
          <div className="os-user" style={{ gap: 12 }}>
            <button type="button" className="mini-back-btn" onClick={onExitToHub}>
              ← {t('Kampus', 'Кампус')}
            </button>
            <div style={{ width: 1, height: 26, background: 'rgba(148, 163, 184, 0.22)', flexShrink: 0 }} />
            <img
              src="/assets/urdu-mark.png"
              alt="Urganch Davlat Universiteti"
              className="urdu-mark-logo"
              style={{ width: 32, height: 32, objectFit: 'contain' }}
            />
            <div className="os-user-meta" style={{ gap: 2 }}>
              <div className="os-user-name" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>{settings.playerName}</span>
                <span
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    padding: '2px 7px',
                    borderRadius: 6,
                    background: 'rgba(52, 211, 153, 0.14)',
                    color: '#6ee7b7',
                    border: '1px solid rgba(52, 211, 153, 0.3)',
                  }}
                >
                  {t('Amaliyotchi', 'Стажёр')}
                </span>
              </div>
              <div className="os-user-role" style={{ fontSize: '0.73rem', color: '#94a3b8' }}>
                {t('Urganch Davlat Universiteti · Sun’iy Intellekt Lab', 'Ургенчский государственный университет · ИИ Лаб')}
                {telegramSynced ? ' • Telegram' : ''}
              </div>
            </div>
          </div>

          <div className="os-topbar-right">
            <div className="os-clock">{countdownStr}</div>
            <button
              type="button"
              className="os-finish-btn"
              onClick={() => {
                playClick(settings.sound);
                setDesktopModal('finish');
              }}
            >
              <span>{t('Yakunlash', 'Завершить')}</span>
              <span className="os-finish-x">×</span>
            </button>
          </div>
        </header>

        <main className="os-stage">
          <div className="os-icon-grid">
            <button
              type="button"
              className={`os-icon-tile ${selectedFolder === 'tasks' ? 'active-gold' : ''}`}
              onClick={() => {
                setSelectedFolder('tasks');
                playClick(settings.sound);
                setDesktopModal('tasks');
              }}
            >
              <FolderIcon color="#eeb843" badge="check" />
              <span className="os-icon-label gold">{t('Vazifalar', 'Задания')}</span>
            </button>

            <button
              type="button"
              className={`os-icon-tile ${selectedFolder === 'bonus' ? 'active' : ''}`}
              onClick={() => {
                setSelectedFolder('bonus');
                playClick(settings.sound);
                setDesktopModal('bonus');
              }}
            >
              <FolderIcon color="#536275" badge="star" />
              <span className="os-icon-label muted">{t('Bonus', 'Бонус')}</span>
            </button>

            <button
              type="button"
              className={`os-icon-tile ${selectedFolder === 'gallery' ? 'active' : ''}`}
              onClick={() => {
                setSelectedFolder('gallery');
                playClick(settings.sound);
                setDesktopModal('gallery');
              }}
            >
              <FolderIcon color="#dce4ef" badge="none" />
              <span className="os-icon-label">{t('Rasmlar', 'Галерея')}</span>
            </button>

            <button
              type="button"
              className={`os-icon-tile row2 ${selectedFolder === 'guide' ? 'active' : ''}`}
              onClick={() => {
                setSelectedFolder('guide');
                playClick(settings.sound);
                setDesktopModal('guide');
              }}
            >
              <FolderIcon color="#dce4ef" badge="info" />
              <span className="os-icon-label">{t("Qo'llanma", 'Справка')}</span>
            </button>
          </div>

          <div className="os-right-icons">
            <button
              type="button"
              className={`os-icon-tile ${selectedFolder === 'settings' ? 'active' : ''}`}
              onClick={() => {
                setSelectedFolder('settings');
                playClick(settings.sound);
                setDesktopModal('settings');
              }}
            >
              <GearIcon />
              <span className="os-icon-label">{t('Sozlamalar', 'Настройки')}</span>
            </button>
          </div>
        </main>

        <div className="uuid-box">
          <div className="uuid-text">
            {uuidLine1}
            <br />
            {uuidLine2}
          </div>
          <button type="button" className="copy-id-btn" onClick={handleCopyId}>
            {copiedId ? t('nusxalandi ✓', 'скопировано ✓') : t('copy ID', 'коп. ID')}
          </button>
        </div>

        <aside className="os-progress-card">
          <div className="os-progress-title">{t('Progress', 'Прогресс')}</div>
          <div className="os-progress-row">
            <div className="os-progress-labels">
              <span>{t('Vazifalar', 'Задания')}</span>
              <span className="os-progress-val">
                <strong className="accent">{completedCount}</strong>/{levels.length}
              </span>
            </div>
            <div className="os-progress-track">
              <div className="os-progress-fill" style={{ width: `${(completedCount / levels.length) * 100}%` }} />
            </div>
          </div>
          <div className="os-progress-row">
            <div className="os-progress-labels">
              <span>XP</span>
              <span className="os-progress-val">
                <strong className="accent">{totalXp}</strong>/100XP
              </span>
            </div>
            <div className="os-progress-track">
              <div className="os-progress-fill" style={{ width: `${Math.min(100, totalXp)}%` }} />
            </div>
          </div>
        </aside>

        {desktopModal && (
          <div className="modal-backdrop" onClick={() => setDesktopModal(null)}>
            <div className="os-window" onClick={e => e.stopPropagation()}>
              <div className="os-window-head">
                <div className="os-window-title">
                  {desktopModal === 'tasks' && t('Vazifalar — AI Lab 3D (1–10)', 'Задания — AI Lab 3D (1–10)')}
                  {desktopModal === 'bonus' && t('Bonuslar va yutuqlar', 'Бонусы и достижения')}
                  {desktopModal === 'gallery' && t('Rasmlar — Laboratoriya arxivi', 'Галерея — Архив лаборатории')}
                  {desktopModal === 'guide' && t("Qo'llanma — Algoritmlar va buyruqlar", 'Справка — Алгоритмы и команды')}
                  {desktopModal === 'settings' && t('Sozlamalar', 'Настройки')}
                  {desktopModal === 'finish' && t('Sessiya natijalari', 'Итоги сессии')}
                </div>
                <button type="button" className="os-window-close" onClick={() => setDesktopModal(null)}>
                  ×
                </button>
              </div>

              <div className="os-window-body">
                {desktopModal === 'tasks' && (
                  <>
                    {/* Compact 2-Tab Switcher: Lessons (1-10) vs 6 Real 3D Hardware Halls */}
                    <div className="tasks-mode-tabs">
                      <button
                        type="button"
                        className={tasksTab === 'lessons' ? 'active' : ''}
                        onClick={() => {
                          setTasksTab('lessons');
                          playClick(settings.sound);
                        }}
                      >
                        📘 {t('1–10 Asosiy Darslar', '1–10 Основные уроки')} ({Math.min(completedCount, 10)}/10)
                      </button>
                      <button
                        type="button"
                        className={tasksTab === 'halls' ? 'active purple' : ''}
                        onClick={() => {
                          setTasksTab('halls');
                          playClick(settings.sound);
                        }}
                      >
                        🏢 {t('6 ta Real 3D Zal & Robotlar ∞', '6 Реальных 3D-Залов и Роботы ∞')}
                      </button>
                    </div>

                    {tasksTab === 'lessons' ? (
                      <>
                        <div className="tasks-hero-bar">
                          <div>
                            <div className="tasks-hero-sub">{t('Keyingi tavsiya etilgan dars', 'Следующий урок')}</div>
                            <div className="tasks-hero-name">
                              Task {nextSuggestedId} • {levels[nextSuggestedId - 1].roomCode} — {levels[nextSuggestedId - 1].title[lang]}
                            </div>
                          </div>
                          <button type="button" className="btn-mint" onClick={() => openLevel(nextSuggestedId)}>
                            {t('Boshlash ▶', 'Начать ▶')}
                          </button>
                        </div>

                        <div className="tasks-grid">
                          {levels.map(lvl => {
                            const rec = records[lvl.id];
                            const isDone = Boolean(rec?.completed);
                            return (
                              <button
                                key={lvl.id}
                                type="button"
                                className={`task-card ${isDone ? 'done' : ''} ${lvl.id === nextSuggestedId ? 'next' : ''}`}
                                onClick={() => openLevel(lvl.id)}
                              >
                                <div className="task-card-top">
                                  <span className="task-room-badge">{lvl.roomCode}</span>
                                  <span className={`task-xp-badge ${isDone ? 'mint' : ''}`}>
                                    {rec?.bestXp || 0}/10XP • +{lvl.bitReward}🪙
                                  </span>
                                </div>
                                <div className="task-card-title">
                                  Task {lvl.id}: {lvl.title[lang]}
                                </div>
                                <div className="task-card-sub">{lvl.subtitle[lang]}</div>
                                <div className="task-card-foot">
                                  <span>{lvl.difficulty[lang]}</span>
                                  <span className="task-card-status">
                                    {isDone ? t('Bajarildi ✓', 'Выполнено ✓') : t('Kirish →', 'Открыть →')}
                                  </span>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </>
                    ) : (
                      <>
                        {/* Compact 4 Real Hardware Robots Strip */}
                        <div className="robot-preview-grid">
                          {ROBOT_MODELS.map(rm => (
                            <button
                              key={rm.id}
                              type="button"
                              className={`robot-prev-card ${robotModel === rm.id ? 'active' : ''}`}
                              style={{ borderColor: robotModel === rm.id ? rm.accent : undefined }}
                              onClick={() => {
                                setRobotModel(rm.id);
                                playClick(settings.sound);
                              }}
                            >
                              <span className="rp-ic">{rm.icon}</span>
                              <div>
                                <strong style={{ color: rm.accent }}>{rm.name[lang]}</strong>
                                <small>{rm.ability[lang]}</small>
                              </div>
                            </button>
                          ))}
                        </div>

                        {/* 6 Real Urganch Davlat Universiteti Hardware & Robotics 3D Halls */}
                        <div className="campus-halls-grid">
                          {HALL_BIOME_LIST.map(bm => {
                            const targetId = findNextRoomForBiome(bm.id);
                            return (
                              <button
                                key={bm.id}
                                type="button"
                                className="campus-hall-chip"
                                style={{ borderColor: `${bm.accentHex}55` }}
                                onClick={() => openLevel(targetId, bm.defaultRobot)}
                              >
                                <span className="ch-ic">{bm.icon}</span>
                                <div className="ch-txt">
                                  <strong style={{ color: bm.accentHex }}>{bm.name[lang]}</strong>
                                  <span>{bm.tagline[lang]}</span>
                                </div>
                                <span className="ch-go">{t('Kirish →', 'Войти →')}</span>
                              </button>
                            );
                          })}
                        </div>

                        <div className="tasks-hero-bar" style={{ background: 'rgba(147,51,234,0.12)', borderColor: 'rgba(192,132,252,0.38)', marginBottom: 0 }}>
                          <div>
                            <div className="tasks-hero-sub" style={{ color: '#d8b4fe' }}>
                              ♾️ {t('NAVBATDAGI CHEKSIZ MISSIYA', 'СЛЕДУЮЩАЯ БЕСКОНЕЧНАЯ МИССИЯ')}
                            </div>
                            <div className="tasks-hero-name">
                              Task {highestUnlockedInfinite} • {getLevelById(highestUnlockedInfinite).roomCode} — {getLevelById(highestUnlockedInfinite).title[lang]}
                            </div>
                          </div>
                          <button type="button" className="btn-purple" onClick={() => openLevel(highestUnlockedInfinite)}>
                            {t(`Boshlash ∞ ▶`, `Старт ∞ ▶`)}
                          </button>
                        </div>
                      </>
                    )}
                  </>
                )}

                {desktopModal === 'guide' && (
                  <div className="guide-content">
                    <p className="guide-intro">
                      {t(
                        'Task 1–3: asosiy harakatlar. Task 4–5: pick_up/insert. Task 6–7: repeat(N) sikli + lazer eshiklar! Task 8–10: if() va while() sensorli algoritmlar!',
                        'Task 1–3: базовые шаги. Task 4–5: pick_up/insert. Task 6–7: цикл repeat(N) + лазеры! Task 8–10: сенсоры if() и while()!'
                      )}
                    </p>
                    <div className="guide-cmds">
                      <div className="guide-cmd"><code>move_forward();</code><span>{t('1 katak oldinga', 'Шаг вперёд')}</span></div>
                      <div className="guide-cmd"><code>turn_left(); / turn_right();</code><span>{t('90° burilish', 'Поворот на 90°')}</span></div>
                      <div className="guide-cmd"><code>pick_up(); / insert();</code><span>{t('Kartridj olish va terminalga joylash (Task 4+)', 'Взять и вставить картридж (Task 4+)')}</span></div>
                      <div className="guide-cmd"><code>repeat(4) {'{ move_forward(); }'}</code><span>{t('Sikl — kam satr bilan 3XP olish (Task 6+)', 'Цикл для 3XP (Task 6+)')}</span></div>
                      <div className="guide-cmd"><code>if (front_clear()) {'{ ... }'}</code><span>{t('Sensorlar: front_clear, front_acid, front_wall, while (!at_goal()) (Task 8+)', 'Сенсоры: front_clear, front_acid, front_wall, while (!at_goal()) (Task 8+)')}</span></div>
                    </div>
                  </div>
                )}

                {desktopModal === 'bonus' && (
                  <div className="bonus-list">
                    {[
                      { title: t('Birinchi qadam', 'Первый шаг'), desc: 'Task 1 (S-021)', ok: Boolean(records[1]?.completed), tag: t('+2 Bit', '+2 Бит') },
                      { title: t('Server ustasi', 'Мастер серверной'), desc: 'Task 4 (S-024)', ok: Boolean(records[4]?.completed), tag: t('+3 Bit', '+3 Бит') },
                      { title: t('Sikl va Lazer', 'Цикл и Лазер'), desc: 'Task 6 (S-026)', ok: Boolean(records[6]?.completed), tag: t('+3 Bit', '+3 Бит') },
                      { title: t('CITRON Yadro 100%', 'Ядро CITRON 100%'), desc: 'Task 10 (S-030)', ok: Boolean(records[10]?.completed), tag: t('+5 Bit', '+5 Бит') },
                    ].map((b, i) => (
                      <div key={i} className={`bonus-item ${b.ok ? 'unlocked' : ''}`}>
                        <div className="bonus-star">{b.ok ? '★' : '☆'}</div>
                        <div className="bonus-info">
                          <div className="bonus-title">{b.title}</div>
                          <div className="bonus-desc">{b.desc}</div>
                        </div>
                        <div className="bonus-tag">{b.tag}</div>
                      </div>
                    ))}
                  </div>
                )}

                {desktopModal === 'gallery' && (
                  <div className="gallery-grid">
                    {[
                      { code: 'S-021', img: '/assets/banner-robot3d.jpg', title: t('CITRON 3D Laboratoriya', '3D Лаборатория') },
                      { code: 'FIGHT', img: '/assets/banner-fighters.jpg', title: 'IT Fighters Arena' },
                      { code: '00:59', img: '/assets/banner-typing.jpg', title: t('60 soniyada kod terish', 'Набор за 60 сек') },
                    ].map(g => (
                      <div key={g.code} className="gallery-card">
                        <img src={g.img} alt={g.title} style={{ width: '100%', height: 112, objectFit: 'cover', borderRadius: 8, marginBottom: 8 }} />
                        <div className="gallery-caption">{g.title}</div>
                      </div>
                    ))}
                  </div>
                )}

                {desktopModal === 'settings' && (
                  <div className="settings-form">
                    <label className="setting-row">
                      <span>{t('O‘yinchi ismi', 'Имя игрока')}</span>
                      <input
                        type="text"
                        className="setting-input"
                        value={settings.playerName}
                        maxLength={28}
                        onChange={e => onUpdateSettings({ playerName: e.target.value || 'Anvarbek' })}
                      />
                    </label>
                    <div className="setting-row">
                      <span>{t('Interfeys tili', 'Язык')}</span>
                      <div className="seg-group">
                        <button type="button" className={settings.lang === 'UZ' ? 'active' : ''} onClick={() => onUpdateSettings({ lang: 'UZ' })}>O‘zbekcha</button>
                        <button type="button" className={settings.lang === 'RU' ? 'active' : ''} onClick={() => onUpdateSettings({ lang: 'RU' })}>Русский</button>
                      </div>
                    </div>
                    <div className="setting-row">
                      <span>{t('Ovoz effektlari', 'Звуки')}</span>
                      <button type="button" className={`toggle-pill ${settings.sound ? 'on' : ''}`} onClick={() => onUpdateSettings({ sound: !settings.sound })}>
                        {settings.sound ? t('Yoqilgan', 'Вкл') : t('O‘chiq', 'Выкл')}
                      </button>
                    </div>
                    <div className="setting-row">
                      <span>{t('Grafika sifati', 'Графика')}</span>
                      <div className="seg-group">
                        <button type="button" className={settings.quality === 'high' ? 'active' : ''} onClick={() => onUpdateSettings({ quality: 'high' })}>{t('Yuqori', 'Высокое')}</button>
                        <button type="button" className={settings.quality === 'low' ? 'active' : ''} onClick={() => onUpdateSettings({ quality: 'low' })}>{t('Tezkor', 'Лёгкое')}</button>
                      </div>
                    </div>
                    <div className="setting-row">
                      <span>{t('3D progressni tozalash', 'Сбросить 3D прогресс')}</span>
                      <button type="button" className="btn-danger-sm" onClick={onResetLab}>{t('Nollash', 'Сбросить')}</button>
                    </div>
                  </div>
                )}

                {desktopModal === 'finish' && (
                  <div className="finish-summary">
                    <div className="finish-hero">
                      <div className="finish-xp-big">{totalXp}XP</div>
                      <div className="finish-xp-sub">/ 100XP • AI Lab 3D</div>
                    </div>
                    <div className="finish-actions">
                      <button type="button" className="btn-ghost" onClick={() => setDesktopModal(null)}>{t('Davom etish', 'Продолжить')}</button>
                      <button type="button" className="btn-mint" onClick={onExitToHub}>{t('Kampus Hubga qaytish', 'В Кампус Хаб')}</button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="game-layout">
      <section className="stage-pane">
        <div className="hud-top-left lab-hud-col">
          <div className="lab-top-nav-row">
            <button
              type="button"
              className="menu-pill-btn"
              onClick={() => {
                clearTimers();
                setIsRunning(false);
                setRunningLine(null);
                setScreen('desktop');
                playClick(settings.sound);
              }}
            >
              <span className="menu-burger">≡</span>
              <span>{t('Menyu', 'Меню')}</span>
            </button>
            <button type="button" className="menu-pill-btn subtle" onClick={onExitToHub}>
              ← {t('Kampus', 'Кампус')}
            </button>
            <button
              type="button"
              className="menu-pill-btn hall-pill"
              style={{ borderColor: `${currentBiomeMeta.accentHex}88`, color: currentBiomeMeta.accentHex }}
              onClick={() => {
                setHallsOpen(v => !v);
                setInfoOpen(false);
                setChatOpen(false);
                playClick(settings.sound);
              }}
            >
              <span>{currentBiomeMeta.icon}</span>
              <span>{t('Zallar (6)', 'Залы (6)')}</span>
            </button>
            <span className="lab-mobile-clock">{countdownStr}</span>
          </div>

          <div className={`lab-objective-hud ${mobileHudExpanded ? 'expanded' : ''}`}>
            <div className="lab-obj-top">
              {heroImage && (
                <span className="lab-hero-mini">
                  <img src={heroImage} alt="" />
                </span>
              )}
              <span className="lab-obj-dar" style={{ color: currentBiomeMeta.accentHex }}>
                {currentBiomeMeta.icon} {t(`DAR ${level.id}`, `УР. ${level.id}`)} • {level.roomCode}
              </span>
              <span className="lab-obj-bits">{bits >= 999999 ? '👑 ∞' : `🪙 ${bits}`}</span>
              <button
                type="button"
                className="lab-hud-toggle-btn"
                onClick={() => setMobileHudExpanded(v => !v)}
                aria-label="Toggle Mission Details"
              >
                {mobileHudExpanded ? '▲' : '▼'}
              </button>
            </div>
            <div className="lab-hall-subline" style={{ color: currentBiomeMeta.accentHex }}>
              {currentBiomeMeta.name[lang]}
            </div>
            {/* Live 4-Robot Hardware Switcher inside 3D Lab HUD! */}
            <div className="robot-switch-bar">
              {ROBOT_MODELS.map(rm => (
                <button
                  key={rm.id}
                  type="button"
                  className={`robot-sw-btn ${robotModel === rm.id ? 'active' : ''}`}
                  style={{ borderColor: robotModel === rm.id ? rm.accent : undefined }}
                  title={`${rm.name[lang]}: ${rm.ability[lang]}`}
                  onClick={() => {
                    setRobotModel(rm.id);
                    playClick(settings.sound);
                  }}
                >
                  <span>{rm.icon}</span>
                  <span>{rm.id === 'rover' ? t('Rover', 'Ровер') : rm.id === 'drone' ? t('Dron', 'Дрон') : rm.id === 'sapper' ? t('Sapyor', 'Сапёр') : 'Go2'}</span>
                </button>
              ))}
            </div>
            {emergencyLeftSec !== null && (
              <div className="emergency-pill">
                🚨 {t('FAVQULODDA SIGNAL:', 'ТРЕВОГА:')} <strong>{emergencyLeftSec}s</strong>
              </div>
            )}
            <div className="lab-obj-mission">
              <small>
                {level.returnHome && simState.delivered && !simState.completed
                  ? t('⚡ 2-BOSQICH: BAZAGA QAYTING!', '⚡ ЭТАП 2: НА БАЗУ!')
                  : t('MAQSAD', 'ЦЕЛЬ')}
                {missionStreak > 0 ? ` • 🔥${missionStreak}` : ''}
              </small>
              <span>
                {level.returnHome && simState.delivered && !simState.completed
                  ? t('Ajoyib! Endi robotni yashil yonayotgan boshlang‘ich zaryad dokiga qaytaring!', 'Отлично! Теперь верните робота на зелёную стартовую базу!')
                  : level.objective[lang]}
              </span>
            </div>
          </div>
        </div>

        <div className="stage-canvas-wrap">
          <Scene
            level={effectiveLevel}
            state={simState}
            robotModel={robotModel}
            cameraAngle={cameraAngle}
            quality={settings.quality}
            motion={settings.motion}
            errorPulse={errorPulse}
          />
          <button type="button" className="cam-btn cam-left" onClick={() => { setCameraAngle(a => a - 1); playClick(settings.sound); }}>‹</button>
          <button type="button" className="cam-btn cam-right" onClick={() => { setCameraAngle(a => a + 1); playClick(settings.sound); }}>›</button>
        </div>

        <div className="hud-top-center">
          {visibleToasts.map(msg => (
            <div key={msg.id} className="toast-pill-wrap">
              <button type="button" className="toast-pill" onClick={openChat}>
                <span className="toast-sender">
                  {msg.sender === 'Mushukcha' ? t('Mushukcha', 'Котик') : t('Kurator', 'Куратор')}
                </span>
                <span>{t(' dan yangi xabar', ' прислал(а) сообщение')}</span>
              </button>
              <button
                type="button"
                className="toast-dismiss"
                aria-label="Close"
                onClick={() => setDismissedToasts(d => ({ ...d, [msg.id]: true }))}
              >
                ×
              </button>
            </div>
          ))}
        </div>

        <div className="hud-top-right">
          <div className="hud-clock">{countdownStr}</div>
        </div>

        <div className="uuid-box game-uuid">
          <div className="uuid-text">
            {uuidLine1}
            <br />
            {uuidLine2}
          </div>
          <button type="button" className="copy-id-btn" onClick={handleCopyId}>
            {copiedId ? t('nusxalandi ✓', 'скопировано ✓') : t('copy ID', 'коп. ID')}
          </button>
        </div>

        {statusError && (
          <div className="error-toast" role="alert">
            <span>⚠ {statusError}</span>
            <button type="button" onClick={() => setStatusError(null)}>×</button>
          </div>
        )}

        <div className="floating-dock">
          <button type="button" className="dock-btn dock-slate" onClick={openChat}>
            <svg viewBox="0 0 24 24" className="dock-svg">
              <path fill="currentColor" d="M4 4h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H8l-5 3V6a2 2 0 0 1 1-2Z" />
            </svg>
            {unreadMessages.length > 0 && <span className="dock-red-dot" />}
          </button>
          <button
            type="button"
            className={`dock-btn dock-slate ${infoOpen ? 'active' : ''}`}
            onClick={() => { setInfoOpen(v => !v); setChatOpen(false); playClick(settings.sound); }}
          >
            <span className="dock-info-circle">i</span>
          </button>
          <button type="button" className="dock-btn dock-red" onClick={stopExecution}>
            <span className="dock-stop-sq" />
          </button>
          <button type="button" className={`dock-btn dock-green ${isRunning ? 'running' : ''}`} onClick={runProgram} disabled={isRunning}>
            <span className="dock-play-tri" />
            <span className="dock-attempts-badge">{attemptsLeft}</span>
          </button>
          <button
            type="button"
            className="dock-btn dock-slate"
            title={t('Qadamma-qadam tekshirish (Debugger)', 'Пошаговая отладка')}
            disabled={isRunning}
            onClick={stepDebugOnce}
            style={{ fontSize: 13, fontWeight: 700 }}
          >
            ⏭
          </button>
          <button
            type="button"
            className="dock-btn dock-slate"
            title={t('Tezlik 1× / 2×', 'Скорость 1× / 2×')}
            onClick={() => {
              setSpeedMult(s => (s === 1 ? 2 : 1));
              playClick(settings.sound);
            }}
            style={{ fontSize: 12, fontWeight: 800, color: speedMult === 2 ? '#38e89e' : '#e5eef8' }}
          >
            {speedMult}×
          </button>
          <button
            type="button"
            className="dock-btn dock-slate"
            title={t('Kod-Savol bilan bonus +2 Bit / Lazer Hack!', 'Код-тест: +2 Бит и взлом лазера!')}
            disabled={isRunning}
            onClick={openQuizHack}
            style={{ background: '#4c2c7a', color: '#f3e8ff', fontSize: 16 }}
          >
            🔐
          </button>
          <button type="button" className="dock-btn dock-red" onClick={clearAllLines}>
            <svg viewBox="0 0 24 24" className="dock-svg dark-icon">
              <path fill="currentColor" d="M9 3h6l1 2h4v2H4V5h4l1-2Zm-3 6h12l-1 11a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L6 9Zm4 3v6h2v-6h-2Zm4 0v6h2v-6h-2Z" />
            </svg>
          </button>
        </div>

        {hallsOpen && (
          <div className="stage-popover halls-popover">
            <div className="popover-head">
              <strong>🏢 {t('6 ta 3D Kampus Zali (Cheksiz ∞)', '6 3D-Залов Кампуса (Бесконечно ∞)')}</strong>
              <button type="button" onClick={() => setHallsOpen(false)}>×</button>
            </div>
            <div className="campus-halls-grid compact">
              {HALL_BIOME_LIST.map(bm => {
                const targetId = findNextRoomForBiome(bm.id);
                const active = bm.id === currentBiome;
                return (
                  <button
                    key={bm.id}
                    type="button"
                    className={`campus-hall-chip ${active ? 'active' : ''}`}
                    style={{ borderColor: active ? bm.accentHex : `${bm.accentHex}44` }}
                    onClick={() => openLevel(targetId)}
                  >
                    <span className="ch-ic">{bm.icon}</span>
                    <div className="ch-txt">
                      <strong style={{ color: bm.accentHex }}>{bm.name[lang]}</strong>
                      <span>{bm.tagline[lang]}</span>
                    </div>
                    <span className="ch-go">Task {targetId} →</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {infoOpen && (
          <div className="stage-popover info-popover">
            <div className="popover-head">
              <div>
                <span className="task-room-badge">{level.roomCode}</span>
                <strong> Task {level.id}: {level.title[lang]}</strong>
              </div>
              <button type="button" onClick={() => setInfoOpen(false)}>×</button>
            </div>
            <p className="popover-text">{level.objective[lang]}</p>
            <div className="popover-hint">
              <strong>{t('Maslahat:', 'Подсказка:')}</strong> {level.hint[lang]}
            </div>
            <div className="popover-xp-info">
              <span>3XP ≤ {level.par3} {t('satr', 'стр.')}</span>
              <span>2XP ≤ {level.par2}</span>
              <span>+{level.bitReward} 🪙 {t('Bit', 'Бит')}</span>
            </div>
            <div className="popover-nav">
              <button type="button" disabled={level.id <= 1} onClick={() => openLevel(level.id - 1)}>← Task {Math.max(1, level.id - 1)}</button>
              <button type="button" onClick={() => openLevel(level.id + 1)}>Task {level.id + 1} {level.id >= 10 ? '∞ ' : ''}→</button>
            </div>
          </div>
        )}

        {chatOpen && (
          <div className="modal-backdrop stage-backdrop" onClick={() => setChatOpen(false)}>
            <div className="chat-modal" onClick={e => e.stopPropagation()}>
              <div className="os-window-head">
                <div className="os-window-title">{t('Xabarlar — ', 'Сообщения — ')} {level.roomCode} (Task {level.id})</div>
                <button type="button" className="os-window-close" onClick={() => setChatOpen(false)}>×</button>
              </div>
              <div className="chat-body">
                {level.messages.map(msg => (
                  <div key={msg.id} className={`chat-bubble ${msg.sender === 'Mushukcha' ? 'cat' : 'kurator'}`}>
                    <div className="chat-sender">
                      <span>{msg.sender === 'Mushukcha' ? '🐱' : '🧑‍💻'}</span>
                      <span>{msg.sender === 'Mushukcha' ? t('Mushukcha', 'Котик') : t('Kurator', 'Куратор')}</span>
                      <span className="chat-room-tag">{t('Sun’iy Intellekt Laboratoriyasi', 'Лаборатория ИИ')}</span>
                    </div>
                    <p>{msg.text[lang]}</p>
                  </div>
                ))}
              </div>
              <div className="chat-foot">
                <button type="button" className="btn-mint" onClick={() => setChatOpen(false)}>{t('Tushunarli!', 'Понятно!')}</button>
              </div>
            </div>
          </div>
        )}

        {hackModalOpen && hackQ && (
          <div className="modal-backdrop stage-backdrop" onClick={() => setHackModalOpen(false)}>
            <div className="chat-modal" onClick={e => e.stopPropagation()}>
              <div className="os-window-head">
                <div className="os-window-title">
                  🔐 {t('Kod-Xak: To‘g‘ri javob = +2 Bit va Lazer o‘chadi!', 'Код-Взлом: верный ответ = +2 Бит и отключение лазера!')}
                </div>
                <button type="button" className="os-window-close" onClick={() => setHackModalOpen(false)}>×</button>
              </div>
              <div className="chat-body">
                <div className="q-header" style={{ marginBottom: 4 }}>
                  <span className="q-lang-tag">{hackQ.lang.toUpperCase()}</span>
                  <span className="q-prompt">{hackQ.prompt[lang]}</span>
                </div>
                <pre className="q-code-block" style={{ marginBottom: 8 }}>{hackQ.code}</pre>
                <div className="q-options">
                  {hackQ.options.map((opt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className={`q-opt-btn ${hackFeedback && idx === hackQ.answerIndex ? 'correct' : ''}`}
                      disabled={Boolean(hackFeedback)}
                      onClick={() => {
                        if (idx === hackQ.answerIndex) {
                          playVictory(settings.sound);
                          setLaserHacked(true);
                          setSimState(s => ({ ...s, lasersDisabled: true }));
                          const alreadyHacked = hackedLabIds.includes(level.id);
                          const paidBits = alreadyHacked ? 0 : onBonusQuizBits(level.id, 2);
                          setHackFeedback({
                            ok: true,
                            text:
                              paidBits > 0
                                ? t(
                                    `🎉 To‘g‘ri! +${paidBits} Bit berildi va xonadagi lazerlar o‘chirildi! ${hackQ.explain.UZ}`,
                                    `🎉 Верно! +${paidBits} Бит начислено и лазеры отключены! ${hackQ.explain.RU}`
                                  )
                                : t(
                                    `✅ Lazerlar o‘chirildi! (Bu xonaning Kod-Xak bonusi oldin olingan yoki kunlik limit to‘lgan.) ${hackQ.explain.UZ}`,
                                    `✅ Лазеры отключены! (Бонус этой комнаты уже получен или достигнут дневной лимит.) ${hackQ.explain.RU}`
                                  ),
                          });
                        } else {
                          playError(settings.sound);
                          setHackFeedback({
                            ok: false,
                            text: t(
                              `❌ Xato! ${hackQ.explain.UZ}`,
                              `❌ Неверно! ${hackQ.explain.RU}`
                            ),
                          });
                        }
                      }}
                    >
                      <span className="q-opt-key">{String.fromCharCode(65 + idx)}</span>
                      <span>{opt}</span>
                    </button>
                  ))}
                </div>
                {hackFeedback && (
                  <div className={`q-feedback ${hackFeedback.ok ? 'ok' : 'bad'}`}>
                    <span>{hackFeedback.text}</span>
                    <button type="button" className="btn-mint" onClick={() => setHackModalOpen(false)}>OK</button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {victory && (
          <div className="modal-backdrop stage-backdrop">
            <div className="victory-modal">
              <h2 className="victory-title">
                Task {victory.levelId} : <span>completed</span>
              </h2>
              <div className="victory-grid">
                <div className="victory-xp-box">
                  <div className="victory-xp-main">{victory.earnedXp}XP</div>
                  <div className="victory-xp-max">/10XP</div>
                  <div className="victory-squares">
                    {Array.from({ length: 10 }, (_, idx) => (
                      <span key={idx} className={`victory-sq ${idx < victory.earnedXp ? 'filled' : ''}`} />
                    ))}
                  </div>
                </div>
                <div className="victory-table">
                  <div className="victory-max-hdr">MAX</div>
                  <div className="victory-row">
                    <span className="v-label">{t('Vaqt:', 'Время:')}</span>
                    <span className="v-val">{formatDuration(victory.elapsedSec)}</span>
                    <span className="v-max">-</span>
                  </div>
                  <div className="victory-row">
                    <span className="v-label">{t('Bosqich:', 'Уровень:')}</span>
                    <span className="v-val mint">{victory.baseXp}XP</span>
                    <span className="v-max">{level.baseXp}XP</span>
                  </div>
                  <div className="victory-row">
                    <span className="v-label">{t('Optimal kod:', 'Оптимум:')}</span>
                    <span className="v-val mint">{victory.bonusXp}XP</span>
                    <span className="v-max">3XP</span>
                  </div>
                  <div className="victory-row">
                    <span className="v-label">{t('Satrlar:', 'Строки:')}</span>
                    <span className="v-val">{victory.stepCount}</span>
                    <span className="v-max">≤{level.par3}</span>
                  </div>
                  {victory.bitReward > 0 ? (
                    <div className="victory-row">
                      <span className="v-label">{t('Kampus bonusi:', 'Награда:')}</span>
                      <span className="v-val" style={{ color: '#facc15' }}>+{victory.bitReward} {t('Bit', 'Бит')}</span>
                      <span className="v-max">🪙</span>
                    </div>
                  ) : (
                    <div className="victory-row">
                      <span className="v-label">{t('Bit holati:', 'Статус Бит:')}</span>
                      <span className="v-val" style={{ color: '#94a3b8', fontSize: 11.5 }}>
                        {t('0 Bit (qayta mashq / limit)', '0 Бит (повтор / лимит)')}
                      </span>
                      <span className="v-max">✓</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Next 3D Campus Hall Preview Card (Seamless Continuous Loop!) */}
              {(() => {
                const nextLvl = getLevelById(level.id + 1);
                const nextBm = HALL_BIOMES[getLevelBiome(nextLvl)];
                return (
                  <div className="next-hall-preview" style={{ borderColor: `${nextBm.accentHex}66` }}>
                    <span className="nhp-ic">{nextBm.icon}</span>
                    <div className="nhp-body">
                      <small style={{ color: nextBm.accentHex }}>
                        {t('KEYINGI 3D ZAL TAYYOR', 'СЛЕДУЮЩИЙ 3D ЗАЛ ГОТОВ')} • {nextLvl.roomCode}
                      </small>
                      <strong>
                        {nextBm.name[lang]} — {nextLvl.title[lang]}
                      </strong>
                    </div>
                    <span className="nhp-rew">+{nextLvl.bitReward} 🪙</span>
                  </div>
                );
              })()}

              <div className="victory-actions">
                <button type="button" className="btn-ghost" onClick={() => { setVictory(null); setSimState(initialState(level)); }}>{t('Qayta urinish', 'Повторить')}</button>
                <button type="button" className="btn-ghost" onClick={() => { setVictory(null); setScreen('desktop'); }}>{t('Menyu', 'Меню')}</button>
                <button type="button" className="btn-mint" onClick={() => openLevel(level.id + 1)}>
                  ▶ {t(`Keyingi Zal: Task ${level.id + 1}`, `След. зал: Task ${level.id + 1}`)} {level.id >= 10 ? '∞ ' : ''}→
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      <aside className="editor-pane">
        <div className="editor-lines-scroll">
          {Array.from({ length: editorRowCount }, (_, idx) => {
            const lineNum = idx + 1;
            const text = lines[idx] ?? '';
            const isSelected = idx === selectedLine && idx < lines.length;
            const isExecuting = runningLine === idx;
            const xpMarker =
              lineNum === level.par3
                ? { label: '3XP', active: meaningfulLineCount > 0 && meaningfulLineCount <= level.par3 }
                : lineNum === level.par2
                  ? { label: '2XP', active: meaningfulLineCount > level.par3 && meaningfulLineCount <= level.par2 }
                  : lineNum === level.par1
                    ? { label: '1XP', active: meaningfulLineCount > level.par2 && meaningfulLineCount <= level.par1 }
                    : null;

            return (
              <div key={lineNum} className="editor-row-group">
                <div
                  className={`editor-row ${isSelected ? 'selected' : ''} ${isExecuting ? 'executing' : ''}`}
                  onClick={() => setSelectedLine(idx)}
                >
                  <span className="line-no">{lineNum}</span>
                  <input
                    type="text"
                    className="line-input"
                    value={text}
                    spellCheck={false}
                    autoComplete="off"
                    disabled={isRunning}
                    aria-label={`Line ${lineNum}`}
                    onFocus={() => setSelectedLine(idx)}
                    onChange={e => updateLineText(idx, e.target.value)}
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const next = [...lines];
                        next.splice(idx + 1, 0, '');
                        saveDraftLines(next);
                        setSelectedLine(idx + 1);
                      } else if (e.key === 'Backspace' && text === '' && idx > 0 && idx < lines.length) {
                        e.preventDefault();
                        deleteLine(idx);
                      }
                    }}
                  />
                  {isSelected && !isRunning && (
                    <button
                      type="button"
                      className="line-delete-btn"
                      onClick={e => {
                        e.stopPropagation();
                        deleteLine(idx);
                      }}
                    >
                      ×
                    </button>
                  )}
                </div>
                {xpMarker && (
                  <div className={`xp-threshold ${xpMarker.active ? 'hit' : ''}`}>
                    <span className="xp-rail-bar" />
                    <span className="xp-tag">{xpMarker.label}</span>
                    <span className="xp-rule" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="cmd-deck">
          <button type="button" className="cmd-chip full" disabled={isRunning} onClick={() => appendCommand('move_forward')}>
            move_forward()
          </button>
          <button type="button" className="cmd-chip" disabled={isRunning} onClick={() => appendCommand('turn_left')}>
            turn_left()
          </button>
          <button type="button" className="cmd-chip" disabled={isRunning} onClick={() => appendCommand('turn_right')}>
            turn_right()
          </button>

          {level.allowed.includes('pick_up') ? (
            <button type="button" className="cmd-chip" disabled={isRunning} onClick={() => appendCommand('pick_up')}>
              pick_up()
            </button>
          ) : (
            <div className="cmd-chip locked">???</div>
          )}

          {level.allowed.includes('insert') ? (
            <button type="button" className="cmd-chip" disabled={isRunning} onClick={() => appendCommand('insert')}>
              insert()
            </button>
          ) : (
            <div className="cmd-chip locked">???</div>
          )}

          {level.allowed.includes('repeat') ? (
            <button
              type="button"
              className="cmd-chip loop-chip"
              disabled={isRunning}
              onClick={() => appendSnippet(['repeat(3) { move_forward(); }'])}
            >
              repeat(N) {'{ }'}
            </button>
          ) : (
            <div className="cmd-chip locked">???</div>
          )}

          {level.allowed.includes('if_cond') ? (
            <button
              type="button"
              className="cmd-chip cond-chip"
              disabled={isRunning}
              onClick={() => appendSnippet(['if (front_clear()) { move_forward(); }'])}
            >
              if (sensor)
            </button>
          ) : (
            <div className="cmd-chip locked">???</div>
          )}

          {/* Special Hardware / Robotics Commands (Drone, Sapper, Humanoid, IoT Relay!) */}
          {level.allowed.includes('fly_over') && (
            <button
              type="button"
              className="cmd-chip hw-drone"
              disabled={isRunning}
              title={t('Dron: kislota/mina/quti ustidan 2 katak uchib o‘tish', 'Дрон: перелететь на 2 клетки')}
              onClick={() => appendCommand('fly_over')}
            >
              🚁 fly_over()
            </button>
          )}
          {level.allowed.includes('defuse') && (
            <button
              type="button"
              className="cmd-chip hw-sapper"
              disabled={isRunning}
              title={t('Sapyor: oldindagi mina/lazerni zararsizlantirish', 'Сапёр: обезвредить мину/лазер')}
              onClick={() => appendCommand('defuse')}
            >
              🚜 defuse()
            </button>
          )}
          {level.allowed.includes('scan') && (
            <button
              type="button"
              className="cmd-chip hw-humanoid"
              disabled={isRunning}
              title={t('Robot Kuchuk: kiber-radar bilan lazerlarni o‘chirish', 'Робот-Пёс: кибер-радар лазеров')}
              onClick={() => appendCommand('scan')}
            >
              🐕 scan()
            </button>
          )}
          {level.allowed.includes('relay_on') && (
            <button
              type="button"
              className="cmd-chip hw-iot"
              disabled={isRunning}
              title={t('IoT Hardware: rele orqali lazer eshikni ochish', 'IoT: открыть шлюз через реле')}
              onClick={() => appendCommand('relay_on')}
            >
              🔌 relay_on()
            </button>
          )}
        </div>
      </aside>
    </div>
  );
}
