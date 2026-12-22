import { useEffect, useMemo, useRef, useState } from 'react';
import type { Language } from '../game';
import { BUG_BOSSES, HEROES } from '../data/superAppData';
import { playClick, playError, playPickup, playStep, playVictory } from '../sound';

type Props = {
  lang: Language;
  sound: boolean;
  onToggleLang: () => void;
  onFinish: () => void;
};

type IntroSceneSpec = {
  id: number;
  durationMs: number;
  cmd: string;
  outLines: { UZ: string[]; RU: string[] };
  outTone: 'mint' | 'danger' | 'cyan' | 'gold';
  subtitle: { UZ: string; RU: string };
};

const SCENES: IntroSceneSpec[] = [
  {
    id: 0,
    durationMs: 5200,
    cmd: '$ build urdu-release-3.0',
    outLines: {
      UZ: ['[######### ] 99,9 %', 'kutilmoqda: oxirgi 0,1 % ...'],
      RU: ['[######### ] 99,9 %', 'ожидание: последние 0,1 % ...'],
    },
    outTone: 'mint',
    subtitle: {
      UZ: 'Urganch, UrDU kampusi. CITRON LAB 3.0 yig‘ilishi — 99,9 %.',
      RU: 'Ургенч, кампус УрГУ. Сборка CITRON LAB 3.0 — 99,9 %.',
    },
  },
  {
    id: 1,
    durationMs: 5800,
    cmd: '$ status --campus',
    outLines: {
      UZ: ['! ERROR: 5 bugs in UrDU campus', '> Imlo xatosi', '> Merj-konflikt', '> Dedlayn 99.9%'],
      RU: ['! ERROR: 5 bugs in UrDU campus', '> Опечатка', '> Мердж-конфликт', '> Дедлайн 99.9%'],
    },
    outTone: 'danger',
    subtitle: {
      UZ: 'Ammo tunda kampus serverlariga baglar bostirib kirdi: Imlo xatosi, Merj-konflikt va Dedlayn!',
      RU: 'Но ночью в серверы кампуса прорвались баги: Опечатка, Мердж-конфликт и сам Дедлайн!',
    },
  },
  {
    id: 2,
    durationMs: 5400,
    cmd: '$ find bits --labs',
    outLines: {
      UZ: ['bits lost: 3D Lab, Arena, Sprint', '> qavatlar va xonalarga sochilgan'],
      RU: ['bits lost: 3D Lab, Arena, Sprint', '> разбросаны по этажам и залам'],
    },
    outTone: 'cyan',
    subtitle: {
      UZ: 'Ular relizning oxirgi bitlarini 3D laboratoriyalar va qavatlar bo‘ylab yashirib ketishdi.',
      RU: 'Они разнесли последние биты релиза по 3D-лабораториям и спрятали пасхалки.',
    },
  },
  {
    id: 3,
    durationMs: 6000,
    cmd: '$ sudo summon --hero',
    outLines: {
      UZ: ['teleport beam: LOCKED ON', '> UrDU dasturchisi yuklanmoqda...'],
      RU: ['teleport beam: LOCKED ON', '> загрузка героя УрГУ...'],
    },
    outTone: 'mint',
    subtitle: {
      UZ: 'Talabalarsiz relizni yig‘ib bo‘lmaydi. O‘rdakcha yangi qahramonni tizimga yuklamoqda!',
      RU: 'Без людей релиз не собрать. Утка запускает установку героя в систему!',
    },
  },
  {
    id: 4,
    durationMs: 5800,
    cmd: 'zones -> bits -> LVL 3.0',
    outLines: {
      UZ: ['bits: +10 • COMBO x5', '> QIZIL LVL 3 qiyofa ochildi!'],
      RU: ['bits: +10 • COMBO x5', '> КРАСНЫЙ LVL 3 разблокирован!'],
    },
    outTone: 'gold',
    subtitle: {
      UZ: 'Zonalardan o‘t, bit yig‘, Qizil LVL 3 darajagacha kuchay va umumiy yig‘ilishni oldinga sur!',
      RU: 'Проходи зоны, собирай биты, дорасти до Красного LVL 3 и двигай общую сборку!',
    },
  },
  {
    id: 5,
    durationMs: 6200,
    cmd: '$ git push urdu-release-3.0',
    outLines: {
      UZ: ['build: 100.0 % ✓', '> deploy: UrDU × CITRON LAB'],
      RU: ['build: 100.0 % ✓', '> deploy: УрГУ × CITRON LAB'],
    },
    outTone: 'mint',
    subtitle: {
      UZ: 'Bugun birgalikda 100% relizni ishga tushiramiz. Qani, boshladik!',
      RU: 'Сегодня выкатываем релиз на 100% вместе. Погнали!',
    },
  },
];

function CrownedDuckSvg() {
  return (
    <svg viewBox="0 0 40 40" className="reel-duck-svg" aria-hidden="true">
      {/* Golden crown with emerald gem */}
      <rect x="14" y="4" width="12" height="4" fill="#facc15" />
      <rect x="14" y="2" width="3" height="2" fill="#facc15" />
      <rect x="19" y="1" width="3" height="3" fill="#facc15" />
      <rect x="23" y="2" width="3" height="2" fill="#facc15" />
      <rect x="19" y="5" width="2" height="2" fill="#38e89e" />
      {/* Duck head & bill */}
      <rect x="13" y="8" width="13" height="10" rx="2" fill="#facc15" />
      <rect x="25" y="12" width="7" height="4" rx="1" fill="#f97316" />
      <rect x="21" y="10" width="2.5" height="3" fill="#0b111c" />
      <rect x="22" y="10" width="1" height="1" fill="#ffffff" />
      {/* Duck body, wing & royal necklace */}
      <rect x="8" y="18" width="20" height="12" rx="3" fill="#eab308" />
      <rect x="12" y="20" width="10" height="6" rx="1" fill="#fde047" />
      <rect x="15" y="18" width="8" height="2" fill="#f59e0b" />
      <rect x="18" y="18" width="2" height="2" fill="#38e89e" />
      {/* Feet */}
      <rect x="13" y="30" width="4" height="3" fill="#f97316" />
      <rect x="21" y="30" width="4" height="3" fill="#f97316" />
    </svg>
  );
}

export function CinematicIntro({ lang, sound, onToggleLang, onFinish }: Props) {
  const t = (uz: string, ru: string) => (lang === 'UZ' ? uz : ru);

  const [sceneIdx, setSceneIdx] = useState(0);
  const [sceneProgress, setSceneProgress] = useState(0); // 0..100
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(!sound);
  const [typedCount, setTypedCount] = useState(0);

  const scene = SCENES[sceneIdx];
  const fullTerminalText = useMemo(
    () => `${scene.cmd}\n${scene.outLines[lang].join('\n')}`,
    [scene, lang]
  );

  // Sound cues when entering each scene
  const prevSceneRef = useRef(-1);
  useEffect(() => {
    if (muted || prevSceneRef.current === sceneIdx) return;
    prevSceneRef.current = sceneIdx;
    if (sceneIdx === 1) playError(true);
    else if (sceneIdx === 3 || sceneIdx === 4) playPickup(true);
    else if (sceneIdx === 5) playVictory(true);
    else playStep(true);
  }, [sceneIdx, muted]);

  // Smooth progress timer & auto-advance across all 6 scenes
  useEffect(() => {
    if (paused) return;
    const tickMs = 50;
    const stepPct = (tickMs / scene.durationMs) * 100;
    const id = window.setInterval(() => {
      setSceneProgress(prev => {
        const next = prev + stepPct;
        if (next >= 100) {
          if (sceneIdx < SCENES.length - 1) {
            setSceneIdx(s => s + 1);
            setTypedCount(0);
            return 0;
          }
          return 100;
        }
        return next;
      });
    }, tickMs);
    return () => window.clearInterval(id);
  }, [paused, sceneIdx, scene.durationMs]);

  // Live Terminal Typewriter effect inside each scene
  useEffect(() => {
    setTypedCount(0);
  }, [sceneIdx, lang]);

  useEffect(() => {
    if (paused) return;
    if (typedCount >= fullTerminalText.length) return;
    const id = window.setTimeout(() => {
      setTypedCount(c => Math.min(fullTerminalText.length, c + 1));
    }, 34);
    return () => window.clearTimeout(id);
  }, [typedCount, fullTerminalText.length, paused]);

  const jumpToScene = (idx: number) => {
    const clamped = Math.max(0, Math.min(SCENES.length - 1, idx));
    setSceneIdx(clamped);
    setSceneProgress(0);
    setTypedCount(0);
    playClick(!muted);
  };

  const renderedText = fullTerminalText.slice(0, typedCount);
  const splitLines = renderedText.split('\n');
  const cmdLine = splitLines[0] || '';
  const outLinesRendered = splitLines.slice(1);

  return (
    <div className="reel-root">
      <div className="onb-glow-orb a" />
      <div className="onb-glow-orb b" />

      <div className="reel-frame">
        {/* 6-SEGMENT STORY PROGRESS BAR AT VERY TOP (Exact intro-ru.mp4 Reel Style!) */}
        <div className="reel-story-bars">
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

        {/* TOP HEADER STRIP: UrDU Green Logo + Sound / Pause / Lang / Skip */}
        <div className="reel-topbar">
          <img src="/assets/urdu-logo-light.png" alt="UrDU 1935" className="reel-urdu-logo" />
          <div className="reel-top-actions">
            <button
              type="button"
              className="reel-pill-btn"
              onClick={() => setMuted(m => !m)}
              title={muted ? 'Sound ON' : 'Sound OFF'}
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
            <button type="button" className="reel-pill-btn" onClick={onToggleLang}>
              {lang}
            </button>
            <button
              type="button"
              className="reel-pill-btn skip"
              onClick={() => {
                playClick(!muted);
                onFinish();
              }}
            >
              {t('O‘tkazib yuborish →', 'Пропустить →')}
            </button>
          </div>
        </div>

        {/* FLOATING TRANSLUCENT macOS TERMINAL OVERLAY (Exact intro-ru.mp4 Signature!) */}
        <div className="reel-terminal">
          <div className="reel-term-bar">
            <div className="mac-dots">
              <span className="dot red" /><span className="dot yellow" /><span className="dot green" />
            </div>
            <span className="reel-term-title">urdu-citron-3.0 — zsh</span>
          </div>
          <div className="reel-term-body">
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

        {/* MAIN ANIMATED VISUAL VIEWPORT (6 Distinct Cinematic Scenes!) */}
        <div className={`reel-viewport scene-${sceneIdx}`}>
          {/* Tap Left / Right Zones to Skip Prev / Next Scene */}
          <button type="button" className="reel-tap-zone left" aria-label="Previous" onClick={() => jumpToScene(sceneIdx - 1)} />
          <button type="button" className="reel-tap-zone right" aria-label="Next" onClick={() => (sceneIdx < SCENES.length - 1 ? jumpToScene(sceneIdx + 1) : onFinish())} />

          {/* SCENE 0: NIGHT URGANCH CAMPUS BUILDING AT 99.9% */}
          {sceneIdx === 0 && (
            <div className="rv-layer rv-s0">
              <img src="/assets/banner-typing.jpg" alt="" className="rv-bg zoom-slow" />
              <div className="rv-night-tint" />
              <div className="rv-moon" />
              <div className="rv-campus-grid-glow" />
              <div className="rv-center-badge">
                <span className="rv-pct-pill">99,9 %</span>
                <span className="rv-campus-lbl">URGANCH • UrDU 1935 × CITRON LAB</span>
              </div>
            </div>
          )}

          {/* SCENE 1: RED SKY BUG INVASION! */}
          {sceneIdx === 1 && (
            <div className="rv-layer rv-s1">
              <img src="/assets/banner-fighters.jpg" alt="" className="rv-bg red-alert" />
              <div className="rv-red-flash" />
              <div className="rv-boss-swarm">
                <img src={BUG_BOSSES[0].image} alt="Slime" className="rv-boss b1" />
                <img src={BUG_BOSSES[1].image} alt="Gremlin" className="rv-boss b2" />
                <img src={BUG_BOSSES[4].image} alt="Deadline" className="rv-boss b3" />
              </div>
            </div>
          )}

          {/* SCENE 2: LOST BITS FLOATING ACROSS 3D LAB FLOORS */}
          {sceneIdx === 2 && (
            <div className="rv-layer rv-s2">
              <img src="/assets/banner-robot3d.jpg" alt="" className="rv-bg zoom-slow" />
              <div className="rv-bits-rain">
                {Array.from({ length: 14 }, (_, i) => (
                  <span
                    key={i}
                    className="rv-bit-cube"
                    style={{
                      left: `${8 + (i * 6.5) % 84}%`,
                      top: `${14 + (i * 19) % 68}%`,
                      animationDelay: `${(i % 5) * 0.35}s`,
                    }}
                  />
                ))}
              </div>
              <div className="rv-floor-tags">
                <span>1-QAVAT • 3D LAB ∞</span>
                <span>2-QAVAT • IT FIGHTERS</span>
                <span>60s TYPE FIGHT</span>
              </div>
            </div>
          )}

          {/* SCENE 3: CROWNED DUCK LAUNCHES HOLOGRAPHIC HERO TELEPORTATION BEAM! */}
          {sceneIdx === 3 && (
            <div className="rv-layer rv-s3">
              <img src="/assets/banner-robot3d.jpg" alt="" className="rv-bg dim" />
              <div className="rv-teleport-beam" />
              <div className="rv-teleport-ring" />
              <img src="/assets/hero-casual.png" alt="Hero Teleport" className="rv-holo-hero" />
              <div className="rv-duck-desk">
                <CrownedDuckSvg />
              </div>
            </div>
          )}

          {/* SCENE 4: HERO DASHES, SMASHES BUG & EVOLVES TO RED LVL 3! */}
          {sceneIdx === 4 && (
            <div className="rv-layer rv-s4">
              <img src="/assets/banner-fighters.jpg" alt="" className="rv-bg" />
              <div className="rv-evo-stage">
                <div className="rv-evo-step s-a">
                  <img src="/assets/hero-mage.png" alt="LVL 0" />
                  <span>LVL 0</span>
                </div>
                <span className="rv-evo-arr">⚡</span>
                <div className="rv-evo-step s-b">
                  <img src="/assets/hero-mage-lvl2.png" alt="LVL 2" />
                  <span>LVL 2</span>
                </div>
                <span className="rv-evo-arr">🔥</span>
                <div className="rv-evo-step s-c">
                  <img src="/assets/hero-mage-lvl3.png" alt="LVL 3" />
                  <span className="red">LVL 3</span>
                </div>
              </div>
              <div className="rv-levelup-watermark">LEVEL UP</div>
            </div>
          )}

          {/* SCENE 5: 100% RELEASE FIREWORKS & ALL 6 HEROES CELEBRATE! */}
          {sceneIdx === 5 && (
            <div className="rv-layer rv-s5">
              <img src="/assets/banner-typing.jpg" alt="" className="rv-bg bright" />
              <div className="rv-sky-pillar" />
              <div className="rv-firework fw1" />
              <div className="rv-firework fw2" />
              <div className="rv-firework fw3" />
              <div className="rv-duck-roof">
                <CrownedDuckSvg />
              </div>
              <div className="rv-crowd-heroes">
                {HEROES.map((h, i) => (
                  <img
                    key={h.id}
                    src={i % 2 === 0 ? h.imageLvl3 : h.image}
                    alt={h.name[lang]}
                    style={{ animationDelay: `${i * 0.14}s` }}
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* CINEMATIC SUBTITLE PILL AT BOTTOM (Exact intro-ru.mp4 Caption Style!) */}
        <div className="reel-footer">
          <div className="reel-subtitle-pill">{scene.subtitle[lang]}</div>

          <div className="reel-bottom-nav">
            <span className="reel-step-count">
              {sceneIdx + 1} / {SCENES.length}
            </span>
            <button
              type="button"
              className="arcade-cta-big sm"
              onClick={() => {
                playVictory(!muted);
                onFinish();
              }}
            >
              {sceneIdx === SCENES.length - 1
                ? t('🚀 Qani, boshladik!', '🚀 Погнали!')
                : t('▶ O‘yinga kirish', '▶ Войти в игру')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
