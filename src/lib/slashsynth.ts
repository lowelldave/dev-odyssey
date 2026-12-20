import { SLASH_LEVELS } from './slashLevels';

/**
 * Sounds for the hero's sword, synthesised with Web Audio (no audio files).
 *
 *  - slash: one of three sharp, steely swings, loudest on the impact. Each is built once from a table of levels
 *    (slashLevels.ts): random-phase noise shaped by the table, plus steel notes that outlast the air.
 *  - punch: the weight of a critical or a finishing blow, a short falling thump on the impact. A normal hit has none.
 *  - whoosh: plain moving air, for the battle intro and the cut-in.
 *
 * All take any BaseAudioContext, so the same code runs live and offline (OfflineAudioContext), which is how the levels
 * are checked.
 */

/** light: a normal hit. heavy: the critical. huge: the finishing blow's first two cuts. final: its last one. */
export type SlashWeight = 'light' | 'heavy' | 'huge' | 'final';
export type SlashDir = 'up' | 'down';

/* ------------------------------------------------------------------ */
/* The slash                                                            */
/* ------------------------------------------------------------------ */

const RATE = 48000;
const EDGES = [60, 120, 200, 300, 420, 560, 750, 1000, 1300, 1700, 2200, 2800, 3500, 4400, 5500, 7000, 9000, 11500, 16000];
const BANDS = EDGES.length - 1;
/** the steel of each swing: [Hz, dB] */
const STEEL: [number, number][][] = [
  [[3305, 0], [1620, -11], [1667, -13], [2651, -14], [2704, -14], [3706, -18], [3800, -18], [5021, -14], [5317, -9], [6012, -8], [6920, -19], [8153, -8], [8616, -13], [11845, -13]],
  [[3302, 0], [3929, -4], [3120, -6], [3229, -7], [5024, -1], [4342, -9], [4485, -9], [1983, -14], [1749, -15], [2684, -13], [6117, -6], [6328, -8], [6920, -13], [8338, -8], [9360, -6], [12363, -14]],
  [[3226, 0], [3932, -3], [3803, -6], [4342, -5], [5021, -6], [5326, -6], [3117, -12], [3706, -12], [2604, -9], [2194, -15], [1749, -16], [6152, -5], [6923, -8], [9524, -13], [10020, -9], [11426, -12]],
];
/** seconds between the rows of a table, and the silence before the first one */
const ROW = 0.02;
const LEAD = 0.04;
/** where in the sound a swing is loudest, seconds: this lands on the impact */
const PEAK = LEAD + 0.11;

const lin = (db: number) => 10 ** (db / 20);

/** in-place FFT; the length is a power of two */
function fft(re: Float64Array, im: Float64Array) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1;
    for (; j & b; b >>= 1) j ^= b;
    j ^= b;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let size = 2; size <= n; size <<= 1) {
    for (let k = 0; k < size / 2; k++) {
      const a = (-2 * Math.PI * k) / size;
      const c = Math.cos(a);
      const s = Math.sin(a);
      for (let i = k; i < n; i += size) {
        const q = i + size / 2;
        const x = re[q] * c - im[q] * s;
        const y = re[q] * s + im[q] * c;
        re[q] = re[i] - x;
        im[q] = im[i] - y;
        re[i] += x;
        im[i] += y;
      }
    }
  }
}

/** one swing as samples, its loudest point at 1 */
function renderSlash(index: number): Float32Array {
  const rows = SLASH_LEVELS[index];
  const last = rows.length - 1;
  const len = Math.ceil((LEAD + rows.length * ROW + 0.08) * RATE);
  const out = new Float32Array(len);
  /** level of band `b` at `t` seconds: between the rows, and falling away fast outside the table */
  const level = (t: number, b: number) => {
    const x = (t - LEAD) / ROW;
    if (x < 0) return rows[0][b] + x * 14;
    const r = Math.min(last, x);
    const k = Math.floor(r);
    const f = r - k;
    return rows[k][b] * (1 - f) + rows[Math.min(k + 1, last)][b] * f - Math.max(0, x - r) * 14;
  };
  /** how much of a band is steel instead of air: more as the air dies */
  const share = (t: number) => 0.4 + 0.52 * Math.min(1, Math.max(0, (t - LEAD - 0.1) / 0.12));
  const steel = Array.from({ length: BANDS }, (_, b) => STEEL[index].filter(([f]) => f >= EDGES[b] && f < EDGES[b + 1]));

  // the air: overlapping frames of noise with the table's spectrum
  const n = 1024;
  const win = Float64Array.from({ length: n }, (_, k) => Math.sin((Math.PI * (k + 0.5)) / n));
  for (let p = 0; p + n < len; p += n / 4) {
    const re = new Float64Array(n);
    const im = new Float64Array(n);
    const t = (p + n / 2) / RATE;
    for (let b = 0; b < BANDS; b++) {
      const k0 = Math.ceil((EDGES[b] * n) / RATE);
      const k1 = Math.max(k0 + 1, Math.ceil((EDGES[b + 1] * n) / RATE));
      const a = lin(level(t, b)) * Math.sqrt((1 - (steel[b].length ? share(t) : 0)) / (k1 - k0));
      for (let k = k0; k < k1; k++) {
        const ph = Math.random() * 2 * Math.PI;
        re[k] = re[n - k] = a * Math.cos(ph);
        im[k] = a * Math.sin(ph);
        im[n - k] = -im[k];
      }
    }
    fft(re, im);
    for (let k = 0; k < n; k++) out[p + k] += re[k] * win[k] * 0.5;
  }
  // the steel: steady notes that follow the level of their band
  steel.forEach((notes, b) => {
    const sum = notes.reduce((a, [, db]) => a + 10 ** (db / 10), 0);
    for (const [f, db] of notes) {
      let ph = Math.random() * 2 * Math.PI;
      const w = 2 * Math.sqrt(10 ** (db / 10) / sum);
      let g = 0;
      for (let k = 0; k < len; k++) {
        if (k % 64 === 0) g = w * lin(level(k / RATE, b)) * Math.sqrt(share(k / RATE));
        ph += (2 * Math.PI * f) / RATE;
        out[k] += g * Math.sin(ph);
      }
    }
  });
  let peak = 0;
  for (const x of out) peak = Math.max(peak, Math.abs(x));
  for (let k = 0; k < len; k++) out[k] /= peak;
  return out;
}

const rendered: Float32Array[] = [];
const slashSamples = (i: number) => (rendered[i] ??= renderSlash(i));

/** Build the swings ahead of the first blow, one per task (each takes 10-20 ms). Safe to call many times. */
export function prepareSlashes(): void {
  const next = () => {
    const i = SLASH_LEVELS.findIndex((_, k) => !rendered[k]);
    if (i < 0) return;
    slashSamples(i);
    setTimeout(next, 30);
  };
  setTimeout(next, 30);
}

const buffers = new WeakMap<BaseAudioContext, AudioBuffer[]>();
function slashBuffer(ac: BaseAudioContext, i: number): AudioBuffer {
  let list = buffers.get(ac);
  if (!list) buffers.set(ac, (list = []));
  if (!list[i]) {
    const d = slashSamples(i);
    list[i] = ac.createBuffer(1, d.length, RATE);
    list[i].copyToChannel(d, 0);
  }
  return list[i];
}

/** level and speed (a slower one is lower and longer) */
const SLASH: Record<SlashWeight, { vol: number; rate: number }> = {
  light: { vol: 0.7, rate: 1 },
  heavy: { vol: 1, rate: 0.95 },
  huge: { vol: 0.95, rate: 1 },
  final: { vol: 1.18, rate: 0.82 },
};

let turn = 0;

/** one swing, loudest at `hit`. Normal hits take the three swings in turn, so a run of them doesn't repeat. */
export function scheduleSlash(ac: BaseAudioContext, dest: AudioNode, hit: number, o: { dir: SlashDir; weight: SlashWeight }): void {
  const w = SLASH[o.weight];
  const i = o.weight === 'light' ? turn++ % SLASH_LEVELS.length : o.weight === 'huge' ? (o.dir === 'up' ? 2 : 0) : 1;
  const rate = o.weight === 'light' ? 1 + (Math.random() - 0.5) * 0.06 : w.rate;
  const src = ac.createBufferSource();
  src.buffer = slashBuffer(ac, i);
  src.playbackRate.value = rate;
  const start = hit - PEAK / rate;
  const at = Math.max(ac.currentTime, start);
  const g = ac.createGain();
  // when the impact is too close for the whole swing, it comes in part way: a short fade keeps that from clicking
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(w.vol, at + 0.006);
  src.connect(g).connect(dest);
  src.start(at, (at - start) * rate);
}

/* ------------------------------------------------------------------ */
/* The punch                                                            */
/* ------------------------------------------------------------------ */

function drop(ac: BaseAudioContext, dest: AudioNode, t: number, f0: number, f1: number, vol: number, dur: number) {
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(f0, t);
  osc.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.75);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(dest);
  osc.start(t);
  osc.stop(t + dur + 0.06);
}

/** the deep thump, its length, and the knock above it that small speakers can still play */
const PUNCH: Partial<Record<SlashWeight, { thump: number; dur: number; knock: number }>> = {
  heavy: { thump: 0.6, dur: 0.24, knock: 0.3 },
  huge: { thump: 0.5, dur: 0.18, knock: 0.25 },
  final: { thump: 0.7, dur: 0.5, knock: 0.35 },
};

/** the weight of a big blow, on the impact; nothing for a normal hit */
export function schedulePunch(ac: BaseAudioContext, dest: AudioNode, t: number, weight: SlashWeight): void {
  const p = PUNCH[weight];
  if (!p) return;
  drop(ac, dest, t, 150, 46, p.thump, p.dur);
  drop(ac, dest, t, 340, 95, p.knock, 0.07);
}

/* ------------------------------------------------------------------ */
/* The whoosh                                                           */
/* ------------------------------------------------------------------ */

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

/** moving air without a blade: band-passed noise sweeping for `len` seconds, loudest at its end */
export function scheduleWhoosh(ac: BaseAudioContext, dest: AudioNode, t: number, o: { dir: SlashDir; len: number }): void {
  const jit = (spread: number) => 1 + (Math.random() * 2 - 1) * spread;
  const len = Math.max(0.04, o.len);
  const [f0, f1] = o.dir === 'down' ? [5200, 1500] : [1850, 5240];
  const src = ac.createBufferSource();
  src.buffer = noise(ac);
  src.loop = true;
  const bp = ac.createBiquadFilter();
  bp.type = 'bandpass';
  bp.Q.value = 0.88;
  bp.frequency.setValueAtTime(f0 * jit(0.05), t);
  bp.frequency.exponentialRampToValueAtTime(f1 * jit(0.05), t + len);
  const hp = ac.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 600;
  const g = ac.createGain();
  const peak = 0.775 * jit(0.12);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak * 0.3, t + len * 0.45);
  g.gain.exponentialRampToValueAtTime(peak, t + len * 0.92);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.03);
  src.connect(bp).connect(hp).connect(g).connect(dest);
  src.start(t, Math.random() * 0.3);
  src.stop(t + len + 0.05);
}
