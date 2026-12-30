import { useEffect, useRef, useState } from 'react';
import type { Language } from '../game';
import { playClick } from '../sound';

type Props = {
  lang: Language;
  sound: boolean;
  onSelectLang?: (l: Language) => void;
  onToggleLang: () => void;
  onFinish: () => void;
  /** When true, skips splash gate and jumps directly to playing video */
  autoPlay?: boolean;
};

export function CinematicIntro({
  lang,
  sound,
  onSelectLang,
  onToggleLang,
  onFinish,
  autoPlay = false,
}: Props) {
  const t = (uz: string, ru: string) => (lang === 'UZ' ? uz : ru);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [started, setStarted] = useState(autoPlay);
  const [muted, setMuted] = useState(!sound);
  const [paused, setPaused] = useState(false);

  const videoSrc = `/assets/video/intro-${lang === 'RU' ? 'ru' : 'uz'}.mp4?v=hd8`;

  useEffect(() => {
    if (!started) return;
    const v = videoRef.current;
    if (!v) return;
    v.muted = muted;
    const p = v.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        v.muted = true;
        setMuted(true);
        v.play().catch(() => {});
      });
    }
  }, [started, videoSrc]);

  const startWithLang = (chosen: Language) => {
    playClick(sound);
    if (chosen !== lang) {
      if (onSelectLang) onSelectLang(chosen);
      else onToggleLang();
    }
    setMuted(!sound);
    setPaused(false);
    setStarted(true);
  };

  const toggleMute = () => {
    const v = videoRef.current;
    const next = !muted;
    setMuted(next);
    if (v) v.muted = next;
    playClick(sound);
  };

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
      setPaused(false);
    } else {
      v.pause();
      setPaused(true);
    }
    playClick(sound);
  };

  if (!started) {
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 90,
          background: '#05080f',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'flex-end',
          padding: '24px 18px 44px',
          overflow: 'hidden',
        }}
      >
        <img
          src="/assets/intro-urdu-night.jpg"
          alt=""
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            opacity: 0.72,
            pointerEvents: 'none',
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(180deg, rgba(5,8,15,0.22) 0%, rgba(5,8,15,0.48) 45%, rgba(5,8,15,0.95) 88%, #05080f 100%)',
            pointerEvents: 'none',
          }}
        />

        <div
          style={{
            position: 'absolute',
            top: 'calc(var(--tg-safe-top, 0px) + 14px)',
            left: 16,
            right: 16,
            zIndex: 5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <img
            src="/assets/urdu-logo-light.png"
            alt="Urganch Davlat Universiteti"
            style={{ height: 34, width: 'auto', objectFit: 'contain' }}
          />
          <button
            type="button"
            onClick={() => {
              playClick(sound);
              onFinish();
            }}
            aria-label="Close"
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              border: '1px solid rgba(148,163,184,0.3)',
              background: 'rgba(10,16,28,0.8)',
              color: '#e2e8f0',
              fontSize: 20,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            ×
          </button>
        </div>

        <div
          style={{
            position: 'relative',
            zIndex: 5,
            width: 'min(420px, 100%)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            textAlign: 'left',
            gap: 12,
          }}
        >
          <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', color: '#6ee7b7', fontFamily: 'monospace' }}>
            &gt; {t('URGANCH DAVLAT UNIVERSITETI · SUN’IY INTELLEKT LABORATORIYASI', 'УРГЕНЧСКИЙ ГОСУНИВЕРСИТЕТ · ЛАБОРАТОРИЯ ИИ')}
          </div>
          <div style={{ fontSize: 56, fontWeight: 900, lineHeight: 1, color: '#42f0a0', textShadow: '0 0 28px rgba(66,240,160,0.55)' }}>
            99,9 %
          </div>
          <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: '#cbd5e1', maxWidth: 380 }}>
            {t(
              'Urganch Davlat Universiteti · Sun’iy Intellekt Laboratoriyasi 3.0 yig‘ilishi deyarli tayyor. Deyarli. Bu tunda universitetda nima bo‘lganini ko‘r — ovoz bilan.',
              'Сборка Ургенчского государственного университета · Лаборатории ИИ 3.0 почти готова. Почти. Посмотри, что случилось этой ночью — со звуком.'
            )}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, width: '100%', marginTop: 8 }}>
            <button
              type="button"
              onClick={() => startWithLang('UZ')}
              style={{
                width: '100%',
                padding: '14px 18px',
                borderRadius: 12,
                border: 'none',
                background: 'linear-gradient(135deg, #34d399, #10b981)',
                color: '#051b14',
                fontSize: 15,
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 8px 24px rgba(16,185,129,0.35)',
              }}
            >
              ▶ O‘zbekcha ko‘rish
            </button>
            <button
              type="button"
              onClick={() => startWithLang('RU')}
              style={{
                width: '100%',
                padding: '13px 18px',
                borderRadius: 12,
                border: '1px solid rgba(148,163,184,0.32)',
                background: 'rgba(15,23,42,0.82)',
                color: '#f1f5f9',
                fontSize: 15,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              ▶ Смотреть на русском
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              playClick(sound);
              onFinish();
            }}
            style={{
              marginTop: 4,
              alignSelf: 'center',
              background: 'none',
              border: 'none',
              color: '#94a3b8',
              fontSize: 13,
              fontWeight: 600,
              cursor: 'pointer',
              padding: '6px 12px',
            }}
          >
            {t('O‘tkazib yuborish', 'Пропустить')}
          </button>
        </div>
      </div>
    );
  }

  const sceneStarts = lang === 'RU'
    ? [0, 12.4, 19.66, 29.58, 37.78, 44.68]
    : [0, 10.57, 17.69, 28.05, 35.43, 42.86];

  const jumpScene = (dir: -1 | 1) => {
    const v = videoRef.current;
    if (!v) return;
    playClick(sound);
    const cur = v.currentTime;
    let idx = 0;
    for (let i = sceneStarts.length - 1; i >= 0; i--) {
      if (cur >= sceneStarts[i] - 0.15) {
        idx = i;
        break;
      }
    }
    const target = idx + dir;
    if (target >= sceneStarts.length) {
      onFinish();
      return;
    }
    v.currentTime = sceneStarts[Math.max(0, target)];
    if (v.paused) {
      v.play().catch(() => {});
      setPaused(false);
    }
  };

  return (
    <div
      className="reel-root"
      style={{
        paddingTop: 'calc(var(--tg-safe-top, 0px) + 12px)',
        paddingBottom: 'calc(var(--tg-safe-bottom, 0px) + 12px)',
        boxSizing: 'border-box',
      }}
    >
      <div
        className="reel-frame"
        style={{
          display: 'flex',
          flexDirection: 'column',
          width: 'min(420px, 94vw)',
          height: '100%',
          maxHeight: 'min(820px, calc(100vh - var(--tg-safe-top, 0px) - var(--tg-safe-bottom, 0px) - 24px))',
          background: '#05080f',
          overflow: 'hidden',
        }}
      >
        <div style={{ flex: 1, minHeight: 0, position: 'relative', background: '#05080f', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <video
            key={videoSrc}
            ref={videoRef}
            src={videoSrc}
            playsInline
            autoPlay
            muted={muted}
            onEnded={onFinish}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              display: 'block',
              background: '#05080f',
            }}
          />
          {/* Instagram Stories-style invisible tap zones: Left = Prev scene, Center = Pause/Play, Right = Next scene */}
          <button
            type="button"
            aria-label="Previous scene"
            onClick={() => jumpScene(-1)}
            style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: '30%', background: 'transparent', border: 'none', cursor: 'pointer', zIndex: 4 }}
          />
          <button
            type="button"
            aria-label="Play or pause"
            onClick={togglePlay}
            style={{ position: 'absolute', left: '30%', top: 0, bottom: 0, width: '35%', background: 'transparent', border: 'none', cursor: 'pointer', zIndex: 4 }}
          />
          <button
            type="button"
            aria-label="Next scene"
            onClick={() => jumpScene(1)}
            style={{ position: 'absolute', right: 0, top: 0, bottom: 0, width: '35%', background: 'transparent', border: 'none', cursor: 'pointer', zIndex: 4 }}
          />
        </div>

        {/* Clean Bottom Control Bar — ZERO overlap with the video's top terminal bar! */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            padding: '10px 12px',
            background: '#070b14',
            borderTop: '1px solid rgba(148, 163, 184, 0.16)',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className={`reel-pill-btn ${lang === 'UZ' ? 'skip' : ''}`}
              onClick={() => startWithLang('UZ')}
            >
              UZ
            </button>
            <button
              type="button"
              className={`reel-pill-btn ${lang === 'RU' ? 'skip' : ''}`}
              onClick={() => startWithLang('RU')}
            >
              RU
            </button>
            <button type="button" className="reel-pill-btn" onClick={toggleMute} aria-label="Sound">
              {muted ? '🔇' : '🔊'}
            </button>
            <button type="button" className="reel-pill-btn" onClick={togglePlay} aria-label="Play/Pause">
              {paused ? '▶' : '⏸'}
            </button>
          </div>

          <button
            type="button"
            className="reel-pill-btn skip"
            onClick={() => {
              playClick(sound);
              onFinish();
            }}
          >
            {t('O‘tkazib yuborish →', 'Пропустить →')}
          </button>
        </div>
      </div>
    </div>
  );
}
