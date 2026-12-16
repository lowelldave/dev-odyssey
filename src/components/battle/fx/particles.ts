/**
 * One pooled 2D canvas for sparks, shards, droplets, motes and glyphs.
 *
 * - Created once per battle, over the stage. Coordinates are stage units (the 300x150 viewBox), so effects
 *   line up with the SVG at any stage size.
 * - Device pixel ratio capped at 2. At most 120 live particles (60 on phones). Nothing is allocated per frame.
 * - The frame loop only runs while particles are alive, and pauses while the tab is hidden.
 * - No canvas or no 2D context: every method is a no-op and `available` is false (the CSS/SVG effects still play).
 */
import { VIEW } from './geometry';

export type ParticleKind = 'dot' | 'spark' | 'shard' | 'plus' | 'ring' | 'text';

export interface BurstOpts {
  x: number;
  y: number;
  count: number;
  kind?: ParticleKind;
  /** one colour, or several picked at random */
  color: string | string[];
  /** units per second */
  speed: [number, number];
  /** degrees, 0 = right, -90 = up */
  angle: [number, number];
  /** seconds */
  life: [number, number];
  /** units (radius for dots, length for sparks, side for shards, glyph height for text) */
  size: [number, number];
  /** units per second squared, down is positive */
  gravity?: number;
  /** velocity kept per second, 1 = no drag */
  drag?: number;
  /** degrees per second */
  spin?: [number, number];
  /** ring: growth in units per second */
  grow?: number;
  /** text particles */
  text?: string;
  /** random offset of the spawn point, units */
  jitter?: number;
  /** spawn delay in seconds, spread evenly 0..stagger */
  stagger?: number;
}

interface P {
  alive: boolean;
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  g: number;
  drag: number;
  age: number;
  /** negative = waiting to spawn */
  delay: number;
  life: number;
  size: number;
  rot: number;
  spin: number;
  grow: number;
  color: string;
  text: string;
}

export interface ParticleLayer {
  readonly available: boolean;
  /** live particles, for tests and the overlay */
  readonly live: number;
  readonly capacity: number;
  burst(o: BurstOpts): void;
  /** freeze motion for `ms` of effect time (hit-stop). The picture stays. */
  freeze(ms: number): void;
  /** playback speed multiplier (the preview's 0.5x / 0.25x) */
  setSpeed(s: number): void;
  /** step the simulation by `dt` seconds of effect time and redraw (used by the scrubber and the tests) */
  advance(dt: number): void;
  clear(): void;
  /** re-measure the host after a resize */
  resize(): void;
  destroy(): void;
}

const NOOP: ParticleLayer = {
  available: false,
  live: 0,
  capacity: 0,
  burst() {},
  freeze() {},
  setSpeed() {},
  advance() {},
  clear() {},
  resize() {},
  destroy() {},
};

const rand = (a: number, b: number) => a + Math.random() * (b - a);

export function createParticleLayer(canvas: HTMLCanvasElement | null, host: HTMLElement, opts: { max?: number; dprCap?: number } = {}): ParticleLayer {
  if (!canvas) return NOOP;
  let ctx: CanvasRenderingContext2D | null = null;
  try {
    ctx = canvas.getContext('2d');
  } catch {
    ctx = null;
  }
  if (!ctx) return NOOP;
  const c2d: CanvasRenderingContext2D = ctx;

  const small = typeof matchMedia === 'function' && matchMedia('(max-width: 680px)').matches;
  const capacity = opts.max ?? (small ? 60 : 120);
  const dprCap = opts.dprCap ?? 2;
  const pool: P[] = Array.from({ length: capacity }, () => ({
    alive: false, kind: 'dot', x: 0, y: 0, vx: 0, vy: 0, g: 0, drag: 1, age: 0, delay: 0, life: 1, size: 1, rot: 0, spin: 0, grow: 0, color: '#fff', text: '',
  }));

  let live = 0;
  let raf = 0;
  let last = 0;
  let speed = 1;
  let frozenFor = 0; // seconds of wall time left
  let destroyed = false;
  let w = 0;
  let h = 0;
  let dpr = 1;
  let s = 1;
  let ox = 0;
  let oy = 0;

  function resize() {
    if (destroyed) return;
    dpr = Math.min(dprCap, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
    w = host.clientWidth;
    h = host.clientHeight;
    canvas!.width = Math.max(1, Math.round(w * dpr));
    canvas!.height = Math.max(1, Math.round(h * dpr));
    // same mapping as the SVG: preserveAspectRatio="xMidYMax meet"
    s = Math.min(w / VIEW.w, h / VIEW.h) || 1;
    ox = (w - VIEW.w * s) / 2;
    oy = h - VIEW.h * s;
    if (live > 0) draw();
  }

  function draw() {
    c2d.setTransform(1, 0, 0, 1, 0, 0);
    c2d.clearRect(0, 0, canvas!.width, canvas!.height);
    c2d.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
    for (const p of pool) {
      if (!p.alive || p.delay > 0) continue;
      const t = p.age / p.life;
      // quick fade in, long fade out
      const out = p.kind === 'text' ? (1 - t) * 4.5 : (1 - t) * 2.2; // text holds longer so it stays readable
      const a = Math.max(0, Math.min(1, Math.min(t * 8, out, 1)));
      c2d.globalAlpha = a;
      c2d.fillStyle = p.color;
      c2d.strokeStyle = p.color;
      switch (p.kind) {
        case 'dot':
          c2d.beginPath();
          c2d.arc(p.x, p.y, p.size * (1 - t * 0.4), 0, Math.PI * 2);
          c2d.fill();
          break;
        case 'spark': {
          const sp = Math.hypot(p.vx, p.vy) || 1;
          const len = Math.min(p.size * 3, p.size + sp * 0.03);
          c2d.lineWidth = Math.max(0.6, p.size * 0.35);
          c2d.lineCap = 'round';
          c2d.beginPath();
          c2d.moveTo(p.x, p.y);
          c2d.lineTo(p.x - (p.vx / sp) * len, p.y - (p.vy / sp) * len);
          c2d.stroke();
          break;
        }
        case 'shard':
          c2d.save();
          c2d.translate(p.x, p.y);
          c2d.rotate((p.rot * Math.PI) / 180);
          c2d.beginPath();
          c2d.moveTo(-p.size, 0);
          c2d.lineTo(p.size * 0.6, -p.size * 0.55);
          c2d.lineTo(p.size * 0.9, p.size * 0.5);
          c2d.closePath();
          c2d.fill();
          c2d.restore();
          break;
        case 'plus': {
          const q = p.size;
          c2d.fillRect(p.x - q * 0.3, p.y - q, q * 0.6, q * 2);
          c2d.fillRect(p.x - q, p.y - q * 0.3, q * 2, q * 0.6);
          break;
        }
        case 'ring':
          c2d.lineWidth = Math.max(0.8, 2.2 * (1 - t));
          c2d.beginPath();
          c2d.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          c2d.stroke();
          break;
        case 'text':
          c2d.save();
          c2d.translate(p.x, p.y);
          c2d.rotate((p.rot * Math.PI) / 180);
          c2d.font = `700 ${p.size}px "JetBrains Mono", ui-monospace, monospace`;
          c2d.textAlign = 'center';
          c2d.textBaseline = 'middle';
          c2d.lineWidth = Math.max(1, p.size * 0.18);
          c2d.strokeStyle = '#1a1228';
          c2d.strokeText(p.text, 0, 0);
          c2d.fillText(p.text, 0, 0);
          c2d.restore();
          break;
      }
    }
    c2d.globalAlpha = 1;
  }

  function simulate(dt: number) {
    if (dt > 0) {
      for (const p of pool) {
        if (!p.alive) continue;
        if (p.delay > 0) {
          p.delay -= dt;
          continue;
        }
        p.age += dt;
        if (p.age >= p.life) {
          p.alive = false;
          live--;
          continue;
        }
        p.vy += p.g * dt;
        if (p.drag !== 1) {
          const k = Math.pow(p.drag, dt);
          p.vx *= k;
          p.vy *= k;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.spin * dt;
        if (p.kind === 'ring') p.size += p.grow * dt;
      }
    }
    draw();
  }

  function step(now: number) {
    raf = 0;
    if (destroyed) return;
    const wall = Math.min(0.05, (now - last) / 1000);
    last = now;
    let dt = wall * speed;
    if (frozenFor > 0) {
      frozenFor -= wall;
      dt = 0;
    }
    simulate(dt);
    if (live > 0) schedule();
    else c2d.clearRect(0, 0, canvas!.width, canvas!.height);
  }

  function schedule() {
    if (raf || destroyed || (typeof document !== 'undefined' && document.hidden)) return;
    last = performance.now();
    raf = requestAnimationFrame(step);
  }

  function onVisibility() {
    if (document.hidden) {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    } else if (live > 0) schedule();
  }
  document.addEventListener('visibilitychange', onVisibility);
  resize();

  return {
    available: true,
    get live() {
      return live;
    },
    capacity,
    burst(o) {
      if (destroyed) return;
      const kind = o.kind ?? 'dot';
      const colors = Array.isArray(o.color) ? o.color : [o.color];
      for (let i = 0; i < o.count; i++) {
        const p = pool.find((q) => !q.alive);
        if (!p) return; // pool full: drop the extras, never allocate
        const ang = (rand(o.angle[0], o.angle[1]) * Math.PI) / 180;
        const sp = rand(o.speed[0], o.speed[1]);
        p.alive = true;
        p.kind = kind;
        p.x = o.x + (o.jitter ? rand(-o.jitter, o.jitter) : 0);
        p.y = o.y + (o.jitter ? rand(-o.jitter, o.jitter) : 0);
        p.vx = Math.cos(ang) * sp;
        p.vy = Math.sin(ang) * sp;
        p.g = o.gravity ?? 0;
        p.drag = o.drag ?? 1;
        p.age = 0;
        p.delay = o.stagger ? (i / Math.max(1, o.count)) * o.stagger : 0;
        p.life = rand(o.life[0], o.life[1]);
        p.size = rand(o.size[0], o.size[1]);
        p.rot = o.kind === 'text' ? 0 : rand(0, 360);
        p.spin = o.spin ? rand(o.spin[0], o.spin[1]) : 0;
        p.grow = o.grow ?? 0;
        p.color = colors[(Math.random() * colors.length) | 0];
        p.text = o.text ?? '';
        live++;
      }
      schedule();
    },
    advance(dt) {
      if (destroyed) return;
      if (frozenFor > 0) {
        frozenFor -= dt / (speed || 1);
        simulate(0);
      } else simulate(dt);
    },
    freeze(ms) {
      frozenFor = Math.max(frozenFor, ms / 1000 / (speed || 1));
    },
    setSpeed(v) {
      speed = v;
    },
    clear() {
      for (const p of pool) p.alive = false;
      live = 0;
      frozenFor = 0;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      if (!destroyed) c2d.clearRect(0, 0, canvas!.width, canvas!.height);
    },
    resize,
    destroy() {
      destroyed = true;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      document.removeEventListener('visibilitychange', onVisibility);
      live = 0;
    },
  };
}
