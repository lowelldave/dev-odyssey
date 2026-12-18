import { memo } from 'react';
import { type GroundPt, type RoadNetwork, sampleRoad } from '../lib/roads';
import { rng } from './Overworld';

/** Everything a stretch of trail is drawn from, built once. Coordinates are ground units (see lib/roads.ts). */
interface Trail {
  key: string;
  links: { from: string; to: string }[];
  line: string;
  /** ragged verge and dirt: small blobs along both sides */
  verge: string;
  dirt: string;
  ruts: string;
  pebbles: string;
  tufts: string;
}

const n1 = (v: number) => v.toFixed(1);
const poly = (pts: GroundPt[]) => pts.map((p, i) => `${i ? 'L' : 'M'}${n1(p.x)},${n1(p.y)}`).join('');
const blob = (x: number, y: number, r: number) => `M${n1(x - r)},${n1(y)}a${n1(r)},${n1(r)} 0 1 0 ${n1(2 * r)},0a${n1(r)},${n1(r)} 0 1 0 ${n1(-2 * r)},0`;

export function buildTrails(net: RoadNetwork): Trail[] {
  return net.segments.map((s, i) => {
    const r = rng(`trail-${i}`);
    const pts = sampleRoad(s.pts);
    const t: Trail = { key: String(i), links: s.links, line: poly(pts), verge: '', dirt: '', ruts: '', pebbles: '', tufts: '' };
    const side = (k: number, off: number): GroundPt => {
      const a = pts[Math.max(0, k - 1)];
      const b = pts[Math.min(pts.length - 1, k + 1)];
      const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      return { x: pts[k].x - ((b.y - a.y) / d) * off, y: pts[k].y + ((b.x - a.x) / d) * off };
    };
    for (let k = 0; k < pts.length; k++) {
      const sgn = r() < 0.5 ? -1 : 1;
      const v = side(k, sgn * (8 + r() * 5));
      t.verge += blob(v.x, v.y, 7 + r() * 4);
      const d = side(k, -sgn * (5 + r() * 4));
      t.dirt += blob(d.x, d.y, 5 + r() * 3.5);
      if (r() < 0.22) {
        const p = side(k, (r() - 0.5) * 24);
        t.pebbles += blob(p.x, p.y, 1.6 + r() * 1.8);
      }
      if (r() < 0.16) {
        const p = side(k, sgn * (21 + r() * 5));
        t.tufts += `M${n1(p.x - 5)},${n1(p.y - 12)}L${n1(p.x)},${n1(p.y)}L${n1(p.x + 1)},${n1(p.y - 17)}M${n1(p.x)},${n1(p.y)}L${n1(p.x + 6)},${n1(p.y - 11)}`;
      }
    }
    // cart ruts stop short of both ends, so they never cross inside a junction
    if (pts.length > 6) for (const off of [-4.5, 4.5]) t.ruts += poly(pts.slice(2, -2).map((_, k) => side(k + 2, off)));
    return t;
  });
}

/** A small wooden signpost on the far side of a junction. */
function Signpost({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${n1(x)},${n1(y)})`} stroke="#3f2a17" strokeWidth="1.2" strokeLinejoin="round">
      <ellipse cx="3" cy="1" rx="10" ry="3.5" fill="rgba(0,0,0,0.2)" stroke="none" />
      <rect x="-2" y="-34" width="4" height="35" fill="#7a5230" />
      <path d="M-3,-32 H15 L20,-27.500 L15,-23 H-3Z" fill="#c08a4e" />
      <path d="M3,-21 H-14 L-19,-16.500 L-14,-12 H3Z" fill="#a87540" />
    </g>
  );
}

/** Signposts stand at junctions with room for one: clear of the areas and of each other. */
export function signpostSpots(net: RoadNetwork, places: GroundPt[]): RoadNetwork['junctions'] {
  const out: RoadNetwork['junctions'] = [];
  for (const j of net.junctions)
    if (places.every((p) => Math.hypot(p.x - j.x, p.y - j.y) > 270) && out.every((o) => Math.hypot(o.x - j.x, o.y - j.y) > 420)) out.push(j);
  return out;
}

type Look = 'open' | 'sealed';

/**
 * All roads, drawn layer by layer (every verge, then every bed, then the wear on top), so stretches melt into each other
 * at a junction instead of stacking. Sealed stretches are overgrown footpaths and lie under the open ones.
 */
function MapRoads({ trails, junctions, posts, isOpen, route }: { trails: Trail[]; junctions: RoadNetwork['junctions']; posts: RoadNetwork['junctions']; isOpen: (areaId: string) => boolean; /** stretches to light up, as indexes into `trails` */ route: number[] }) {
  const open = trails.filter((t) => t.links.some((l) => isOpen(l.from)));
  const sealed = trails.filter((t) => !open.includes(t));
  const lit = route.map((i) => trails[i].line).join('');
  // a trodden clearing where roads meet, as open as the busiest road through it
  const pads = (look: Look, radius: number) =>
    junctions
      .filter((j) => j.links.some((l) => isOpen(l.from)) === (look === 'open'))
      .map((j) => blob(j.x, j.y, radius))
      .join('');
  const layer = (list: Trail[], cls: string, part: (t: Trail) => string) => <path d={list.map(part).join('')} className={cls} />;
  const bed = (list: Trail[], look: Look) =>
    list.length > 0 && (
      <g className={`trail-${look}`}>
        {layer(list, 'trail-worn', (t) => t.line)}
        {layer(list, 'trail-verge', (t) => t.line)}
        {look === 'open' && <path d={pads(look, 29)} className="trail-verge-blobs" />}
        <g className="d">{layer(list, 'trail-verge-blobs', (t) => t.verge)}</g>
        {layer(list, 'trail-dirt', (t) => t.line)}
        {look === 'open' && <path d={pads(look, 23)} className="trail-dirt-blobs" />}
        <g className="d">{layer(list, 'trail-dirt-blobs', (t) => t.dirt)}</g>
        {layer(list, 'trail-crown', (t) => t.line)}
        {look === 'open' && <path d={pads(look, 15)} className="trail-crown-pad" />}
        <g className="d">
          {layer(list, 'trail-ruts', (t) => t.ruts)}
          {layer(list, 'trail-pebbles', (t) => t.pebbles)}
          {layer(list, 'trail-tufts', (t) => t.tufts)}
        </g>
      </g>
    );
  return (
    <g aria-hidden>
      <g transform="scale(1 0.5)" className="trails">
        {bed(sealed, 'sealed')}
        {bed(open, 'open')}
        {lit && (
          <>
            <path d={lit} className="trail-lit-glow" />
            <path d={lit} className="trail-lit" />
          </>
        )}
      </g>
      <g className="d">
        {posts
          .filter((j) => j.links.some((l) => isOpen(l.from)))
          .map((j) => (
            <Signpost key={`${j.x},${j.y}`} x={j.x} y={j.y / 2 - 17} />
          ))}
      </g>
    </g>
  );
}

export default memo(MapRoads);
