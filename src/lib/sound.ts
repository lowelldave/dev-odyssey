import { useStore } from '../store';
import { schedulePunch, scheduleSlash, scheduleWhoosh, type SlashDir, type SlashWeight } from './slashsynth';

/**
 * Tiny RPG-style sound effects synthesised with the Web Audio API.
 * No audio files: every sound is a few short oscillator notes.
 * Browsers only allow audio after a user gesture, and every sound here is
 * triggered by one, so nothing ever plays on page load.
 */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;

function audio() {
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

interface Note {
  freq: number;
  /** seconds after the sound starts */
  at?: number;
  dur: number;
  type?: OscillatorType;
  vol?: number;
  /** glide to this frequency over the note */
  to?: number;
}

function play(notes: Note[]) {
  if (!useStore.getState().sound) return;
  const ac = audio();
  if (!ac || !master) return;
  const t0 = ac.currentTime + 0.005;
  for (const n of notes) {
    const start = t0 + (n.at ?? 0);
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = n.type ?? 'triangle';
    osc.frequency.setValueAtTime(n.freq, start);
    if (n.to) osc.frequency.exponentialRampToValueAtTime(n.to, start + n.dur);
    const vol = n.vol ?? 0.18;
    // quick attack, smooth release: no clicks
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(vol, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + n.dur);
    osc.connect(gain).connect(master);
    osc.start(start);
    osc.stop(start + n.dur + 0.02);
  }
}

export type Sfx =
  | 'click'
  | 'confirm'
  | 'back'
  | 'error'
  | 'victory'
  | 'levelup'
  | 'toggle'
  | 'purify'
  | 'cursor'
  | 'hit'
  | 'hurt'
  | 'defeat'
  | 'hint'
  | 'inn'
  | 'campfire'
  | 'chest'
  | 'save'
  | 'coin'
  | 'potion'
  | 'deflect'
  | 'text';

const SOUNDS: Record<Sfx, () => void> = {
  // soft two-step menu blip
  click: () =>
    play([
      { freq: 1320, dur: 0.045, vol: 0.09 },
      { freq: 1760, at: 0.035, dur: 0.05, vol: 0.07 },
    ]),
  // bright rising chime for opening a quest / area
  confirm: () =>
    play([
      { freq: 784, dur: 0.07, vol: 0.12 },
      { freq: 1175, at: 0.06, dur: 0.08, vol: 0.12 },
      { freq: 1568, at: 0.12, dur: 0.14, vol: 0.1, type: 'sine' },
    ]),
  back: () =>
    play([
      { freq: 1175, dur: 0.05, vol: 0.08 },
      { freq: 784, at: 0.045, dur: 0.07, vol: 0.08 },
    ]),
  toggle: () => play([{ freq: 990, dur: 0.06, vol: 0.1, type: 'square', to: 1480 }]),
  // low "bonk"
  error: () =>
    play([
      { freq: 220, dur: 0.12, vol: 0.12, type: 'square', to: 150 },
      { freq: 165, at: 0.1, dur: 0.18, vol: 0.1, type: 'square', to: 110 },
    ]),
  // short fanfare: rising arpeggio then a held chord
  victory: () => {
    const lead: [number, number][] = [
      [523, 0],
      [659, 0.11],
      [784, 0.22],
      [1047, 0.33],
    ];
    play([
      ...lead.map(([freq, at]) => ({ freq, at, dur: 0.12, vol: 0.14, type: 'square' as const })),
      { freq: 1047, at: 0.46, dur: 0.6, vol: 0.12, type: 'square' },
      { freq: 784, at: 0.46, dur: 0.6, vol: 0.09 },
      { freq: 523, at: 0.46, dur: 0.6, vol: 0.09 },
      { freq: 262, at: 0.46, dur: 0.6, vol: 0.1, type: 'sine' },
    ]);
  },
  // the corruption lifts: a soft swell under a shimmering, bell-like arpeggio
  purify: () =>
    play([
      { freq: 196, dur: 1.4, vol: 0.08, type: 'sine', to: 392 },
      ...[784, 988, 1175, 1568, 1976, 2349].map((freq, i) => ({ freq, at: 0.15 + i * 0.09, dur: 0.5, vol: 0.07, type: 'sine' as const })),
      { freq: 1568, at: 0.8, dur: 0.9, vol: 0.06, type: 'triangle' },
      { freq: 1175, at: 0.8, dur: 0.9, vol: 0.06, type: 'sine' },
    ]),
  cursor: () => play([{ freq: 1100, dur: 0.03, vol: 0.06, type: 'square' }]),
  // a sword landing
  hit: () => battleSfx('hit'),
  // the hero is struck
  hurt: () =>
    play([
      { freq: 300, dur: 0.14, vol: 0.14, type: 'square', to: 120 },
      { freq: 120, at: 0.1, dur: 0.16, vol: 0.12, type: 'sawtooth', to: 70 },
    ]),
  // slow falling line
  defeat: () => play([392, 330, 262, 196, 147].map((freq, i) => ({ freq, at: i * 0.2, dur: 0.3, vol: 0.12, type: 'triangle' as const }))),
  hint: () =>
    play([
      { freq: 1047, dur: 0.08, vol: 0.09, type: 'sine' },
      { freq: 1568, at: 0.07, dur: 0.18, vol: 0.09, type: 'sine' },
    ]),
  // warm restful chord
  inn: () =>
    play([
      { freq: 262, dur: 0.9, vol: 0.09, type: 'sine' },
      { freq: 330, at: 0.12, dur: 0.9, vol: 0.09, type: 'sine' },
      { freq: 392, at: 0.24, dur: 0.9, vol: 0.09, type: 'sine' },
      { freq: 523, at: 0.36, dur: 1.0, vol: 0.08, type: 'triangle' },
    ]),
  // crackle, then a soft chord
  campfire: () =>
    play([
      { freq: 90, dur: 0.05, vol: 0.07, type: 'sawtooth', to: 400 },
      { freq: 130, at: 0.08, dur: 0.05, vol: 0.06, type: 'sawtooth', to: 300 },
      { freq: 330, at: 0.2, dur: 0.6, vol: 0.07, type: 'sine' },
      { freq: 494, at: 0.3, dur: 0.6, vol: 0.06, type: 'sine' },
    ]),
  chest: () =>
    play([
      { freq: 200, dur: 0.08, vol: 0.1, type: 'square', to: 300 },
      ...[659, 784, 988, 1319].map((freq, i) => ({ freq, at: 0.1 + i * 0.07, dur: 0.14, vol: 0.09, type: 'triangle' as const })),
    ]),
  save: () =>
    play([
      { freq: 988, dur: 0.1, vol: 0.09, type: 'sine' },
      { freq: 1319, at: 0.1, dur: 0.1, vol: 0.09, type: 'sine' },
      { freq: 1976, at: 0.2, dur: 0.3, vol: 0.08, type: 'sine' },
    ]),
  // two bright coin blips
  coin: () =>
    play([
      { freq: 1320, dur: 0.07, vol: 0.1, type: 'square' },
      { freq: 1760, at: 0.07, dur: 0.18, vol: 0.1, type: 'square' },
    ]),
  // a rising glug
  potion: () =>
    play([
      { freq: 300, dur: 0.1, vol: 0.12, type: 'triangle', to: 500 },
      { freq: 420, at: 0.09, dur: 0.1, vol: 0.12, type: 'triangle', to: 700 },
      { freq: 600, at: 0.18, dur: 0.14, vol: 0.1, type: 'triangle', to: 950 },
    ]),
  // metallic clang
  deflect: () =>
    play([
      { freq: 880, dur: 0.06, vol: 0.12, type: 'square' },
      { freq: 1200, at: 0.02, dur: 0.25, vol: 0.09, type: 'sine' },
    ]),
  // dialogue typewriter blip (throttled in sfx)
  text: () => play([{ freq: 520, dur: 0.02, vol: 0.04, type: 'square' }]),
  // sparkly fast run upwards
  levelup: () =>
    play(
      [523, 659, 784, 988, 1175, 1397, 1568, 2093].map((freq, i) => ({
        freq,
        at: 0.6 + i * 0.055,
        dur: 0.12,
        vol: 0.1,
        type: 'triangle' as const,
      })),
    ),
};

/* ------------------------------------------------------------------ */
/* Battle effects (src/components/battle/fx). Approved in the animation preview. */
/* ------------------------------------------------------------------ */

/** the sounds the battle effects ask for. hurt, deflect and potion are the same sounds as the Sfx entries above. */
export type BattleSound =
  | 'hit'
  | 'hurt'
  | 'deflect'
  | 'potion'
  | 'swing'
  | 'cut'
  | 'swish'
  | 'enemyCrit'
  | 'charge'
  | 'shieldUp'
  | 'finish'
  | 'introSting'
  | 'introStingBoss';

/** extra detail for the sword sounds: which way it cuts, how heavy, and (swing and swish) how long the swing lasts in seconds */
export interface BattleSoundOpts {
  dir?: SlashDir;
  weight?: SlashWeight;
  len?: number;
}

const BATTLE_NOTES: Partial<Record<BattleSound, Note[]>> = {
  // a heavy falling growl
  enemyCrit: [
    { freq: 240, dur: 0.5, vol: 0.18, type: 'sawtooth', to: 55 },
    { freq: 120, dur: 0.45, vol: 0.14, type: 'square', to: 42 },
    { freq: 360, at: 0.04, dur: 0.3, vol: 0.07, type: 'sawtooth', to: 90 },
  ],
  // a soft rising hum, once
  charge: [
    { freq: 110, dur: 0.7, vol: 0.1, type: 'sine', to: 330 },
    { freq: 220, at: 0.05, dur: 0.65, vol: 0.05, type: 'triangle', to: 660 },
  ],
  // three quick rising clicks (the third lands on the lock)
  shieldUp: [
    { freq: 880, dur: 0.04, vol: 0.08, type: 'square' },
    { freq: 1100, at: 0.06, dur: 0.04, vol: 0.08, type: 'square' },
    { freq: 1480, at: 0.12, dur: 0.07, vol: 0.1, type: 'square' },
  ],
  // the finishing chord (the slash before it and the silence are in the timeline)
  finish: [
    { freq: 523, dur: 1.0, vol: 0.1, type: 'sine' },
    { freq: 659, dur: 1.0, vol: 0.08, type: 'sine' },
    { freq: 784, dur: 1.0, vol: 0.08, type: 'triangle' },
    { freq: 1047, dur: 1.1, vol: 0.07, type: 'sine' },
  ],
  // intro sting, lands with VS: a low thump, a bright clang and a short rising chord
  introSting: [
    { freq: 130, dur: 0.24, vol: 0.26, type: 'sine', to: 48 },
    { freq: 880, dur: 0.07, vol: 0.09, type: 'square', to: 760 },
    { freq: 1760, at: 0.01, dur: 0.4, vol: 0.06, type: 'sine' },
    { freq: 2430, at: 0.01, dur: 0.22, vol: 0.035, type: 'sine' },
    { freq: 392, at: 0.06, dur: 0.42, vol: 0.07, type: 'triangle' },
    { freq: 523, at: 0.06, dur: 0.42, vol: 0.07, type: 'triangle' },
    { freq: 659, at: 0.06, dur: 0.46, vol: 0.06, type: 'triangle' },
  ],
  // the boss version: deeper, longer, a dissonant brass fall and a big clang
  introStingBoss: [
    { freq: 90, dur: 0.5, vol: 0.32, type: 'sine', to: 34 },
    { freq: 60, at: 0.02, dur: 0.6, vol: 0.18, type: 'sawtooth', to: 30 },
    { freq: 784, dur: 0.1, vol: 0.1, type: 'square', to: 600 },
    { freq: 1175, at: 0.01, dur: 0.8, vol: 0.06, type: 'sine' },
    { freq: 3240, at: 0.01, dur: 0.4, vol: 0.035, type: 'sine' },
    { freq: 196, at: 0.05, dur: 0.75, vol: 0.075, type: 'sawtooth', to: 165 },
    { freq: 233, at: 0.05, dur: 0.75, vol: 0.06, type: 'sawtooth', to: 196 },
    { freq: 311, at: 0.05, dur: 0.75, vol: 0.05, type: 'sawtooth', to: 262 },
  ],
};

/**
 * One battle sound. Respects the sound setting like every other sound. Never throws.
 * The hero's sword: `swing` starts with the swing and is loudest `len` later, on the impact; `cut` is the punch a big blow
 * adds there; `hit` is a whole blow at once, for the places without a swing to follow.
 */
export function battleSfx(name: BattleSound, opts?: BattleSoundOpts): void {
  try {
    if (!useStore.getState().sound) return;
    if (name === 'hurt' || name === 'deflect' || name === 'potion') {
      SOUNDS[name]();
      return;
    }
    const ac = audio();
    if (!ac || !master) return;
    const t = ac.currentTime + 0.005;
    const dir = opts?.dir ?? 'down';
    const weight = opts?.weight ?? 'light';
    if (name === 'swing') scheduleSlash(ac, master, t + (opts?.len ?? 0.13), { dir, weight });
    else if (name === 'cut') schedulePunch(ac, master, t, weight);
    else if (name === 'hit') {
      scheduleSlash(ac, master, t + 0.04, { dir, weight });
      schedulePunch(ac, master, t + 0.04, weight);
    } else if (name === 'swish') scheduleWhoosh(ac, master, t, { dir, len: opts?.len ?? 0.25 });
    else if (BATTLE_NOTES[name]) play(BATTLE_NOTES[name]!);
  } catch {
    /* audio is a nicety; never let it break the app */
  }
}

let lastText = 0;

export function sfx(name: Sfx) {
  try {
    if (name === 'text') {
      const t = performance.now();
      if (t - lastText < 70) return;
      lastText = t;
    }
    SOUNDS[name]();
  } catch {
    /* audio is a nicety; never let it break the app */
  }
}
