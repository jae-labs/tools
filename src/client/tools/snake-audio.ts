const MUTE_STORAGE_KEY = 'snakey-muted';

function readSavedMute(): boolean {
  try {
    return localStorage.getItem(MUTE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function saveMute(muted: boolean) {
  try {
    localStorage.setItem(MUTE_STORAGE_KEY, muted ? '1' : '0');
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

type AudioContextConstructor = typeof AudioContext;

function getAudioContextConstructor(): AudioContextConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as Window & {
    AudioContext?: AudioContextConstructor;
    webkitAudioContext?: AudioContextConstructor;
  };
  return win.AudioContext ?? win.webkitAudioContext ?? null;
}

export interface SnakeAudio {
  isMuted(): boolean;
  toggleMute(): boolean;
  unlock(): void;
  eat(): void;
  powerup(): void;
  death(): void;
  record(): void;
  click(): void;
  destroy(): void;
}

export function createSnakeAudio(): SnakeAudio {
  let muted = readSavedMute();
  let ctx: AudioContext | null = null;
  let lastEatAt = 0;

  const ensureContext = (): AudioContext | null => {
    if (muted) return null;
    if (!ctx) {
      const Ctor = getAudioContextConstructor();
      if (!Ctor) return null;
      try {
        ctx = new Ctor();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    return ctx;
  };

  const playTone = (
    audioCtx: AudioContext,
    type: OscillatorType,
    startFreq: number,
    endFreq: number,
    startOffset: number,
    duration: number,
    gainPeak: number,
  ) => {
    const t0 = audioCtx.currentTime + startOffset;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(startFreq, t0);
    if (endFreq !== startFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  };

  return {
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      saveMute(muted);
      if (!muted) ensureContext();
      return muted;
    },
    unlock() {
      ensureContext();
    },
    eat() {
      const now = performance.now();
      if (now - lastEatAt < 75) return;
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      lastEatAt = now;
      const jitter = 0.94 + Math.random() * 0.14;
      playTone(audioCtx, 'sine', 420 * jitter, 680 * jitter, 0, 0.08, 0.07);
    },
    powerup() {
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      playTone(audioCtx, 'triangle', 523.25, 523.25, 0, 0.11, 0.09);
      playTone(audioCtx, 'triangle', 659.25, 659.25, 0.07, 0.11, 0.09);
      playTone(audioCtx, 'triangle', 783.99, 1046.5, 0.14, 0.18, 0.1);
    },
    death() {
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      playTone(audioCtx, 'sawtooth', 190, 42, 0, 0.36, 0.11);
      playTone(audioCtx, 'triangle', 120, 32, 0.02, 0.42, 0.14);
      try {
        const len = Math.floor(audioCtx.sampleRate * 0.28);
        const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = (Math.random() * 2 - 1) * (1 - i / len);
        }
        const noise = audioCtx.createBufferSource();
        noise.buffer = buf;
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(900, audioCtx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(160, audioCtx.currentTime + 0.28);
        const gain = audioCtx.createGain();
        gain.gain.setValueAtTime(0.11, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 0.28);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(audioCtx.destination);
        noise.start();
      } catch {
        // Ignore buffer creation failures in restricted audio environments.
      }
    },
    record() {
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        playTone(audioCtx, 'triangle', freq, freq * 1.02, idx * 0.085, 0.22, 0.1);
      });
    },
    click() {
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      playTone(audioCtx, 'sine', 620, 480, 0, 0.045, 0.06);
    },
    destroy() {
      if (ctx) {
        void ctx.close().catch(() => {});
        ctx = null;
      }
    },
  };
}
