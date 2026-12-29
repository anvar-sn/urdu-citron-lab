import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Language } from '../game';
import { playClick, playError, playPickup, playStep, playVictory } from '../sound';

type Props = {
  lang: Language;
  sound: boolean;
  onSelectLang?: (l: Language) => void;
  onToggleLang: () => void;
  onFinish: () => void;
  /** When true, skips splash gate and jumps directly to playing scene 0 */
  autoPlay?: boolean;
};

type IntroSceneSpec = {
  id: number;
  fallbackMs: number;
  bgImage: string;
  cmd: string;
  outLines: { UZ: string[]; RU: string[] };
  outTone: 'mint' | 'danger' | 'cyan' | 'gold';
  subtitle: { UZ: string; RU: string };
};

const SCENES: IntroSceneSpec[] = [
  {
    id: 0,
    fallbackMs: 6200,
    bgImage: '/assets/intro-urdu-night.jpg',
    cmd: '$ build urdu-release-3.0',
    outLines: {
      UZ: ['[######### ] 99,9 %', 'kutilmoqda: oxirgi 0,1 % ...'],
      RU: ['[######### ] 99,9 %', 'ожидание: последние 0,1 % ...'],
    },
    outTone: 'mint',
    subtitle: {
      UZ: 'Urganch Davlat Universiteti. Tungi kampus. Sun’iy Intellekt Laboratoriyasi relizi — 99,9 %.',
      RU: 'Ургенчский Государственный Университет. Ночной кампус. Лаборатория искусственного интеллекта — 99,9 %.',
    },
  },
  {
    id: 1,
    fallbackMs: 5600,
    bgImage: '/assets/intro-invasion.jpg',
    cmd: '$ status --urdu',
    outLines: {
      UZ: ['! ERROR: 5 dark bosses in Urganch Davlat Universiteti', '> Imlo Qotili • Null Malika • Dedlayn'],
      RU: ['! ERROR: 5 dark bosses in Urganch Davlat Universiteti', '> Жнец • Королева Нуля • Дедлайн'],
    },
    outTone: 'danger',
    subtitle: {
      UZ: 'Ammo tunda universitet serverlariga qorong‘u baglar bostirib kirdi: Imlo Qotili, Null Malika va Dedlayn Hukmdori!',
      RU: 'Но ночью в серверы университета прорвались тёмные баги: Жнец Синтаксиса, Королева Нуля и сам Владыка Дедлайна!',
    },
  },
  {
    id: 2,
    fallbackMs: 5200,
    bgImage: '/assets/intro-floors.jpg',
    cmd: '$ find bits --campus',
    outLines: {
      UZ: ['bits lost: floors 1 ... 6', 'zones: Unitree Go2 • AI Dron • Gumanoid • Sapyor'],
      RU: ['bits lost: floors 1 ... 6', 'zones: Unitree Go2 • AI-Дроны • Гуманоид • Сапёр'],
    },
    outTone: 'cyan',
    subtitle: {
      UZ: 'Ular oxirgi bitlarni Avtonom Dronlar, Unitree Go2, Gumanoid va Sapyor-Robot zallariga sochib yubordi.',
      RU: 'Они разбросали биты по залам AI-Дронов, Unitree Go2, Гуманоида и Робота-Сапёра.',
    },
  },
  {
    id: 3,
    fallbackMs: 5400,
    bgImage: '/assets/intro-duck-summon.jpg',
    cmd: '$ sudo ./install hero',
    outLines: {
      UZ: ['duck: authorized ✓', 'target: Urganch Davlat Universiteti talaba qahramoni'],
      RU: ['duck: authorized ✓', 'target: студент-герой УрГУ'],
    },
    outTone: 'mint',
    subtitle: {
      UZ: 'Talabalarsiz tizimni tiklab bo‘lmaydi! Oltin O‘rdakcha bosh terminaldan yangi qahramonni yuklamoqda.',
      RU: 'Без студентов систему не спасти! Золотая Утка запускает загрузку нового героя прямо из терминала.',
    },
  },
  {
    id: 4,
    fallbackMs: 5400,
    bgImage: '/assets/intro-floors.jpg',
    cmd: 'zones -> bits -> LVL 3.0',
    outLines: {
      UZ: ['bits: +10 • QIZIL LVL 3.0', '> barcha anime bosslarni mag‘lub et!'],
      RU: ['bits: +10 • КРАСНЫЙ LVL 3.0', '> победи главных тёмных боссов!'],
    },
    outTone: 'gold',
    subtitle: {
      UZ: 'Zonalardan o‘t, bit yig‘, 3-darajali qizil elita kuchini uyg‘ot va yovuz anime bosslarni mag‘lub et!',
      RU: 'Проходи зоны, собирай биты, открой силу третьего красного уровня и победи главных боссов кампуса!',
    },
  },
  {
    id: 5,
    fallbackMs: 5800,
    bgImage: '/assets/intro-celebration.jpg',
    cmd: '$ git push urdu-release-3.0',
    outLines: {
      UZ: ['build: 100,0 % ✓', '> Urganch Davlat Universiteti · Sun’iy Intellekt Laboratoriyasi'],
      RU: ['build: 100,0 % ✓', '> УрГУ · Лаборатория искусственного интеллекта'],
    },
    outTone: 'mint',
    subtitle: {
      UZ: 'Bugun barcha talabalar birgalikda 100% relizni ishga tushiramiz. Qani, boshladik!',
      RU: 'Сегодня мы вместе запустим релиз на 100%. УрГУ · Лаборатория искусственного интеллекта — погнали!',
    },
  },
];

/** Subtle Web Audio API ambient cyberpunk synth pad underneath the neural voiceover */
class IntroAmbientSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private oscs: OscillatorNode[] = [];
  private timer: number | null = null;

  start() {
    if (this.ctx) {
      this.setVolume(0.055);
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = 0.055;
      master.connect(ctx.destination);

      // Deep warm D-minor cinematic drone
      const freqs = [73.42, 110.0, 146.83]; // D2, A2, D3
      const oscs: OscillatorNode[] = [];
      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const g = ctx.createGain();
        osc.type = i === 0 ? 'triangle' : 'sine';
        osc.frequency.value = f;
        filter.type = 'lowpass';
        filter.frequency.value = 380;
        g.gain.value = i === 0 ? 0.55 : 0.28;
        osc.connect(filter);
        filter.connect(g);
        g.connect(master);
        osc.start();
        oscs.push(osc);
      });

      // Gentle retro-cyber pulse shimmer every 420ms
      const notes = [293.66, 349.23, 440.0, 523.25, 440.0, 349.23];
      let step = 0;
      const timer = window.setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running') return;
        const now = this.ctx.currentTime;
        const o = this.ctx.createOscillator();
        const eg = this.ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(notes[step % notes.length], now);
        eg.gain.setValueAtTime(0.0001, now);
        eg.gain.exponentialRampToValueAtTime(0.14, now + 0.04);
        eg.gain.exponentialRampToValueAtTime(0.0001, now + 0.36);
        o.connect(eg);
        eg.connect(master);
        o.start(now);
        o.stop(now + 0.38);
        step++;
      }, 420);

      this.ctx = ctx;
      this.masterGain = master;
      this.oscs = oscs;
      this.timer = timer;
    } catch {
      // ignore if audio blocked
    }
  }

  setVolume(val: number) {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(val, this.ctx.currentTime, 0.08);
    }
  }

  stop() {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.oscs.forEach(o => {
      try {
        o.stop();
      } catch {
        // ignore
      }
    });
    this.oscs = [];
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
    }
  }
}

export function CinematicIntro({ lang, sound, onSelectLang, onToggleLang, onFinish, autoPlay = false }: Props) {
  const [mode, setMode] = useState<'gate' | 'playing'>(autoPlay ? 'playing' : 'gate');
  const [activeLang, setActiveLang] = useState<Language>(lang);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [sceneProgress, setSceneProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(!sound);
  const [typedCount, setTypedCount] = useState(0);
  const [audioDurationMs, setAudioDurationMs] = useState<number | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const synthRef = useRef<IntroAmbientSynth | null>(null);
  const advanceTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    setActiveLang(lang);
  }, [lang]);

  const t = (uz: string, ru: string) => (activeLang === 'UZ' ? uz : ru);
  const scene = SCENES[sceneIdx];
  const fullTerminalText = useMemo(
    () => `${scene.cmd}\n${scene.outLines[activeLang].join('\n')}`,
    [scene, activeLang]
  );

  const stopAllAudio = useCallback(() => {
    if (advanceTimeoutRef.current !== null) {
      window.clearTimeout(advanceTimeoutRef.current);
      advanceTimeoutRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.onloadedmetadata = null;
      audioRef.current.pause();
      audioRef.current.src = '';
      audioRef.current = null;
    }
    if (synthRef.current) {
      synthRef.current.stop();
      synthRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopAllAudio();
  }, [stopAllAudio]);

  const handleExit = useCallback(() => {
    stopAllAudio();
    onFinish();
  }, [onFinish, stopAllAudio]);

  const startCinema = (chosenLang: Language) => {
    setActiveLang(chosenLang);
    if (onSelectLang) onSelectLang(chosenLang);
    else if (chosenLang !== lang) onToggleLang();

    setMuted(false);
    setPaused(false);
    setSceneIdx(0);
    setSceneProgress(0);
    setTypedCount(0);
    setMode('playing');

    // Start ambient synth right inside the user click gesture (unlocks mobile/Telegram audio!)
    if (!synthRef.current) synthRef.current = new IntroAmbientSynth();
    synthRef.current.start();
    playClick(true);
  };

  // Play real Uzbek / Russian neural MP3 voiceover whenever scene or language changes in playing mode
  useEffect(() => {
    if (mode !== 'playing') return;

    if (advanceTimeoutRef.current !== null) {
      window.clearTimeout(advanceTimeoutRef.current);
      advanceTimeoutRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current = null;
    }

    setAudioDurationMs(null);
    setSceneProgress(0);

    // Subtle SFX cue per scene
    if (!muted) {
      if (sceneIdx === 1) playError(true);
      else if (sceneIdx === 3 || sceneIdx === 4) playPickup(true);
      else if (sceneIdx === 5) playVictory(true);
      else playStep(true);
    }

    if (muted) {
      synthRef.current?.setVolume(0);
      return;
    }

    if (!synthRef.current) {
      synthRef.current = new IntroAmbientSynth();
      synthRef.current.start();
    } else {
      synthRef.current.setVolume(paused ? 0 : 0.055);
    }

    const langKey = activeLang === 'UZ' ? 'uz' : 'ru';
    const audio = new Audio(`/assets/audio/intro-${langKey}-${sceneIdx}.mp3`);
    audio.volume = 0.96;
    audioRef.current = audio;

    audio.onloadedmetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0.5) {
        setAudioDurationMs(Math.ceil(audio.duration * 1000) + 650);
      }
    };

    audio.onended = () => {
      if (sceneIdx < SCENES.length - 1) {
        advanceTimeoutRef.current = window.setTimeout(() => {
          setSceneIdx(s => Math.min(SCENES.length - 1, s + 1));
          setSceneProgress(0);
          setTypedCount(0);
        }, 550);
      } else {
        setSceneProgress(100);
      }
    };

    if (!paused) {
      audio.play().catch(() => {
        // Fallback silently to timer progression if browser blocks autoplay
      });
    }

    return () => {
      if (advanceTimeoutRef.current !== null) {
        window.clearTimeout(advanceTimeoutRef.current);
        advanceTimeoutRef.current = null;
      }
      audio.onended = null;
      audio.onloadedmetadata = null;
      audio.pause();
    };
  }, [mode, sceneIdx, activeLang, muted]);

  // Sync pause/resume with live audio element + synth
  useEffect(() => {
    if (mode !== 'playing') return;
    if (paused) {
      audioRef.current?.pause();
      synthRef.current?.setVolume(0);
    } else if (!muted) {
      audioRef.current?.play().catch(() => {});
      synthRef.current?.setVolume(0.055);
    }
  }, [paused, muted, mode]);

  // Smooth progress bar timer (synced to real MP3 duration, or fallback duration when muted)
  useEffect(() => {
    if (mode !== 'playing' || paused) return;
    const effectiveMs = audioDurationMs || scene.fallbackMs;
    const tickMs = 50;
    const stepPct = (tickMs / effectiveMs) * 100;

    const id = window.setInterval(() => {
      setSceneProgress(prev => {
        const audio = audioRef.current;
        if (!muted && audio && Number.isFinite(audio.duration) && audio.duration > 0.5) {
          const realPct = Math.min(100, (audio.currentTime / (audio.duration + 0.55)) * 100);
          if (realPct > prev) return realPct;
        }
        const next = prev + stepPct;
        if (next >= 100) {
          // If muted or audio didn't fire onended, advance automatically!
          if (muted || !audioRef.current || audioRef.current.paused) {
            if (sceneIdx < SCENES.length - 1) {
              setSceneIdx(s => s + 1);
              setTypedCount(0);
              return 0;
            }
          }
          return 100;
        }
        return next;
      });
    }, tickMs);

    return () => window.clearInterval(id);
  }, [mode, paused, muted, sceneIdx, scene.fallbackMs, audioDurationMs]);

  // Terminal typewriter animation
  useEffect(() => {
    setTypedCount(0);
  }, [sceneIdx, activeLang, mode]);

  useEffect(() => {
    if (mode !== 'playing' || paused) return;
    if (typedCount >= fullTerminalText.length) return;
    const id = window.setTimeout(() => {
      setTypedCount(c => Math.min(fullTerminalText.length, c + 1));
    }, 30);
    return () => window.clearTimeout(id);
  }, [typedCount, fullTerminalText.length, paused, mode]);

  const jumpToScene = (idx: number) => {
    const clamped = Math.max(0, Math.min(SCENES.length - 1, idx));
    setSceneIdx(clamped);
    setSceneProgress(0);
    setTypedCount(0);
    playClick(!muted);
  };

  // ============================================================================
  // STAGE A: PRE-INTRO SPLASH GATE (Exact Telegram Entry Screen — 99,9 %!)
  // ============================================================================
  if (mode === 'gate') {
    return (
      <div className="cine-gate-root">
        <img src="/assets/intro-urdu-night.jpg" alt="Urganch Davlat Universiteti 1935 Campus" className="cine-gate-bg" />
        <div className="cine-gate-vignette" />

        <div className="cine-gate-top">
          <img src="/assets/urdu-logo-light.png" alt="Urganch Davlat Universiteti 1935" className="cine-gate-logo" />
          <button type="button" className="cine-close-circle" onClick={handleExit} aria-label="Close">
            ×
          </button>
        </div>

        <div className="cine-gate-center">
          <div className="cine-gate-kicker">&gt; URDU 1935 · SUN’IY INTELLEKT LABORATORIYASI</div>
          <div className="cine-gate-pct">99,9 %</div>
          <p className="cine-gate-desc">
            {t(
              'Urganch Davlat Universiteti · Sun’iy Intellekt Laboratoriyasi 3.0 yig‘ilishi deyarli tayyor. Deyarli. Bu tunda universitetda nima bo‘lganini ko‘r — ovoz bilan.',
              'Сборка УрГУ · Лаборатория искусственного интеллекта 3.0 почти готова. Почти. Посмотри, что случилось этой ночью в университете — со звуком.'
            )}
          </p>

          <div className="cine-gate-btns">
            <button
              type="button"
              className="cine-btn-primary"
              onClick={() => startCinema('UZ')}
            >
              ▶ O‘zbekcha ko‘rish
            </button>
            <button
              type="button"
              className="cine-btn-secondary"
              onClick={() => startCinema('RU')}
            >
              ▶ Смотреть на русском
            </button>
          </div>

          <button type="button" className="cine-gate-skip" onClick={handleExit}>
            {t('O‘tkazib yuborish', 'Пропустить')}
          </button>
        </div>
      </div>
    );
  }

  // ============================================================================
  // STAGE B: 9:16 FULL-VIEWPORT CINEMA REEL (Blurred Side Pillars + Live Audio!)
  // ============================================================================
  const renderedText = fullTerminalText.slice(0, typedCount);
  const splitLines = renderedText.split('\n');
  const cmdLine = splitLines[0] || '';
  const outLinesRendered = splitLines.slice(1);

  return (
    <div className="cine-stage-root">
      {/* Blurred Ambient Widescreen Mirror Backdrop */}
      <img src={scene.bgImage} alt="" className="cine-ambient-blur" aria-hidden="true" />
      <div className="cine-ambient-shade" />

      {/* Top-Right Close Button on Desktop */}
      {/* Crisp Centered 9:16 Vertical Cinema Reel (100% locked inside 100dvh!) */}
      <div className="cine-reel-column">
        {/* Background Key Art per Scene */}
        <div className={`cine-art-layer scene-${sceneIdx}`}>
          <img
            key={`${sceneIdx}-${scene.bgImage}`}
            src={scene.bgImage}
            alt=""
            className={`cine-art-img ${sceneIdx === 1 ? 'shake-once' : 'ken-burns'}`}
          />

          {/* Scene-Specific Dynamic Overlays (Dark Anime Bosses / Bits / LVL 3 Evolution!) */}
          {sceneIdx === 0 && (
            <div className="cine-ov-center">
              <div className="cine-pct-badge">99,9 %</div>
              <div className="cine-sub-chip">URGANCH DAVLAT UNIVERSITETI • 1935</div>
            </div>
          )}

          {sceneIdx === 1 && (
            <div className="cine-ov-bosses">
              <img src="/assets/villain-syntax-reaper.png" alt="Syntax Reaper" className="cine-boss-sprite left" />
              <img src="/assets/villain-shadow-monarch.png" alt="Deadline Monarch" className="cine-boss-sprite center" />
              <img src="/assets/villain-null-valkyrie.png" alt="Null Valkyrie" className="cine-boss-sprite right" />
            </div>
          )}

          {sceneIdx === 2 && (
            <div className="cine-ov-bits">
              {Array.from({ length: 12 }, (_, i) => (
                <span
                  key={i}
                  className="rv-bit-cube"
                  style={{
                    left: `${10 + ((i * 17) % 80)}%`,
                    top: `${24 + ((i * 19) % 52)}%`,
                    animationDelay: `${(i % 4) * 0.35}s`,
                  }}
                />
              ))}
              <div className="cine-lab-pills">
                <span>🤖 Unitree Go2</span>
                <span>🚁 {t('Avtonom Dronlar', 'AI-Дроны')}</span>
                <span>🦾 {t('Gumanoid Robot', 'Гуманоид')}</span>
                <span>🚜 {t('Sapyor-Robot', 'Робот-Сапёр')}</span>
              </div>
            </div>
          )}

          {sceneIdx === 4 && (
            <div className="cine-ov-evo">
              <div className="cine-evo-bg-shade" />
              <div className="cine-levelup-banner">LEVEL UP</div>
              <div className="cine-evo-row">
                <div className="cine-evo-item">
                  <img src="/assets/hero-mage.png" alt="LVL 1" />
                  <span>LVL 1</span>
                </div>
                <span className="cine-evo-arrow">⚡</span>
                <div className="cine-evo-item mid">
                  <img src="/assets/hero-mage-lvl2.png" alt="LVL 2" />
                  <span>LVL 2</span>
                </div>
                <span className="cine-evo-arrow">🔥</span>
                <div className="cine-evo-item max">
                  <img src="/assets/hero-mage-lvl3.png" alt="LVL 3" />
                  <span className="red">LVL 3</span>
                </div>
              </div>
              <div className="cine-vs-strip">
                <span>VS</span>
                <img src="/assets/villain-shadow-monarch.png" alt="Shadow Monarch" />
                <img src="/assets/villain-kernel-dragon.png" alt="Kernel Dragonlord" />
                <img src="/assets/villain-loop-demon.png" alt="Loop Demon" />
              </div>
            </div>
          )}
        </div>

        {/* Tap Left / Right Zones */}
        <button
          type="button"
          className="cine-tap left"
          aria-label="Previous"
          onClick={() => jumpToScene(sceneIdx - 1)}
        />
        <button
          type="button"
          className="cine-tap right"
          aria-label="Next"
          onClick={() => (sceneIdx < SCENES.length - 1 ? jumpToScene(sceneIdx + 1) : handleExit())}
        />

        {/* Top 6-Segment Story Progress Bar */}
        <div className="cine-top-hud">
          <div className="reel-story-bars compact">
            {SCENES.map((s, i) => {
              const pct = i < sceneIdx ? 100 : i === sceneIdx ? sceneProgress : 0;
              return (
                <button
                  key={s.id}
                  type="button"
                  className="reel-bar-track"
                  onClick={() => jumpToScene(i)}
                  aria-label={`Scene ${i + 1}`}
                >
                  <span className="reel-bar-fill" style={{ width: `${pct}%` }} />
                </button>
              );
            })}
          </div>

          <div className="cine-controls-row">
            <span className="cine-voice-tag">
              {muted ? '🔇' : '🎙️'} {activeLang === 'UZ' ? 'UZ Ovoz' : 'RU Голос'} • {sceneIdx + 1}/{SCENES.length}
            </span>
            <div className="cine-controls-btns">
              <button
                type="button"
                className="reel-pill-btn"
                onClick={() => setMuted(m => !m)}
                title={muted ? 'Unmute' : 'Mute'}
              >
                {muted ? '🔇' : '🔊'}
              </button>
              <button
                type="button"
                className="reel-pill-btn"
                onClick={() => setPaused(p => !p)}
                title={paused ? 'Play' : 'Pause'}
              >
                {paused ? '▶' : '⏸'}
              </button>
              <button
                type="button"
                className="reel-pill-btn"
                onClick={() => {
                  const nextLang: Language = activeLang === 'UZ' ? 'RU' : 'UZ';
                  setActiveLang(nextLang);
                  if (onSelectLang) onSelectLang(nextLang);
                  else onToggleLang();
                }}
              >
                {activeLang}
              </button>
              <button
                type="button"
                className="reel-pill-btn cine-inline-close"
                onClick={handleExit}
                aria-label="Close"
                title={t('Yopish', 'Закрыть')}
              >
                ×
              </button>
            </div>
          </div>

          {/* Translucent macOS Terminal Window (Exact Screenshot #2-#7 Signature!) */}
          <div className="cine-terminal">
            <div className="reel-term-bar">
              <div className="mac-dots">
                <span className="dot red" />
                <span className="dot yellow" />
                <span className="dot green" />
              </div>
              <span className="reel-term-title">urdu-release-3.0 — zsh</span>
            </div>
            <div className="cine-term-body">
              <div className="reel-term-cmd">
                {cmdLine}
                {outLinesRendered.length === 0 && <span className="reel-cursor" />}
              </div>
              {outLinesRendered.map((ln, idx) => (
                <div key={idx} className={`reel-term-out ${scene.outTone}`}>
                  {ln}
                  {idx === outLinesRendered.length - 1 && <span className="reel-cursor" />}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Guaranteed-Visible Bottom Subtitle Card (NEVER drops off-screen!) */}
        <div className="cine-bottom-safe">
          <div className="cine-subtitle-box">{scene.subtitle[activeLang]}</div>

          {sceneIdx === SCENES.length - 1 && (
            <button
              type="button"
              className="cine-finish-cta"
              onClick={() => {
                playVictory(!muted);
                handleExit();
              }}
            >
              🚀 {t('Ketdik — O‘yinga kirish!', 'Погнали — Войти в игру!')}
            </button>
          )}
        </div>
      </div>

      {/* Bottom-Right Skip Pill (Exact Screenshot #2-#7 Position!) */}
      <button
        type="button"
        className="cine-skip-floating"
        onClick={() => {
          playClick(!muted);
          handleExit();
        }}
      >
        {t('O‘tkazib yuborish ›', 'Пропустить ›')}
      </button>
    </div>
  );
}
