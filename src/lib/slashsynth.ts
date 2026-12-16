/**
 * Slash sounds for the hero's sword, synthesised with Web Audio (no audio files).
 *
 * Two layers, scheduled separately so each lands where the animation needs it:
 *  - swing: a fast airy whoosh, filtered noise with a sweeping band-pass. Starts with the swing and ends on the impact.
 *  - cut: a crisp noise tick, a short body knock and a bright metallic ring from inharmonic partials.
 *    Heavier weights add a low thump and a longer ring.
 *
 * Both take any BaseAudioContext, so the same code runs live (AudioContext) and offline (OfflineAudioContext),
 * which is how the levels and the brightness over time were checked.
 */

export type SlashVariant = 'A' | 'B' | 'C';
export type SlashWeight = 'light' | 'heavy' | 'huge';
export type SlashDir = 'up' | 'down';

export interface SwingOpts {
  variant: SlashVariant;
  dir: SlashDir;
  weight: SlashWeight;
  /** seconds the swing lasts: the whoosh peaks at the end of it, which is the impact */
  len: number;
  rnd?: () => number;
}
export interface CutOpts {
  variant: SlashVariant;
  dir: SlashDir;
  weight: SlashWeight;
  rnd?: () => number;
}

interface Voice {
  /** whoosh band-pass sweep, Hz, for a down cut (an up cut sweeps the other way) */
  sweep: [number, number];
  q: number;
  /** high-pass under the whoosh */
  hp: number;
  /** whoosh peak level before weight */
  air: number;
  /** ring: base Hz and the partial ratios (inharmonic, like a struck bar) */
  ring: number;
  ratios: number[];
  /** ring level of the first partial before weight, and its length in seconds for a light cut */
  ringVol: number;
  ringLen: number;
  /** noise tick: high-pass Hz and level */
  tickHp: number;
  tick: number;
  /** body knock level */
  body: number;
}

const VOICES: Record<SlashVariant, Voice> = {
  // A: Blade. Balanced: clear whoosh, a bright ring that rings out.
  A: { sweep: [3200, 1100], q: 1.6, hp: 500, air: 0.48, ring: 2100, ratios: [1, 2.76, 5.4, 8.93], ringVol: 0.075, ringLen: 0.26, tickHp: 3500, tick: 0.17, body: 0.1 },
  // B: Airy. A longer breath of air, a softer high ring that goes quickly.
  B: { sweep: [4600, 1700], q: 0.9, hp: 700, air: 0.34, ring: 2700, ratios: [1, 3.1, 5.9, 9.4], ringVol: 0.05, ringLen: 0.18, tickHp: 4500, tick: 0.14, body: 0.07 },
  // C: Steel. A short sharp whoosh and a heavier, longer clang that sits lower.
  C: { sweep: [2500, 900], q: 1.9, hp: 400, air: 0.62, ring: 1650, ratios: [1, 2.32, 4.25, 6.63, 9.38], ringVol: 0.09, ringLen: 0.36, tickHp: 2800, tick: 0.18, body: 0.14 },
};

const WEIGHT = {
  light: { air: 1, ring: 1, len: 1, thump: 0, tick: 1 },
  heavy: { air: 1.3, ring: 1.3, len: 1.7, thump: 0.28, tick: 1.25 },
  huge: { air: 1.6, ring: 1.55, len: 2.6, thump: 0.38, tick: 1.4 },
} as const;

const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>();
function noise(ac: BaseAudioContext): AudioBuffer {
  let b = noiseCache.get(ac);
  if (!b) {
    b = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.6), ac.sampleRate);
    const d = b.getChannelData(0);
    // a fixed seed keeps renders repeatable; the variation between hits comes from the filters and the levels
    let s = 1234567;
    for (let i = 0; i < d.length; i++) {
      s = (s * 1664525 + 1013904223) >>> 0;
      d[i] = (s / 0xffffffff) * 2 - 1;
    }
    noiseCache.set(ac, b);
  }
  return b;
}

/** +-spread around 1 */
const jit = (rnd: () => number, spread: number) => 1 + (rnd() * 2 - 1) * spread;

/** the whoosh: filtered noise, band-pass sweeping through the swing, loudest at its end */
export function scheduleSwing(ac: BaseAudioContext, dest: AudioNode, t: number, o: SwingOpts): void {
  const rnd = o.rnd ?? Math.random;
  const v = VOICES[o.variant];
  const w = WEIGHT[o.weight];
  const len = Math.max(0.04, o.len);
  const dirK = o.dir === 'down' ? 1 : 1.12; // up cuts sit a little higher
  const f0 = (o.dir === 'down' ? v.sweep[0] : v.sweep[1] * 1.1) * dirK * jit(rnd, 0.05);
  const f1 = (o.dir === 'down' ? v.sweep[1] : v.sweep[0] * 0.9) * dirK * jit(rnd, 0.05);
  const src = ac.createBufferSource();
  src.buffer = noise(ac);
  src.loop = true;
  const bp = ac.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = v.q * (o.weight === 'light' ? 1 : 0.8);
  bp.frequency.setValueAtTime(f0, t);
  bp.frequency.exponentialRampToValueAtTime(f1, t + len);
  const hp = ac.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = v.hp;
  const g = ac.createGain();
  const peak = v.air * w.air * jit(rnd, 0.12);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak * 0.3, t + len * 0.45);
  g.gain.exponentialRampToValueAtTime(peak, t + len * 0.92);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.03);
  src.connect(bp).connect(hp).connect(g).connect(dest);
  src.start(t, rnd() * 0.3);
  src.stop(t + len + 0.05);
}

/** the cut: tick, body knock, metallic ring, and a low thump for the heavy weights */
export function scheduleCut(ac: BaseAudioContext, dest: AudioNode, t: number, o: CutOpts): void {
  const rnd = o.rnd ?? Math.random;
  const v = VOICES[o.variant];
  const w = WEIGHT[o.weight];
  const lvl = jit(rnd, 0.1);

  // 1. the tick: a few milliseconds of bright noise
  {
    const src = ac.createBufferSource();
    src.buffer = noise(ac);
    const hp = ac.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = v.tickHp * jit(rnd, 0.08);
    const g = ac.createGain();
    g.gain.setValueAtTime(v.tick * w.tick * lvl, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03 * Math.min(1.6, w.len));
    src.connect(hp).connect(g).connect(dest);
    src.start(t, rnd() * 0.3);
    src.stop(t + 0.07);
  }
  // 2. the body knock: a short falling sine so the cut has some weight
  {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(300 * jit(rnd, 0.06), t);
    osc.frequency.exponentialRampToValueAtTime(90, t + 0.05);
    g.gain.setValueAtTime(v.body * lvl, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    osc.connect(g).connect(dest);
    osc.start(t);
    osc.stop(t + 0.08);
  }
  // 3. the ring: inharmonic partials, higher ones dying faster
  {
    const base = v.ring * (o.dir === 'down' ? 1 : 1.06) * jit(rnd, 0.04);
    const len = v.ringLen * w.len;
    v.ratios.forEach((r, i) => {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.value = base * r;
      const vol = v.ringVol * w.ring * lvl * Math.pow(0.62, i);
      const dur = len * Math.pow(0.62, i * 0.8);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.004 + dur);
      osc.connect(g).connect(dest);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    });
  }
  // 4. the thump
  if (w.thump > 0) {
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(95, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.2);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(w.thump, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (o.weight === 'huge' ? 0.3 : 0.22));
    osc.connect(g).connect(dest);
    osc.start(t);
    osc.stop(t + 0.35);
  }
}
