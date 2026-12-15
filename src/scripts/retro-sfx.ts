/**
 * Shared 90s / early-2000s tactile Web Audio click synthesizer + visited-room
 * passport tracker. Clicks are always enabled and unlock automatically on the
 * user's first pointer interaction. Zero audio files; pure Web Audio API.
 */

export type ClickPreset = 'detent' | 'switch' | 'card' | 'stamp' | 'tonearm' | 'badge';

const KEY_VISITED = 'enb-retro-rooms';

let audioCtx: AudioContext | null = null;
let initializedGlobalClicks = false;

export function recordVisitedRoom(roomId: string): string[] {
  let visited: string[] = [];
  try {
    const raw = window.localStorage.getItem(KEY_VISITED);
    if (raw) visited = JSON.parse(raw);
  } catch {
    visited = [];
  }
  if (roomId && !visited.includes(roomId)) {
    visited.push(roomId);
    try {
      window.localStorage.setItem(KEY_VISITED, JSON.stringify(visited));
    } catch {
      // ignore storage errors in private browsing
    }
  }
  return visited;
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) audioCtx = new Ctor();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    void audioCtx.resume();
  }
  return audioCtx;
}

/** Play a subtle, tactile vintage mechanical click. */
export function playRetroClick(preset: ClickPreset = 'detent'): void {
  const ctx = getContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const presets: Record<ClickPreset, { f0: number; f1: number; dur: number; type: OscillatorType; vol: number }> = {
    detent: { f0: 760, f1: 310, dur: 0.025, type: 'triangle', vol: 0.048 },
    switch: { f0: 940, f1: 420, dur: 0.03, type: 'square', vol: 0.032 },
    card: { f0: 540, f1: 240, dur: 0.034, type: 'triangle', vol: 0.045 },
    stamp: { f0: 260, f1: 95, dur: 0.058, type: 'sine', vol: 0.08 },
    tonearm: { f0: 440, f1: 180, dur: 0.042, type: 'triangle', vol: 0.06 },
    badge: { f0: 840, f1: 520, dur: 0.022, type: 'square', vol: 0.028 },
  };

  const p = presets[preset];
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = p.type;
  osc.frequency.setValueAtTime(p.f0, now);
  osc.frequency.exponentialRampToValueAtTime(p.f1, now + p.dur);

  gain.gain.setValueAtTime(p.vol, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + p.dur);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + p.dur);
}

/** Attach one passive delegated listener so buttons, knobs, links, and cards click cleanly. */
export function initGlobalRetroClicks(): void {
  if (initializedGlobalClicks || typeof document === 'undefined') return;
  initializedGlobalClicks = true;

  document.addEventListener(
    'pointerdown',
    (e) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const interactive = target.closest('button, a, summary, [role="button"], [role="tab"], label.pal-upload');
      if (!interactive) return;

      const customPreset = interactive.getAttribute('data-sfx') as ClickPreset | null;
      if (customPreset) {
        playRetroClick(customPreset);
      } else if (interactive.classList.contains('retro-btn')) {
        playRetroClick('switch');
      } else if (interactive.classList.contains('px88')) {
        playRetroClick('badge');
      } else {
        playRetroClick('detent');
      }
    },
    { passive: true },
  );
}
