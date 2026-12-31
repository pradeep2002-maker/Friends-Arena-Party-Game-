let audioCtx: AudioContext | null = null;
let muted = false;

export function setSoundMuted(value: boolean): void {
  muted = value;
}

export function isSoundMuted(): boolean {
  return muted;
}

function getCtx(): AudioContext | null {
  if (muted || typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => undefined);
  }
  return audioCtx;
}

function tone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  gainPeak = 0.08,
  delay = 0,
  endFreq?: number,
): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export const soundFx = {
  click() {
    tone(520, 0.06, 'triangle', 0.06, 0, 660);
  },
  join() {
    tone(440, 0.09, 'triangle', 0.07, 0);
    tone(660, 0.14, 'triangle', 0.07, 0.07);
  },
  ready() {
    tone(587, 0.08, 'sine', 0.07, 0);
    tone(880, 0.12, 'sine', 0.07, 0.06);
  },
  correct() {
    tone(523.25, 0.12, 'triangle', 0.1, 0);
    tone(659.25, 0.12, 'triangle', 0.1, 0.08);
    tone(783.99, 0.14, 'triangle', 0.11, 0.16);
    tone(1046.5, 0.28, 'sine', 0.1, 0.24);
  },
  close() {
    tone(360, 0.12, 'sine', 0.06, 0, 420);
  },
  tick() {
    tone(780, 0.045, 'square', 0.025, 0);
  },
  roundStart() {
    tone(392, 0.12, 'triangle', 0.08, 0);
    tone(523.25, 0.14, 'triangle', 0.09, 0.1);
    tone(659.25, 0.22, 'triangle', 0.09, 0.2);
  },
  roundEnd() {
    tone(523.25, 0.14, 'triangle', 0.07, 0);
    tone(392, 0.22, 'triangle', 0.07, 0.12);
  },
  victory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    notes.forEach((n, i) => {
      tone(n, i === notes.length - 1 ? 0.45 : 0.13, 'triangle', 0.095, i * 0.1);
    });
  },
};
