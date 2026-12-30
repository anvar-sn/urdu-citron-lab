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
}: Props) {
  const t = (uz: string, ru: string) => (lang === 'UZ' ? uz : ru);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [muted, setMuted] = useState(!sound);
  const [paused, setPaused] = useState(false);

  const videoSrc = `/assets/video/intro-${lang === 'RU' ? 'ru' : 'uz'}.mp4?v=hd8`;

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = muted;
    const p = v.play();
    if (p && typeof p.catch === 'function') {
      p.catch(() => {
        // Autoplay with sound blocked by browser -> fallback muted autoplay
        v.muted = true;
        setMuted(true);
        v.play().catch(() => {});
      });
    }
  }, [videoSrc]);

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

  const switchLang = (nextLang: Language) => {
    if (nextLang === lang) return;
    playClick(sound);
    if (onSelectLang) onSelectLang(nextLang);
    else onToggleLang();
  };

  return (
    <div className="reel-root">
      <div className="reel-frame" style={{ position: 'relative', background: '#05080f' }}>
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

        {/* Compact Floating Top Controls */}
        <div
          style={{
            position: 'absolute',
            top: 22,
            left: 12,
            right: 12,
            zIndex: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            pointerEvents: 'none',
          }}
        >
          <div style={{ display: 'flex', gap: 6, pointerEvents: 'auto' }}>
            <button
              type="button"
              className={`reel-pill-btn ${lang === 'UZ' ? 'skip' : ''}`}
              onClick={() => switchLang('UZ')}
            >
              UZ
            </button>
            <button
              type="button"
              className={`reel-pill-btn ${lang === 'RU' ? 'skip' : ''}`}
              onClick={() => switchLang('RU')}
            >
              RU
            </button>
          </div>

          <div style={{ display: 'flex', gap: 6, pointerEvents: 'auto' }}>
            <button type="button" className="reel-pill-btn" onClick={toggleMute} aria-label="Sound">
              {muted ? '🔇' : '🔊'}
            </button>
            <button type="button" className="reel-pill-btn" onClick={togglePlay} aria-label="Play/Pause">
              {paused ? '▶' : '⏸'}
            </button>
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
    </div>
  );
}
