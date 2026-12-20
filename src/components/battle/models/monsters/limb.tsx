/**
 * Pieces shared by the jointed monsters. A child limb covers the outline under its root with plain fill and leaves its own
 * outline open there, so a bent joint shows one continuous edge instead of two stacked capsules.
 */
import { OUT, ol } from '../util';

interface LimbProps {
  /** width at the joint and at the far end, length along +y */
  w0: number; w1: number; len: number; fill: string; shade?: string; hi?: string;
  /** which way it points at 0 degrees */
  to?: 'down' | 'up' | 'right';
  /** extra width half way: a muscle */
  belly?: number;
  /** false: nothing follows, so the far end is left open for a hand or foot drawn over it */
  cap?: boolean;
  /** the first part of a chain keeps its outline all the way round */
  first?: boolean;
}
const TURN = { down: undefined, up: 'rotate(180)', right: 'rotate(-90)' };
export function Limb({ w0, w1, len, fill, shade, hi, to = 'down', belly = 0, cap = true, first = false }: LimbProps) {
  const a = w0 / 2, b = w1 / 2, m = (a + b) / 2 + belly, k = len * 0.45;
  const s = to === 'down' ? 1 : -1; // the shaded side, in the limb's own x
  const end = cap ? `A${b},${b} 0 0 1 ${-b},${len}` : `L${-b},${len}`;
  const sides = `M${a},0Q${m},${k} ${b},${len}${end}Q${-m},${k} ${-a},0`;
  const r = first ? a : a - 0.6;
  return (
    <g transform={TURN[to]}>
      <path d={`${sides}Z`} fill={fill} />
      <circle r={r} fill={fill} {...(first ? ol : {})} />
      {first && <path d={`M${a - 0.7},0.4L${a - 0.7},${a}H${-a + 0.7}V0.4Z`} fill={fill} />}
      {shade && <path d={`M${s * a * 0.25},${-a * 0.5}Q${s * m * 0.45},${k} ${s * b * 0.2},${len + (cap ? b * 0.9 : 0)}Q${s * b},${len + (cap ? b * 0.5 : 0)} ${s * b},${len}Q${s * m},${k} ${s * a},0Z`} fill={shade} opacity={0.55} />}
      {hi && <path d={`M${-s * a * 0.55},${len * 0.08}Q${-s * m * 0.62},${k} ${-s * b * 0.5},${len * 0.86}`} stroke={hi} strokeWidth={1.5} fill="none" strokeLinecap="round" opacity={0.8} />}
      <path d={sides} fill="none" {...ol} />
    </g>
  );
}
/** a row of claws along a foot's front edge: x of each, at ground height y */
export const claws = (xs: number[], y: number, fill: string, l = 4) => (
  <path d={xs.map((x) => `M${x + 1.5},${y - 3.2}Q${x - l},${y - 2.6} ${x - l - 0.6},${y + 0.6}L${x + 1.2},${y}Z`).join('')} fill={fill} stroke={OUT} strokeWidth={0.8} strokeLinejoin="round" />
);
