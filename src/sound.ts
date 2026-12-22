// Synthesized retro-tech Web Audio API cues (zero external audio files needed)
let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tone(freq: number, duration: number, type: OscillatorType = 'sine', gainVal = 0.06, delay = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playClick(enabled: boolean) {
  if (!enabled) return;
  tone(540, 0.055, 'triangle', 0.045);
}

export function playStep(enabled: boolean) {
  if (!enabled) return;
  tone(320, 0.06, 'sine', 0.04);
}

export function playPickup(enabled: boolean) {
  if (!enabled) return;
  tone(480, 0.08, 'triangle', 0.055, 0);
  tone(720, 0.11, 'triangle', 0.055, 0.065);
}

export function playError(enabled: boolean) {
  if (!enabled) return;
  tone(210, 0.14, 'sawtooth', 0.055, 0);
  tone(150, 0.2, 'sawtooth', 0.055, 0.1);
}

export function playVictory(enabled: boolean) {
  if (!enabled) return;
  tone(523.25, 0.12, 'triangle', 0.065, 0);
  tone(659.25, 0.12, 'triangle', 0.065, 0.09);
  tone(783.99, 0.14, 'triangle', 0.065, 0.18);
  tone(1046.5, 0.28, 'triangle', 0.075, 0.28);
}
