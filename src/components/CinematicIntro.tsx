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
      <div className="cine-splash-root">
        <img src="/assets/intro-urdu-night.jpg" alt="" className="cine-splash-bg" aria-hidden="true" />
        <div className="cine-splash-vignette" aria-hidden="true" />
        <div className="cine-splash-topbar">
          <img src="/assets/urdu-logo-mint.png" alt="Urganch Davlat Universiteti" className="cine-splash-logo" />
          <button
            type="button"
            className="cine-close-x"
            onClick={() => {
              playClick(sound);
              onFinish();
            }}
            aria-label="Close"
          >
            ×
          </button>
        </div>

        <div className="cine-splash-center">
          <div className="cine-splash-kicker">&gt; URGANCH DAVLAT UNIVERSITETI · SUN’IY INTELLEKT LABORATORIYASI</div>
          <div className="cine-splash-pct">99,9 %</div>
          <p className="cine-splash-desc">
            {t(
              'Urganch Davlat Universiteti · Sun’iy Intellekt Laboratoriyasi 3.0 yig‘ilishi deyarli tayyor. Deyarli. Bu tunda universitetda nima bo‘lganini ko‘r — ovoz bilan.',
              'Сборка Ургенчского государственного университета · Лаборатории ИИ 3.0 почти готова. Почти. Посмотри, что случилось этой ночью — со звуком.'
            )}
          </p>

          <div className="cine-splash-actions">
            <button type="button" className="cine-btn-primary" onClick={() => startWithLang('UZ')}>
              ▶ O‘zbekcha ko‘rish
            </button>
            <button type="button" className="cine-btn-secondary" onClick={() => startWithLang('RU')}>
              ▶ Смотреть на русском
            </button>
          </div>

          <button
            type="button"
            className="cine-skip-link"
            onClick={() => {
              playClick(sound);
              onFinish();
            }}
          >
            {t('O‘tkazib yuborish', 'Пропустить')}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="reel-root">
      <div
        className="reel-frame"
        style={{
          display: 'flex',
          flexDirection: 'column',
          background: '#05080f',
          overflow: 'hidden',
        }}
      >
        <div style={{ flex: 1, minHeight: 0, position: 'relative', background: '#05080f' }}>
          <video
            key={videoSrc}
            ref={videoRef}
            src={videoSrc}
            playsInline
            autoPlay
            muted={muted}
            onEnded={onFinish}
            onClick={togglePlay}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              display: 'block',
              background: '#05080f',
              cursor: 'pointer',
            }}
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
