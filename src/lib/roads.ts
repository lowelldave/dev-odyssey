/**
 * The map's road network. Every prerequisite link is routed over one shared grid, where following an existing road is cheap
 * and running close beside one is dear, so links that go the same way share a trunk road and split at real junctions.
 *
 * Works in GROUND units: x = screen x, y = 2 * screen y. The map is a 2:1 isometric view, so distances are true in every
 * direction here, and drawing the result inside scale(1, 0.5) squashes widths and bends the way the ground plane does.
 */
export interface GroundPt {
  x: number;
  y: number;
}
export interface RoadLink {
  from: string;
  to: string;
}
/** One stretch of road between two places (areas or junctions), used by one or more links. */
export interface RoadSegment {
  pts: GroundPt[];
  links: RoadLink[];
  /** what it joins: an area id, or a junction's own key */
  ends: [string, string];
}
export interface RoadNetwork {
  segments: RoadSegment[];
  /** places where three or more stretches meet outside an area, with the links that pass */
  junctions: (GroundPt & { links: RoadLink[] })[];
}
export interface RoadInput {
  /** ground position of each area */
  places: Record<string, GroundPt>;
  links: RoadLink[];
  width: number;
  height: number;
  onLand: (p: GroundPt) => boolean;
  /** other things on the ground to keep clear of */
  blocks: (GroundPt & { r: number })[];
}

const CELL = 48;
/** an area's tile: only its own roads may go here */
const TILE_R = 130;
/** the tile plus a verge, which other roads enter only to squeeze between two close areas */
const PLOT_R = 170;
const SQUEEZE = 6;
const SHARED = 0.32;
const BESIDE = 2.6;
const DIRS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
  [1, 1],
  [-1, 1],
  [-1, -1],
  [1, -1],
] as const;

export function buildRoads({ places, links, width, height, onLand, blocks }: RoadInput): RoadNetwork {
  const cols = Math.ceil(width / CELL) + 1;
  const rows = Math.ceil(height / CELL) + 1;
  const n = cols * rows;
  const ids = Object.keys(places);
  const at = (c: number): GroundPt => ({ x: (c % cols) * CELL, y: Math.floor(c / cols) * CELL });
  const cellOf = (p: GroundPt) => Math.round(p.y / CELL) * cols + Math.round(p.x / CELL);

  /* ---- what the ground costs to cross ---- */
  const base = new Float32Array(n);
  /** index + 1 of the area whose tile covers the cell */
  const owner = new Int16Array(n);
  for (let c = 0; c < n; c++) {
    const p = at(c);
    const sea = !onLand(p) || blocks.some((b) => Math.hypot(b.x - p.x, b.y - p.y) < b.r);
    // slow swells in the ground make long roads wander a little
    let cost = 1 + 0.22 * Math.sin(p.x / 170 + Math.sin(p.y / 310) * 2) * Math.sin(p.y / 230 + 1.3);
    ids.forEach((id, i) => {
      const dx = p.x - places[id].x;
      const dy = p.y - places[id].y;
      const d = Math.hypot(dx, dy);
      if (d < TILE_R) owner[c] = i + 1;
      else if (d < PLOT_R) cost += SQUEEZE;
      // the name plate hangs below the plot, the landmark stands above it
      else if (Math.abs(dx) < 165 && dy > 0 && dy < 330) cost += 8;
      else if (Math.abs(dx) < 100 && dy < 0 && dy > -300) cost += 1.5;
    });
    // ground under a tile is always land, even for an area right on the coast
    base[c] = owner[c] ? 1 : sea ? Infinity : cost;
  }

  /* ---- routes ---- */
  const edgeKey = (a: number, b: number) => (a < b ? a * n + b : b * n + a);
  /** links using each grid edge */
  const used = new Map<number, Set<number>>();
  /** how many route edges touch a cell */
  const touch = new Uint16Array(n);
  const routes: number[][] = links.map(() => []);
  const g = new Float32Array(n);
  const prev = new Int32Array(n);

  const add = (route: number[], li: number) => {
    for (let i = 1; i < route.length; i++) {
      const k = edgeKey(route[i - 1], route[i]);
      let s = used.get(k);
      if (!s) {
        used.set(k, (s = new Set()));
        touch[route[i - 1]]++;
        touch[route[i]]++;
      }
      s.add(li);
    }
  };
  const remove = (route: number[], li: number) => {
    for (let i = 1; i < route.length; i++) {
      const k = edgeKey(route[i - 1], route[i]);
      const s = used.get(k);
      if (!s) continue;
      s.delete(li);
      if (!s.size) {
        used.delete(k);
        touch[route[i - 1]]--;
        touch[route[i]]--;
      }
    }
  };

  const route = (li: number): number[] => {
    const from = ids.indexOf(links[li].from) + 1;
    const to = ids.indexOf(links[li].to) + 1;
    const start = cellOf(places[links[li].from]);
    const goal = cellOf(places[links[li].to]);
    const end = at(goal);
    const guess = (c: number) => Math.hypot((c % cols) * CELL - end.x, Math.floor(c / cols) * CELL - end.y) * SHARED * 0.78;
    g.fill(Infinity);
    prev.fill(-1);
    g[start] = 0;
    // binary heap of [priority, cell]
    const heap: [number, number][] = [[guess(start), start]];
    const pop = () => {
      const top = heap[0];
      const last = heap.pop()!;
      if (heap.length) {
        let i = 0;
        for (;;) {
          let m = 2 * i + 1;
          if (m >= heap.length) break;
          if (m + 1 < heap.length && heap[m + 1][0] < heap[m][0]) m++;
          if (heap[m][0] >= last[0]) break;
          heap[i] = heap[m];
          i = m;
        }
        heap[i] = last;
      }
      return top;
    };
    const push = (e: [number, number]) => {
      let i = heap.length;
      heap.push(e);
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (heap[p][0] <= e[0]) break;
        heap[i] = heap[p];
        i = p;
      }
      heap[i] = e;
    };
    while (heap.length) {
      const [pri, c] = pop();
      if (c === goal) break;
      if (pri > g[c] + guess(c) + 0.01) continue;
      const cx = c % cols;
      const cy = Math.floor(c / cols);
      for (const [dx, dy] of DIRS) {
        const x = cx + dx;
        const y = cy + dy;
        if (x < 0 || y < 0 || x >= cols || y >= rows) continue;
        const t = y * cols + x;
        const own = owner[t];
        if (base[t] === Infinity || (own && own !== from && own !== to)) continue;
        const shared = used.has(edgeKey(c, t));
        // two diagonals may not cross between cells: roads only ever meet at a cell, which becomes a junction
        if (dx && dy && !shared && used.has(edgeKey(cy * cols + x, y * cols + cx))) continue;
        let k = own ? 1 : base[t];
        if (shared) k *= SHARED;
        else if (!own && !touch[t]) {
          for (const [ax, ay] of DIRS) if (touch[t + ay * cols + ax]) k = Math.max(k, base[t] * BESIDE);
        }
        const cost = g[c] + k * (dx && dy ? Math.SQRT2 : 1) * CELL;
        if (cost < g[t]) {
          g[t] = cost;
          prev[t] = c;
          push([cost + guess(t), t]);
        }
      }
    }
    const out: number[] = [];
    if (prev[goal] < 0) return out;
    for (let c = goal; c >= 0; c = prev[c]) out.push(c);
    return out.reverse();
  };

  // short links first: they make the local roads that longer links then follow. Later passes re-route each link
  // with every other road in place, which pulls near-parallel stretches together.
  const len = (l: RoadLink) => Math.hypot(places[l.from].x - places[l.to].x, places[l.from].y - places[l.to].y);
  const order = links.map((_, i) => i).sort((a, b) => len(links[a]) - len(links[b]));
  for (let pass = 0; pass < 3; pass++)
    for (const li of order) {
      remove(routes[li], li);
      routes[li] = route(li);
      add(routes[li], li);
    }

  /* ---- the grid edges as a graph ---- */
  type Node = { p: GroundPt; home: GroundPt; fixed: boolean; next: Map<number, Set<number>> };
  const nodes = new Map<number, Node>();
  const node = (c: number) => {
    let v = nodes.get(c);
    if (!v) nodes.set(c, (v = { p: at(c), home: at(c), fixed: false, next: new Map() }));
    return v;
  };
  for (const [k, s] of used) {
    const a = Math.floor(k / n);
    const b = k % n;
    node(a).next.set(b, new Set(s));
    node(b).next.set(a, new Set(s));
  }
  for (const id of ids) {
    const v = nodes.get(cellOf(places[id]));
    if (v) Object.assign(v, { fixed: true, p: { ...places[id] }, home: { ...places[id] } });
  }
  /** folds node b into its neighbour a, which takes over b's roads */
  const fold = (a: number, b: number) => {
    const va = nodes.get(a)!;
    for (const [c, s] of nodes.get(b)!.next) {
      const vc = nodes.get(c)!;
      vc.next.delete(b);
      if (c === a) continue;
      const both = new Set([...(va.next.get(c) ?? []), ...s]);
      va.next.set(c, both);
      vc.next.set(a, both);
    }
    nodes.delete(b);
  };
  // a road that reaches an area's tile has arrived: whatever happens under the tile becomes the area itself
  ids.forEach((id, i) => {
    const a = cellOf(places[id]);
    for (let b: number | undefined = a; b !== undefined; ) {
      b = [...(nodes.get(a)?.next.keys() ?? [])].find((c) => owner[c] === i + 1);
      if (b !== undefined) fold(a, b);
    }
  });
  // junctions on neighbouring cells, or with a single cell between them, become one junction
  const joins = (v: Node) => !v.fixed && v.next.size > 2;
  for (let again = true; again; ) {
    again = false;
    for (const [a, va] of nodes) {
      if (!joins(va)) continue;
      for (const b of va.next.keys()) {
        const vb = nodes.get(b)!;
        const between = !vb.fixed && vb.next.size === 2 && [...vb.next.keys()].some((c) => c !== a && joins(nodes.get(c)!));
        if (!joins(vb) && !between) continue;
        if (joins(vb)) va.p = va.home = { x: (va.p.x + vb.p.x) / 2, y: (va.p.y + vb.p.y) / 2 };
        fold(a, b);
        again = true;
        break;
      }
      if (again) break;
    }
  }

  // relax the grid's staircases into curves, junctions included, without drifting far or onto another plot
  for (let it = 0; it < 24; it++) {
    const moved: [Node, GroundPt][] = [];
    for (const v of nodes.values()) {
      if (v.fixed) continue;
      let x = 0;
      let y = 0;
      for (const b of v.next.keys()) {
        x += nodes.get(b)!.p.x;
        y += nodes.get(b)!.p.y;
      }
      const k = v.next.size;
      const q = { x: (v.p.x + x / k) / 2, y: (v.p.y + y / k) / 2 };
      const d = Math.hypot(q.x - v.home.x, q.y - v.home.y);
      const max = CELL * 1.3;
      if (d > max) {
        q.x = v.home.x + ((q.x - v.home.x) * max) / d;
        q.y = v.home.y + ((q.y - v.home.y) * max) / d;
      }
      for (const id of ids) {
        const o = places[id];
        const near = Math.hypot(q.x - o.x, q.y - o.y);
        const keep = Math.min(PLOT_R, Math.hypot(v.home.x - o.x, v.home.y - o.y));
        if (keep >= TILE_R && near < keep && near > 0) {
          q.x = o.x + ((q.x - o.x) * keep) / near;
          q.y = o.y + ((q.y - o.y) * keep) / near;
        }
      }
      moved.push([v, q]);
    }
    for (const [v, q] of moved) v.p = q;
  }

  /* ---- stretches between areas and junctions ---- */
  const isEnd = (v: Node) => v.fixed || v.next.size !== 2;
  const segments: RoadSegment[] = [];
  const areaAt = new Map(ids.map((id) => [cellOf(places[id]), id]));
  const nameOf = (c: number) => areaAt.get(c) ?? `junction-${c}`;
  const done = new Set<string>();
  for (const [a, va] of nodes) {
    if (!isEnd(va)) continue;
    for (const [first, s] of va.next) {
      if (done.has(`${a}>${first}`)) continue;
      const pts = [va.p];
      // merging junctions can leave neighbouring edges with different links: the stretch carries them all
      const on = new Set(s);
      let back = a;
      let c = first;
      while (!isEnd(nodes.get(c)!)) {
        pts.push(nodes.get(c)!.p);
        const [ahead, more] = [...nodes.get(c)!.next].find(([x]) => x !== back)!;
        for (const li of more) on.add(li);
        back = c;
        c = ahead;
      }
      pts.push(nodes.get(c)!.p);
      done.add(`${c}>${back}`);
      segments.push({ pts, links: [...on].map((i) => links[i]), ends: [nameOf(a), nameOf(c)] });
    }
  }
  const junctions = [...nodes.values()]
    .filter((v) => !v.fixed && v.next.size > 2)
    .map((v) => ({ ...v.p, links: [...new Set([...v.next.values()].flatMap((s) => [...s]))].map((i) => links[i]) }));
  return { segments, junctions };
}

/** The shortest way along the roads between two areas, as indexes into `segments` (empty when they are the same or not joined). */
export function findRoute({ segments }: RoadNetwork, from: string, to: string): number[] {
  const length = (s: RoadSegment) => s.pts.reduce((sum, p, i) => (i ? sum + Math.hypot(p.x - s.pts[i - 1].x, p.y - s.pts[i - 1].y) : 0), 0);
  const best = new Map<string, { d: number; via: number; back: string }>([[from, { d: 0, via: -1, back: '' }]]);
  const open = new Set([from]);
  while (open.size) {
    const at = [...open].reduce((a, b) => (best.get(b)!.d < best.get(a)!.d ? b : a));
    if (at === to) break;
    open.delete(at);
    segments.forEach((s, i) => {
      const side = s.ends.indexOf(at);
      if (side < 0) return;
      const next = s.ends[1 - side];
      const d = best.get(at)!.d + length(s);
      if (d < (best.get(next)?.d ?? Infinity)) {
        best.set(next, { d, via: i, back: at });
        open.add(next);
      }
    });
  }
  const route: number[] = [];
  for (let b = best.get(to); b && b.via >= 0; b = best.get(b.back)) route.push(b.via);
  return route.reverse();
}

/** Points every few units along a smooth curve through a stretch's points (Catmull-Rom). */
export function sampleRoad(pts: GroundPt[], step = 14): GroundPt[] {
  const out: GroundPt[] = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const k = Math.max(1, Math.round(Math.hypot(p2.x - p1.x, p2.y - p1.y) / step));
    for (let j = 1; j <= k; j++) {
      const t = j / k;
      const f = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
      out.push({ x: f(p0.x, p1.x, p2.x, p3.x), y: f(p0.y, p1.y, p2.y, p3.y) });
    }
  }
  return out;
}
