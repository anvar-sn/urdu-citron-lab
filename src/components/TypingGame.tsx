import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Language } from '../game';
import {
  getHeroTierImage,
  TYPE_FIGHT_BOSSES,
  TYPING_MULTILINE_BLOCKS,
  TYPING_TEXT_PASSAGES,
  type HeroDef,
  type TypeBossDef,
  type TypingContentKind,
} from '../data/superAppData';
import type { CodeLang, ConcreteCodeLang } from '../data/questionEngine';
import { playClick, playError, playPickup, playVictory } from '../sound';

type InputStrictness = 'easy' | 'medium' | 'hard';

type Props = {
  lang: Language;
  codeLang: CodeLang;
  onChangeCodeLang: (l: CodeLang) => void;
  playerName: string;
  hero: HeroDef;
  heroTier?: 1 | 2 | 3;
  heroLevel: number;
  unlockedTiers: number;
  bestWpm: number;
  sound: boolean;
  onFinishSprint: (
    wpm: number,
    accuracy: number,
    snippetsDone: number,
    tiersEarned: number,
    bossId: string,
    bossRewardBits: number
  ) => void;
  onEndlessBit: (bits: number, linesDone: number) => void;
  onClose: () => void;
};

export function TypingGame({
  lang,
  codeLang,
  onChangeCodeLang,
  playerName,
  hero,
  heroTier = 1,
  heroLevel,
  unlockedTiers,
  bestWpm,
  sound,
  onFinishSprint,
  onEndlessBit,
  onClose,
}: Props) {
  const t = (uz: string, ru: string) => (lang === 'UZ' ? uz : ru);
  const heroSpriteImg = getHeroTierImage(hero, heroTier);

  const activeCodeLang: ConcreteCodeLang = codeLang === 'mixed' ? 'javascript' : codeLang;

  // Setup state (Screenshot #10!)
  const [screen, setScreen] = useState<'setup' | 'fight'>('setup');
  const [selectedBossId, setSelectedBossId] = useState<TypeBossDef['id']>('merge');
  const [strictness, setStrictness] = useState<InputStrictness>('hard');
  const [contentKind, setContentKind] = useState<TypingContentKind>('code');
  const [localSound, setLocalSound] = useState(sound);
  const [blockSeed, setBlockSeed] = useState(0);

  const activeBoss = useMemo(
    () => TYPE_FIGHT_BOSSES.find(b => b.id === selectedBossId) || TYPE_FIGHT_BOSSES[1],
    [selectedBossId]
  );

  // Build current multi-line passage lines
  const lines = useMemo(() => {
    const pool =
      contentKind === 'code'
        ? TYPING_MULTILINE_BLOCKS[activeCodeLang]
        : TYPING_TEXT_PASSAGES[contentKind];
    return pool[blockSeed % pool.length];
  }, [contentKind, activeCodeLang, blockSeed]);

  // Live Battle State (Screenshot #11!)
  const [timeLeft, setTimeLeft] = useState(60);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [lineIdx, setLineIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);
  const [totalTypedOk, setTotalTypedOk] = useState(0);
  const [totalErrors, setTotalErrors] = useState(0);
  const [linesCompleted, setLinesCompleted] = useState(0);
  const [streak, setStreak] = useState(0);
  const [wrongFlash, setWrongFlash] = useState(false);

  // Hero & Boss Fight HP / Tug-of-War
  const [bossHpPct, setBossHpPct] = useState(100);
  const [heroHpPct, setHeroHpPct] = useState(100);
  const [lungeSide, setLungeSide] = useState<'left' | 'right' | null>(null);
  const [shakeSide, setShakeSide] = useState<'left' | 'right' | null>(null);
  const [strikeBanner, setStrikeBanner] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<'running' | 'win' | 'lose'>('running');

  const mobileInputRef = useRef<HTMLInputElement | null>(null);
  const codeBoxRef = useRef<HTMLDivElement | null>(null);
  const [inputFocused, setInputFocused] = useState(false);
  const finishedRef = useRef(false);

  const totalTargetChars = useMemo(() => {
    if (activeBoss.isEndless) return 9999;
    return activeBoss.targetChars;
  }, [activeBoss]);

  const charsToKo = activeBoss.isEndless ? 0 : Math.max(0, totalTargetChars - totalTypedOk);
  const liveCpm = elapsedSec > 0 ? Math.round((totalTypedOk / elapsedSec) * 60) : 0;
  const liveWpm = Math.round(liveCpm / 5);
  const totalPresses = totalTypedOk + totalErrors;
  const liveAcc = totalPresses > 0 ? Math.round((totalTypedOk / totalPresses) * 100) : 100;

  // Keep latest battle stats in a ref so the 1-second clock NEVER freezes while typing!
  const battleRef = useRef({
    linesCompleted,
    bossHpPct,
    heroHpPct,
    liveWpm,
    liveAcc,
    unlockedTiers,
    totalTargetChars,
    localSound,
    onFinishSprint,
  });
  battleRef.current = {
    linesCompleted,
    bossHpPct,
    heroHpPct,
    liveWpm,
    liveAcc,
    unlockedTiers,
    totalTargetChars,
    localSound,
    onFinishSprint,
  };

  const triggerAttack = useCallback((who: 'left' | 'right', msg?: string) => {
    setLungeSide(who);
    setShakeSide(who === 'left' ? 'right' : 'left');
    if (msg) setStrikeBanner(msg);
    window.setTimeout(() => setLungeSide(null), 220);
    window.setTimeout(() => setShakeSide(null), 320);
    if (msg) window.setTimeout(() => setStrikeBanner(null), 700);
  }, []);

  const startFight = useCallback(() => {
    finishedRef.current = false;
    setBlockSeed(s => s + 1);
    setTimeLeft(60);
    setElapsedSec(0);
    setLineIdx(0);
    setCharIdx(0);
    setTotalTypedOk(0);
    setTotalErrors(0);
    setLinesCompleted(0);
    setStreak(0);
    setWrongFlash(false);
    setBossHpPct(100);
    setHeroHpPct(100);
    setStrikeBanner(null);
    setOutcome('running');
    setScreen('fight');
    playPickup(localSound);
    window.setTimeout(() => mobileInputRef.current?.focus(), 60);
  }, [activeBoss, localSound]);

  // Reset scroll to top whenever switching Setup <-> Fight
  useEffect(() => {
    document.querySelector('.minigame-shell')?.scrollTo({ top: 0 });
  }, [screen]);

  // Enter on Setup starts fight immediately (Screenshot #10: "▶ Jangga yoki Enter")
  useEffect(() => {
    if (screen !== 'setup') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        startFight();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen, startFight]);

  // Live 1-second Clock + Boss CPM Auto-Attack Pressure (NEVER resets on keystrokes!)
  useEffect(() => {
    if (screen !== 'fight' || outcome !== 'running') return;
    const id = window.setInterval(() => {
      const snap = battleRef.current;
      setElapsedSec(s => s + 1);
      setTimeLeft(prev => {
        if (prev <= 1) {
          if (!finishedRef.current) {
            finishedRef.current = true;
            const won = activeBoss.isEndless ? snap.linesCompleted >= 1 : snap.bossHpPct <= snap.heroHpPct;
            setOutcome(won ? 'win' : 'lose');
            if (won) {
              playVictory(snap.localSound);
              const tierEarned = activeBoss.id === 'deadline' ? 3 : activeBoss.id === 'merge' ? 2 : 1;
              snap.onFinishSprint(
                snap.liveWpm,
                snap.liveAcc,
                Math.max(1, snap.linesCompleted),
                Math.max(snap.unlockedTiers, tierEarned),
                activeBoss.id,
                activeBoss.isEndless ? 0 : activeBoss.bitReward
              );
            } else {
              playError(snap.localSound);
            }
          }
          return 0;
        }
        return prev - 1;
      });

      // Boss attacks Hero continuously at its CPM speed!
      if (!activeBoss.isEndless) {
        const bossCharsPerSec = activeBoss.cpm / 60;
        const dmgPct = (bossCharsPerSec / snap.totalTargetChars) * 100;
        setHeroHpPct(hp => {
          const next = Math.max(0, hp - dmgPct);
          if (next <= 0 && !finishedRef.current) {
            finishedRef.current = true;
            setOutcome('lose');
            playError(snap.localSound);
          }
          return next;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [screen, outcome, activeBoss]);

  // Periodic visual boss slash every 3.5s during fight
  useEffect(() => {
    if (screen !== 'fight' || outcome !== 'running') return;
    const id = window.setInterval(() => {
      triggerAttack('right');
    }, 3500);
    return () => window.clearInterval(id);
  }, [screen, outcome, triggerAttack]);

  // Process a single typed character (works from BOTH desktop keyboard & mobile input!)
  const processKey = useCallback(
    (key: string) => {
      if (screen !== 'fight' || outcome !== 'running') return;
      const curLine = lines[lineIdx] || '';

      // At end of line -> expect Enter (or Space in easy mode)
      if (charIdx >= curLine.length) {
        if (key === 'Enter' || (strictness === 'easy' && key === ' ')) {
          const nextDone = linesCompleted + 1;
          setLinesCompleted(nextDone);
          triggerAttack('left', activeBoss.isEndless ? '+6s ⚡' : '⚡ SUPERZARBA!');
          playPickup(localSound);

          if (activeBoss.isEndless) {
            setTimeLeft(sec => Math.min(90, sec + 8));
            if (nextDone % 4 === 0) {
              onEndlessBit(2, nextDone);
              setStrikeBanner(`🪙 +2 ${t('Bit', 'Бит')}!`);
            }
          } else if (totalTypedOk >= totalTargetChars && !finishedRef.current) {
            finishedRef.current = true;
            setBossHpPct(0);
            setOutcome('win');
            playVictory(localSound);
            const tierEarned = activeBoss.id === 'deadline' ? 3 : activeBoss.id === 'merge' ? 2 : 1;
            const finalWpm = Math.max(liveWpm, Math.round((totalTypedOk / Math.max(1, elapsedSec)) * 12));
            onFinishSprint(
              finalWpm,
              liveAcc,
              Math.max(1, nextDone),
              Math.max(unlockedTiers, tierEarned),
              activeBoss.id,
              activeBoss.bitReward
            );
            return;
          }

          if (lineIdx + 1 < lines.length) {
            const nextL = lines[lineIdx + 1];
            const indent = nextL.length - nextL.trimStart().length;
            setLineIdx(lineIdx + 1);
            setCharIdx(indent); // Auto-indent just like Screenshot #11!
          } else {
            setBlockSeed(s => s + 1);
            setLineIdx(0);
            setCharIdx(0);
          }
        }
        return;
      }

      if (key.length !== 1) return;

      const expected = curLine[charIdx];
      const matches =
        strictness === 'easy'
          ? key.toLowerCase() === expected.toLowerCase()
          : key === expected;

      if (matches) {
        const nextOk = totalTypedOk + 1;
        const nextStreak = streak + 1;
        setTotalTypedOk(nextOk);
        setStreak(nextStreak);
        setCharIdx(charIdx + 1);
        setWrongFlash(false);

        if (nextStreak % 12 === 0 || expected === ' ') {
          triggerAttack('left', nextStreak >= 20 && nextStreak % 20 === 0 ? '🔥 SUPER COMBO!' : undefined);
        }

        if (!activeBoss.isEndless) {
          const rawPct = Math.max(0, 100 - (nextOk / totalTargetChars) * 100);
          // Finish cleanly at word boundary (space) or end of line so it never cuts mid-word OR forces long wait!
          const atWordEnd = expected === ' ' || charIdx + 1 >= curLine.length;
          if (rawPct <= 0 && atWordEnd && !finishedRef.current) {
            finishedRef.current = true;
            setBossHpPct(0);
            setOutcome('win');
            playVictory(localSound);
            const tierEarned = activeBoss.id === 'deadline' ? 3 : activeBoss.id === 'merge' ? 2 : 1;
            const finalWpm = Math.max(liveWpm, Math.round((nextOk / Math.max(1, elapsedSec)) * 12));
            onFinishSprint(
              finalWpm,
              liveAcc,
              Math.max(1, linesCompleted + 1),
              Math.max(unlockedTiers, tierEarned),
              activeBoss.id,
              activeBoss.bitReward
            );
          } else {
            setBossHpPct(rawPct <= 0 ? 1 : rawPct);
          }
        } else {
          // Visual wave boss bar loop
          setBossHpPct(100 - ((nextOk % 90) / 90) * 100);
        }
      } else {
        setTotalErrors(e => e + 1);
        setStreak(0);
        setWrongFlash(true);
        triggerAttack('right', activeBoss.isEndless ? '-2% HP' : '-2% / +2% 🩸');
        if (!activeBoss.isEndless) {
          setHeroHpPct(hp => Math.max(1, hp - 2));
          setBossHpPct(hp => Math.min(100, hp + 2));
        }
        playError(localSound);
        window.setTimeout(() => setWrongFlash(false), 220);
      }
    },
    [
      screen,
      outcome,
      lines,
      lineIdx,
      charIdx,
      strictness,
      linesCompleted,
      activeBoss,
      localSound,
      totalTypedOk,
      streak,
      totalTargetChars,
      liveWpm,
      elapsedSec,
      liveAcc,
      unlockedTiers,
      triggerAttack,
      onEndlessBit,
      onFinishSprint,
      t,
    ]
  );

  // Global physical keyboard listener during fight
  useEffect(() => {
    if (screen !== 'fight' || outcome !== 'running') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.target === mobileInputRef.current) return; // handled by mobile input
      if (e.key === 'Enter' || e.key.length === 1) {
        e.preventDefault();
        processKey(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, outcome, processKey]);

  // ============================================================================
  // SCREEN 1: TYPE FIGHT BOSS SETUP (EXACTLY LIKE SCREENSHOT #10!)
  // ============================================================================
  if (screen === 'setup') {
    return (
      <div className="minigame-shell tf-shell">
        <header className="minigame-head">
          <button type="button" className="mini-back-btn" onClick={onClose}>
            ← {t('Topshiriqlar', 'Квесты')}
          </button>
          <div className="minigame-title-wrap">
            <button
              type="button"
              className="hub-ctrl-btn"
              onClick={() => setLocalSound(s => !s)}
              title="Sound"
            >
              {localSound ? '🔊' : '🔇'}
            </button>
            <span className="mini-sub">{t('TYPE FIGHT • Urganch Davlat Universiteti · Sun’iy Intellekt', 'TYPE FIGHT • Ургенчский госуниверситет · Лаборатория ИИ')}</span>
          </div>
          <div className="mini-sub">
            {t(`Rekord: ${bestWpm} WPM • ${unlockedTiers}/3`, `Рекорд: ${bestWpm} WPM • ${unlockedTiers}/3`)}
          </div>
        </header>

        <div className="tf-setup-wrap">
          <div className="tf-kicker">TYPE FIGHT • RELEASE 3.0</div>
          <h1 className="tf-gradient-title">{t('60 SONIYADA TERISH', 'НАБОР ЗА 60 СЕКУНД')}</h1>
          <p className="tf-lead">
            {t(
              'Klaviaturadagi jang. Har bir to‘g‘ri so‘z — raqibga zarba, xatosiz seriya — superzarba. O‘z matningni raqibdan oldin ter — nokaut.',
              'Битва на клавиатуре. Каждое точное слово — удар по врагу, серия без ошибок — суперудар. Набери быстрее босса — нокаут!'
            )}
          </p>

          {/* 4 Boss Cards with Floating Transparent Villain Sprites (Screenshot #10!) */}
          <div className="tf-boss-grid">
            {TYPE_FIGHT_BOSSES.map(b => {
              const sel = b.id === selectedBossId;
              return (
                <button
                  key={b.id}
                  type="button"
                  className={`tf-boss-card ${sel ? 'selected' : ''}`}
                  onClick={() => {
                    setSelectedBossId(b.id);
                    playClick(localSound);
                  }}
                >
                  <img src={b.image} alt={b.name[lang]} className="tf-boss-sprite" />
                  <div className="tf-boss-info">
                    <span className="tf-tier-tag" style={{ color: b.tierColor }}>{b.tierBadge}</span>
                    <strong>{b.name[lang]}</strong>
                    <p>{b.desc[lang]}</p>
                    <div className="tf-boss-stat">
                      <span>{b.isEndless ? '+6s / satr' : `${b.cpm} ${t('belgi/daq', 'зн/мин')}`}</span>
                      <span className="boss-bit">+{b.bitReward} {t('bit', 'бит')}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Kiritish & Nimani Teramiz & Fighter Card */}
          <div className="tf-options-grid">
            <div className="tf-opt-group">
              <div className="tf-opt-lbl">{t('kiritish aniqligi', 'точность ввода')}</div>
              <div className="tf-pill-row">
                {(
                  [
                    ['easy', t('Oson', 'Легко')],
                    ['medium', t('O‘rta', 'Средне')],
                    ['hard', t('Qiyin', 'Сложно')],
                  ] as Array<[InputStrictness, string]>
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    className={strictness === k ? 'active' : ''}
                    onClick={() => {
                      setStrictness(k);
                      playClick(localSound);
                    }}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              <small>
                {strictness === 'hard'
                  ? t('Faqat qo‘lda teriladi, har bir belgi va registr matndagidek bo‘lishi shart.', 'Строгий режим: важен регистр и каждый символ кода.')
                  : t('Yengil rejim: katta-kichik harflar erkin.', 'Упрощённый режим: регистр не обязателен.')}
              </small>
            </div>

            <div className="tf-opt-group">
              <div className="tf-opt-lbl">{t('nimani teramiz', 'что печатаем')}</div>
              <div className="tf-pill-row">
                {(
                  [
                    ['code', t('Kod', 'Код')],
                    ['uz', 'UZ'],
                    ['ru', 'RU'],
                    ['en', 'EN'],
                  ] as Array<[TypingContentKind, string]>
                ).map(([k, lbl]) => (
                  <button
                    key={k}
                    type="button"
                    className={contentKind === k ? 'active' : ''}
                    onClick={() => {
                      setContentKind(k);
                      playClick(localSound);
                    }}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
              {contentKind === 'code' && (
                <div className="tf-pill-row sub">
                  {(['javascript', 'python', 'cpp', 'java', 'sql'] as const).map(cl => (
                    <button
                      key={cl}
                      type="button"
                      className={activeCodeLang === cl ? 'active' : ''}
                      onClick={() => {
                        onChangeCodeLang(cl);
                        playClick(localSound);
                      }}
                    >
                      {cl === 'javascript' ? 'JS' : cl === 'python' ? 'Python' : cl === 'cpp' ? 'C++' : cl === 'java' ? 'Java' : 'SQL'}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sening jangching + CTA */}
          <div className="tf-launch-row">
            <div className="tf-my-fighter">
              <div className="arc-avatar-sq p1">
                <img src={heroSpriteImg} alt={hero.name[lang]} />
              </div>
              <div>
                <strong>@{playerName}</strong>
                <span>LVL {heroLevel.toFixed(1)} • {hero.name[lang]}</span>
              </div>
            </div>

            <div className="tf-start-col">
              <button type="button" className="arcade-cta-big sm" onClick={startFight}>
                ▶ {t('Jangga', 'В бой')}
              </button>
              <small>{t('yoki Enter bosing', 'или нажмите Enter')}</small>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // SCREEN 2: LIVE TYPE-FIGHT BOSS BATTLE ARENA (EXACTLY LIKE SCREENSHOT #11!)
  // ============================================================================
  return (
    <div className="minigame-shell tf-shell">
      <header className="minigame-head">
        <button
          type="button"
          className="mini-back-btn"
          onClick={() => {
            playClick(localSound);
            setScreen('setup');
          }}
        >
          ← {t('Bosslar', 'Боссы')}
        </button>
        <div className="minigame-title-wrap">
          <button type="button" className="hub-ctrl-btn" onClick={() => setLocalSound(s => !s)}>
            {localSound ? '🔊' : '🔇'}
          </button>
          <span className="mini-sub">
            {activeBoss.isEndless ? t('♾️ Cheksiz To‘lqin', '♾️ Бесконечная волна') : activeBoss.name[lang]}
          </span>
        </div>
        <button type="button" className="mini-back-btn" onClick={startFight}>
          ↻ {t('Qayta', 'Заново')}
        </button>
      </header>

      {/* FULL-WIDTH CYBERPUNK BOSS BATTLE STAGE (SCREENSHOT #11!) */}
      <div className="tf-arena-box">
        <img src="/assets/banner-typing.jpg" alt="" className="tf-arena-bg" aria-hidden="true" />
        <div className="tf-lightning-glow" aria-hidden="true" />

        {/* TOP TUG-OF-WAR GOLDEN HEALTH BAR + RETRO DIGITAL CLOCK [ 59 ] */}
        <div className="tf-top-bars">
          <div className="tf-bar-side left">
            <div className="tf-gold-track">
              <div className="tf-gold-fill left" style={{ width: `${heroHpPct}%` }} />
            </div>
            <div className="tf-bar-meta">
              <span className="tf-mini-av"><img src={heroSpriteImg} alt="" /></span>
              <strong>@{playerName}</strong>
              <span className="tf-lvl">LV{Math.floor(heroLevel)}</span>
            </div>
          </div>

          <div className={`tf-retro-clock ${timeLeft <= 10 ? 'urgent' : ''}`}>
            {String(timeLeft).padStart(2, '0')}
          </div>

          <div className="tf-bar-side right">
            <div className="tf-gold-track">
              <div className="tf-gold-fill right" style={{ width: `${bossHpPct}%` }} />
            </div>
            <div className="tf-bar-meta right">
              <span className="tf-lvl">{activeBoss.cpm} CPM</span>
              <strong>{activeBoss.name[lang]}</strong>
              <span className="tf-mini-av boss"><img src={activeBoss.image} alt="" /></span>
            </div>
          </div>
        </div>

        {/* FREE-STANDING TRANSPARENT HERO vs TRANSPARENT BOSS ON THE BRIDGE! */}
        <div className="tf-fighters-floor">
          <div className={`arc-char left ${lungeSide === 'left' ? 'lunge-r' : ''} ${shakeSide === 'left' ? 'hit-shake' : ''}`}>
            <img src={heroSpriteImg} alt={hero.name[lang]} className="arc-char-sprite p1-glow" />
            <span className="arc-char-shadow" />
          </div>

          {strikeBanner && (
            <div className="strike-fx ltr crit">
              <div className="strike-beam" />
              <div className="strike-dmg">{strikeBanner}</div>
            </div>
          )}

          <div className={`arc-char right ${lungeSide === 'right' ? 'lunge-l' : ''} ${shakeSide === 'right' ? 'hit-shake' : ''}`}>
            <img src={activeBoss.image} alt={activeBoss.name[lang]} className="arc-char-sprite p2-glow" />
            <span className="arc-char-shadow" />
          </div>
        </div>
      </div>

      {/* LIVE METRICS ROW */}
      <div className="tf-metrics-strip">
        <div>
          <span>{t('tezlik', 'скорость')}</span>
          <strong>{liveCpm} CPM</strong>
          <small>({liveWpm} WPM)</small>
        </div>
        <div>
          <span>{t('aniqlik', 'точность')}</span>
          <strong>{liveAcc}%</strong>
        </div>
        <div>
          <span>{t('kombo', 'комбо')}</span>
          <strong style={{ color: '#42f0a0' }}>🔥 {streak}</strong>
        </div>
        <div style={{ marginLeft: 'auto' }}>
          <span>{activeBoss.isEndless ? t('satrlar:', 'строк:') : t('nokautgacha:', 'до нокаута:')}</span>
          <strong style={{ color: '#fde047' }}>{activeBoss.isEndless ? linesCompleted : charsToKo}</strong>
        </div>
      </div>

      {/* MULTI-LINE INTERACTIVE CODE / TEXT EDITOR (SCREENSHOT #11!) */}
      <button
        type="button"
        className="tf-mobile-kbd-hint"
        onClick={() => {
          mobileInputRef.current?.focus();
          window.setTimeout(() => codeBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 140);
        }}
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          width: '100%',
          padding: '8px 12px',
          marginBottom: 8,
          borderRadius: 10,
          border: '1px solid rgba(56, 189, 248, 0.35)',
          background: 'rgba(56, 189, 248, 0.1)',
          color: '#7dd3fc',
          fontSize: '0.82rem',
          fontWeight: 700,
          cursor: 'pointer',
        }}
      >
        <span>⌨️</span>
        <span>{t('Yozish uchun shu yerga yoki kod ustiga bosing', 'Нажмите сюда или на код, чтобы открыть клавиатуру')}</span>
      </button>
      <div
        ref={codeBoxRef}
        className={`tf-code-editor ${wrongFlash ? 'wrong-flash' : ''}`}
        onClick={() => {
          mobileInputRef.current?.focus();
          window.setTimeout(() => codeBoxRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 140);
        }}
      >
        {/* Hidden mobile-friendly keyboard capture input */}
        <input
          ref={mobileInputRef}
          type="text"
          className="tf-hidden-input"
          value=""
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          enterKeyHint="next"
          spellCheck={false}
          aria-label="Type code here"
          onFocus={() => setInputFocused(true)}
          onBlur={() => setInputFocused(false)}
          onKeyDown={e => {
            if (e.key === 'Enter') {
              e.preventDefault();
              processKey('Enter');
            }
          }}
          onChange={e => {
            const val = e.target.value;
            if (val.length > 0) {
              for (let ci = 0; ci < val.length; ci += 1) {
                processKey(val[ci]);
              }
            }
          }}
        />
        {outcome === 'running' && !inputFocused && (
          <div className="tf-mobile-tap-bar">
            ⌨️ {t('Yozish uchun shu yerga bosing', 'Нажмите сюда, чтобы открыть клавиатуру')}
          </div>
        )}

        {outcome !== 'running' ? (
          <div className="arena-result win">
            <h3>
              {outcome === 'win'
                ? `🏆 ${t('NOKAUT!', 'НОКАУТ!')} ${activeBoss.name[lang]} ${t('mag‘lub etildi!', 'повержен!')}`
                : `💥 ${activeBoss.name[lang]} ${t('tezroq chiqdi!', 'оказался быстрее!')}`}
            </h3>
            <p>
              {liveCpm} CPM ({liveWpm} WPM) • {liveAcc}% {t('aniqlik', 'точность')} • {linesCompleted} {t('satr', 'строк')}
            </p>
            <div className="arena-res-actions">
              <button type="button" className="arcade-cta-big sm" onClick={startFight}>
                ▶ {t('Qayta jang', 'Реванш')}
              </button>
              <button type="button" className="btn-ghost" onClick={() => setScreen('setup')}>
                {t('Boss tanlash', 'Выбрать босса')}
              </button>
            </div>
          </div>
        ) : (
          <div className="tf-lines-box">
            {lines.map((ln, lIdx) => (
              <div key={lIdx} className={`tf-line ${lIdx === lineIdx ? 'active' : lIdx < lineIdx ? 'done' : ''}`}>
                {ln.split('').map((ch, cIdx) => {
                  let cls = 'tf-ch';
                  if (lIdx < lineIdx || (lIdx === lineIdx && cIdx < charIdx)) cls += ' ok';
                  else if (lIdx === lineIdx && cIdx === charIdx) cls += ' cur';
                  return (
                    <span key={cIdx} className={cls}>
                      {ch}
                    </span>
                  );
                })}
                <span className={`tf-enter-mark ${lIdx === lineIdx && charIdx >= ln.length ? 'cur-enter' : ''}`}>↵</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="tf-footer-hint">
        {t(
          'Yangi qator — Enter, chekinish o‘zi qo‘yiladi. Noto‘g‘ri tugma kursorni siljitmaydi: to‘g‘risini bos.',
          'Новая строка — Enter, отступ ставится сам. Неверная клавиша не двигает курсор — жми верную.'
        )}
      </div>
    </div>
  );
}
