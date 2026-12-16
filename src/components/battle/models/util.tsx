/**
 * Shared helpers for the battle models.
 * (Ported from the approved preview.)
 */
import { createContext, useContext, type ReactNode } from 'react';
import { shade } from '../../art/util';

export { shade };

/** one dark ink used for every outline: reads on the light meadow and the dark lair */
export const OUT = '#2a1c14';
/** outline attributes for filled shapes */
export const ol = { stroke: OUT, strokeWidth: 1.4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
/** thinner outline for small details */
export const ol2 = { stroke: OUT, strokeWidth: 0.9, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

/**
 * A pose: angles in degrees (clockwise positive on screen), optional extra translation of a part's joint,
 * optional scale of a part (the slime body stretches). All keys are `data-part` names.
 */
export type FaceName = 'normal' | 'hurt' | 'ko' | 'happy' | 'closed' | 'effort';
export interface Pose {
  /** which expression group is displayed: the hero has normal, hurt, ko, happy, closed, effort; every monster has normal and hurt */
  face?: FaceName;
  rot?: Record<string, number>;
  pos?: Record<string, [number, number]>;
  scl?: Record<string, [number, number]>;
}

const PoseCtx = createContext<Pose>({});
export const PoseProvider = PoseCtx.Provider;

/**
 * Monster expressions: two groups, each a <g data-face>; the one that is not current carries display="none".
 * Switch with pose.face ('normal' | 'hurt') or at runtime by toggling the display attribute of the two groups.
 */
export function Faces({ normal, hurt }: { normal: ReactNode; hurt: ReactNode }) {
  const face = useContext(PoseCtx).face ?? 'normal';
  const isHurt = face === 'hurt';
  return (
    <>
      <g data-face="normal" display={isHurt ? 'none' : undefined}>{normal}</g>
      <g data-face="hurt" display={isHurt ? undefined : 'none'}>{hurt}</g>
    </>
  );
}
/** shared pieces of the hurt expression */
export const hurtEyes = (x1: number, y1: number, x2: number, y2: number, s = 3.2, w = 1.7) => (
  <path d={`M${x1 + s},${y1 - s} L${x1 - s * 0.3},${y1} L${x1 + s},${y1 + s} M${x2 - s},${y2 - s} L${x2 + s * 0.3},${y2} L${x2 - s},${y2 + s}`} stroke={OUT} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" />
);
/** light rim on the back edge of a boss: a pale stroke laid along the right/top edge of the big masses */
export const rimStroke = (d: string, c: string, w = 1.8) => <path d={d} stroke={c} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={0.85} />;

/**
 * One moving part. The OUTER <g data-slot> places the joint in the parent's space (static translate).
 * The INNER <g data-part> is the one to rotate: its origin is the joint, so `rotate(a)` needs no transform-origin.
 * Children go inside, so they follow their parent.
 */
export function P({ n, x = 0, y = 0, children }: { n: string; x?: number; y?: number; children?: ReactNode }) {
  const pose = useContext(PoseCtx);
  const a = pose.rot?.[n] ?? 0;
  const off = pose.pos?.[n];
  const s = pose.scl?.[n];
  const parts: string[] = [];
  if (a) parts.push(`rotate(${a})`);
  if (s) parts.push(`scale(${s[0]} ${s[1]})`);
  return (
    <g data-slot={n} transform={`translate(${x + (off?.[0] ?? 0)} ${y + (off?.[1] ?? 0)})`}>
      <g data-part={n} transform={parts.length ? parts.join(' ') : undefined}>
        {children}
      </g>
    </g>
  );
}

/** vertical capsule from y0 to y1, centred on x = 0 */
export function Cap({ w, y0, y1, fill, x = 0, o = ol }: { w: number; y0: number; y1: number; fill: string; x?: number; o?: typeof ol }) {
  return <rect x={x - w / 2} y={Math.min(y0, y1)} width={w} height={Math.abs(y1 - y0)} rx={w / 2} fill={fill} {...o} />;
}

/** palette from the area colour */
export function pal(c: string) {
  return { c, hi: shade(c, 0.5), lt: shade(c, 0.24), md: shade(c, -0.16), dk: shade(c, -0.4), dd: shade(c, -0.62) };
}
export type Pal = ReturnType<typeof pal>;

export const EYE = '#ff4a2a';
export const BOSS_EYE = '#ffcf3a';
export const BONE = '#f1e8d2';
export const GOLD = '#e8b33d';
export const ground = (rx: number, ry = rx * 0.22, dx = 0) => <ellipse cx={dx} cy={1} rx={rx} ry={ry} fill="rgba(0,0,0,0.28)" />;

/** relative luminance 0..1 */
export function lum(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f((n >> 16) & 255) + 0.7152 * f((n >> 8) & 255) + 0.0722 * f(n & 255);
}
/**
 * Keeps any area colour readable on both the meadow and the dark lair: very dark colours (slate, deep purple) are lifted
 * until their luminance reaches `min`; very bright ones are pulled down to `max`.
 */
export function fit(hex: string, min = 0.16, max = 0.55) {
  let c = hex;
  for (let i = 0; i < 12 && lum(c) < min; i++) c = shade(c, 0.12);
  for (let i = 0; i < 12 && lum(c) > max; i++) c = shade(c, -0.08);
  return c;
}
