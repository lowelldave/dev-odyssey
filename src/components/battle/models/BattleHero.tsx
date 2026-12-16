/**
 * BattleHero: the jointed hero for the battle screen, prep panel and Bestiary.
 * Faces RIGHT (towards the monster) at a three-quarter angle. Feet on y = 0. Stage placement: translate(62 130).
 * Total height about 101 units (hair tuft included), so the head fits the 150-unit stage with room for a raised sword.
 *
 * Part tree (see rig.ts for limits and anchors):
 *  shadow
 *  root > pelvis > thighL > shinL > footL
 *                > thighR > shinR > footR
 *                > torso  > cape > capeTail
 *                         > upperArmL > lowerArmL > handL
 *                         > head > hairLock, hairTuft
 *                         > upperArmR > lowerArmR > handR > sword
 *
 * Sign convention: positive = clockwise on screen. A limb that hangs down swings BACK with a positive angle
 * (the hero faces right) and FORWARD with a negative one. Parts that stand up (torso, head, sword) lean forward
 * with a positive angle.
 */
import { HERO_POSES, type HeroPoseName } from './poses';
import type { FaceName } from './util';
import { GOLD, OUT, P, PoseProvider, Cap, ol, ol2, shade, type Pose } from './util';

const TUNIC = '#2f5fc4';
const TUNIC_D = '#244a9c';
const SKIN = '#ffd2a6';
const HAIR = '#7a3e1d';
const CAPE = '#c8332f';
const TROUSER = '#34405a';
const BOOT = '#5a3a22';
const GLOVE = '#6b4527';

/** a limb segment with a soft shadow down its far edge (light comes from the upper left) */
function Limb(p: { w: number; y0: number; y1: number; fill: string }) {
  const { w, y0, y1 } = p;
  return (
    <>
      <Cap {...p} />
      <path d={`M${w * 0.12},${y0 + 1.4} Q${w * 0.42},${y0 + 2} ${w * 0.42},${y0 + w / 2} V${y1 - w / 2} Q${w * 0.42},${y1 - 2} ${w * 0.12},${y1 - 1.4} Q${w * 0.22},${(y0 + y1) / 2} ${w * 0.12},${y0 + 1.4} Z`} fill="rgba(20,14,40,0.2)" />
    </>
  );
}

function Arm({ side }: { side: 'R' | 'L' }) {
  const far = side === 'L';
  const k = far ? -0.22 : 0;
  const sleeve = shade(TUNIC, 0.1 + k);
  const skin = shade(SKIN, k * 0.6);
  const glove = shade(GLOVE, k);
  return (
    <P n={`upperArm${side}`} x={far ? 9 : -4} y={-21}>
      <Limb w={9.4} y0={-5} y1={14.5} fill={sleeve} />
      <rect x={-4.7} y={8.6} width={9.4} height={2.6} fill={GOLD} stroke={OUT} strokeWidth={0.6} />
      {!far && <path d="M-2.4,-3 Q-3,3 -2.6,7" stroke="rgba(255,255,255,0.4)" strokeWidth={1.2} fill="none" strokeLinecap="round" />}
      <P n={`lowerArm${side}`} y={13}>
        <Limb w={7.8} y0={-4.5} y1={15} fill={skin} />
        <path d="M-3.9,7 H3.9 V12 Q0,14 -3.9,12 Z" fill={glove} stroke={OUT} strokeWidth={0.6} />
        <rect x={-3.9} y={6} width={7.8} height={3.2} fill={shade(GOLD, far ? -0.25 : 0)} stroke={OUT} strokeWidth={0.6} />
        <P n={`hand${side}`} y={14}>
          {!far && (
            <P n="sword" y={3}>
              <polygon points="-4.5,-5 -3.9,-45 0,-52 3.9,-45 4.5,-5" fill="#e6eef8" {...ol} />
              <path d="M0,-8 V-46" stroke="#aebbd0" strokeWidth={1.4} />
              <path d="M-2.3,-9 L-2.2,-43" stroke="#fff" strokeWidth={1.1} strokeLinecap="round" />
              <rect x={-9} y={-6.6} width={18} height={3.6} rx={1.6} fill={GOLD} {...ol} />
              <circle cx={0} cy={-4.8} r={1.5} fill="#7fd8ff" stroke={OUT} strokeWidth={0.5} />
              <rect x={-1.9} y={-3} width={3.8} height={10} rx={1.4} fill={BOOT} {...ol2} />
              <circle cx={0} cy={9.4} r={2.1} fill={GOLD} {...ol2} />
            </P>
          )}
          <circle cx={0} cy={2} r={4.7} fill={glove} {...ol} />
          <ellipse cx={-2.2} cy={0.3} rx={1.5} ry={2.2} fill={shade(glove, 0.2)} />
        </P>
      </P>
    </P>
  );
}

function Leg({ side }: { side: 'R' | 'L' }) {
  const far = side === 'L';
  const k = far ? -0.25 : 0;
  return (
    <P n={`thigh${side}`} x={far ? 5 : -4} y={2}>
      <Limb w={10} y0={-5} y1={18.5} fill={shade(TROUSER, k)} />
      <P n={`shin${side}`} y={16}>
        <Limb w={9} y0={-4.5} y1={16.5} fill={shade(BOOT, k)} />
        <rect x={-4.5} y={-3.6} width={9} height={3} fill={shade(GOLD, k)} stroke={OUT} strokeWidth={0.6} />
        <P n={`foot${side}`} y={15}>
          <path d="M-4.5,-4 L-4.5,1.5 Q-4.5,3 -3,3 L9,3 Q12.6,3 11.6,0 Q9.6,-1.8 5,-2.2 L4.5,-4 Z" fill={shade(BOOT, k - 0.05)} {...ol} />
          <path d="M-4,2 H10.5" stroke={OUT} strokeWidth={1} opacity={0.6} />
        </P>
      </P>
    </P>
  );
}

/** centre line of the face: eyes, nose and mouth of every expression are built around it */
const FACE_X = 7.3;
const INKF = '#1c1c2e';
const stroke = { stroke: INKF, strokeWidth: 1.7, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const brow = { stroke: '#5a2e12', strokeWidth: 1.2, strokeLinecap: 'round' as const };
const mouthC = '#a24a2a';

/** both open eyes: dark pupil, warm brown iris, upper lid line and catchlight */
function OpenEyes({ squint = false }: { squint?: boolean }) {
  const ry = squint ? 2.7 : 3.9;
  const cy = squint ? -8.6 : -9.2;
  return (
    <>
      {[{ x: 2, rx: 2.8 }, { x: 12.6, rx: 2.4 }].map(({ x, rx }) => (
        <g key={x}>
          <ellipse cx={x} cy={cy} rx={rx} ry={ry} fill={INKF} />
          <ellipse cx={x + 0.2} cy={cy + ry * 0.45} rx={rx * 0.66} ry={ry * 0.42} fill="#8a4f2a" />
          <circle cx={x - 0.8} cy={cy - ry * 0.4} r={squint ? 0.8 : 1.1} fill="#fff" />
          <path d={`M${x - rx - 0.5},${cy - ry * 0.55} Q${x},${cy - ry * 1.4} ${x + rx + 0.4},${cy - ry * 0.55}`} stroke={INKF} strokeWidth={1.1} fill="none" strokeLinecap="round" />
        </g>
      ))}
    </>
  );
}

/** every expression is its own <g data-face>; only the current one is displayed. Swap with the display attribute. */
function Face({ face }: { face: FaceName }) {
  const on = (f: FaceName) => (f === face ? undefined : 'none');
  return (
    <>
      <g data-face="normal" display={on('normal')}>
        <path d="M-1.6,-15.4 Q1.6,-17 4.8,-15.8 M10.2,-15.9 Q12.8,-17 15.6,-15.2" {...brow} fill="none" />
        <OpenEyes />
        <path d="M4.5,-1.7 Q7.3,0.7 10.1,-1.7" stroke={mouthC} strokeWidth={1.2} fill="none" strokeLinecap="round" />
      </g>
      <g data-face="hurt" display={on('hurt')}>
        <path d="M-2.4,-16.6 L4.6,-14.4 M10.2,-14.4 L16,-16.6" {...brow} />
        <path d="M-0.3,-12.2 L4.2,-9.2 L-0.3,-6.4 M14.9,-12.2 L10.5,-9.2 L14.9,-6.4" {...stroke} />
        <ellipse cx={FACE_X} cy={-1} rx={2.1} ry={1.9} fill="#7a2a20" stroke={INKF} strokeWidth={0.8} />
      </g>
      <g data-face="ko" display={on('ko')}>
        <path d="M-0.3,-12 l4.6,5.6 M4.3,-12 l-4.6,5.6 M10.3,-12 l4.6,5.6 M14.9,-12 l-4.6,5.6" {...stroke} />
        <path d="M4.3,-1 q1.5,-1.5 3,0 t3,0" stroke={mouthC} strokeWidth={1.2} fill="none" strokeLinecap="round" />
      </g>
      <g data-face="happy" display={on('happy')}>
        <path d="M-1.6,-15.8 Q1.6,-17.6 4.8,-16.2 M10.2,-16.2 Q12.8,-17.6 15.6,-15.8" {...brow} fill="none" />
        <path d="M-0.5,-7.6 Q2,-12.6 4.6,-7.6 M10.1,-7.6 Q12.6,-12.6 15,-7.6" {...stroke} />
        <path d="M3.5,-3 Q7.3,-2.2 11.1,-3 Q10.6,1.7 7.3,1.7 Q4,1.7 3.5,-3 Z" fill="#7a2a20" stroke={INKF} strokeWidth={0.8} strokeLinejoin="round" />
        <path d="M5.3,0.6 Q7.3,-0.8 9.3,0.6 Q7.3,1.9 5.3,0.6 Z" fill="#e8766a" />
      </g>
      <g data-face="effort" display={on('effort')}>
        <OpenEyes squint />
        <path d="M-2.6,-16 L5.2,-12.6 M9.8,-12.6 L16.2,-16" stroke="#3a1c0a" strokeWidth={1.7} strokeLinecap="round" />
        <path d="M4.2,-3 Q7.3,-3.7 10.4,-3 L9.9,0.3 Q7.3,1.2 4.7,0.3 Z" fill="#fff" stroke={INKF} strokeWidth={0.9} strokeLinejoin="round" />
        <path d="M4.6,-1.3 H10" stroke={INKF} strokeWidth={0.6} />
      </g>
      <g data-face="closed" display={on('closed')}>
        <path d="M-1.6,-14.6 Q1.6,-16 4.8,-14.8 M10.2,-14.8 Q12.8,-16 15.6,-14.4" {...brow} fill="none" />
        <path d="M-0.5,-9 Q2,-6.6 4.6,-9 M10.1,-9 Q12.6,-6.6 15,-9" {...stroke} />
        <ellipse cx={FACE_X} cy={-1.1} rx={1.6} ry={1.4} fill="#7a2a20" stroke={INKF} strokeWidth={0.6} />
      </g>
    </>
  );
}

function Head({ face }: { face: FaceName }) {
  return (
    <P n="head" x={1} y={-26}>
      {/* back hair and the swinging side lock */}
      <ellipse cx={-2} cy={-17} rx={19.5} ry={18.5} fill={HAIR} {...ol} />
      <P n="hairLock" x={-15} y={-15}>
        <path d="M3,-6 Q-8,-6 -12,5 Q-7,4 -9,14 Q-1,10 6,5 Z" fill={HAIR} {...ol} />
        <path d="M-3,-1 Q-6,3 -7,8" stroke="#a15a2c" strokeWidth={1} fill="none" strokeLinecap="round" />
      </P>
      {/* face */}
      <path d="M-11.6,-13 Q-12,-25 4,-26 Q19.4,-25 19.6,-12 Q19.6,-5 15.2,-0.6 Q11,3.4 7.4,3.4 Q0.5,3.2 -5.5,-1.4 Q-11.2,-6 -11.6,-13 Z" fill={SKIN} {...ol} />
      {/* soft shade under the fringe and along the jaw */}
      <path d="M-10.6,-12 Q-10.4,-6 -5,-2 Q1,2.4 7.4,2.6 Q3,0.6 -1.6,-2.6 Q-7.4,-6.6 -8,-14 Z" fill="#eda877" opacity={0.75} />
      <path d="M-9.5,-15 Q-2,-11.5 5,-13.6 Q12,-12.4 18.6,-15 L18,-22 H-9 Z" fill="#eda877" opacity={0.55} />
      <circle cx={-10} cy={-8.6} r={3} fill={SKIN} {...ol2} />
      <path d="M-11,-9.4 Q-9.4,-10 -9.2,-7.6" stroke="#c9804f" strokeWidth={0.8} fill="none" strokeLinecap="round" />
      {/* nose: on the same centre line as the eyes and mouth (x = FACE_X) */}
      <path d={`M${FACE_X + 0.7},-6.4 Q${FACE_X + 2},-4.9 ${FACE_X + 0.3},-4.6`} stroke="#c9804f" strokeWidth={0.9} fill="none" strokeLinecap="round" />
      {/* cheeks */}
      <ellipse cx={-1.2} cy={-3.8} rx={2.4} ry={1.3} fill="#ff9a8a" opacity={0.6} />
      <ellipse cx={15} cy={-4} rx={1.9} ry={1.2} fill="#ff9a8a" opacity={0.6} />
      {/* fringe */}
      <path d="M-19,-15 Q-21,-34 0,-34.5 Q19,-34 19.6,-15 Q16.5,-21 13.5,-24 L10.5,-15.5 L6.5,-24 L2.5,-14.5 L-3,-25 L-7,-14 L-12,-23 Q-16,-19 -19,-15 Z" fill={HAIR} {...ol} />
      <path d="M-14,-28 Q-8,-33 2,-32.5" stroke="#a15a2c" strokeWidth={1.3} fill="none" strokeLinecap="round" />
      <path d="M-9,-30 Q-13.5,-25 -14,-20 M4,-32 Q11,-31 15,-25 M-2,-30.5 Q-3.5,-27.5 -3.2,-25" stroke="#a15a2c" strokeWidth={1.1} fill="none" strokeLinecap="round" opacity={0.85} />
      <P n="hairTuft" x={1} y={-33}>
        <path d="M-3.5,2 Q-9,-6 -2,-13 Q-1.5,-6 4.5,-9.5 Q4.5,-3 3,2 Z" fill={HAIR} {...ol} />
      </P>
      <Face face={face} />
    </P>
  );
}

function Torso({ face }: { face: FaceName }) {
  return (
    <P n="torso" y={-2}>
      {/* cape hangs behind everything */}
      <P n="cape" x={-3} y={-23}>
        <path d="M6,-3 Q-6,-6 -13,2 Q-19,13 -19,24 L6,24 Q8,10 6,-3 Z" fill={CAPE} {...ol} />
        <path d="M-13,2 Q-19,13 -19,24 L-11,24 Q-12,12 -9,3 Z" fill="#a22822" />
        <path d="M-3,-3 Q-12,-3 -15,5" stroke="rgba(255,255,255,0.38)" strokeWidth={1.3} fill="none" strokeLinecap="round" />
        <P n="capeTail" x={-7} y={22}>
          <path d="M-12,-3 L12,-3 Q13.5,8 14.5,17 L9.5,14 L5,22 L0.5,15.5 L-3.5,23 L-8,15 L-13.5,18.5 Q-13,7 -12,-3 Z" fill={CAPE} {...ol} />
          <path d="M-12,-3 L-5,-3 Q-6,8 -5.5,16 L-8,15 L-13.5,18.5 Q-13,7 -12,-3 Z" fill="#a22822" />
        </P>
      </P>
      <Arm side="L" />
      {/* neck, tunic, trim */}
      <rect x={-2.5} y={-31} width={7} height={9} rx={2} fill={shade(SKIN, -0.1)} {...ol2} />
      <path d="M-11,9 L-12,-16 Q-12,-24 -5,-25 L7,-25 Q13,-24 12.5,-16 L12,9 Z" fill={TUNIC} {...ol} />
      <path d="M3.5,-25 L7,-25 Q13,-24 12.5,-16 L12,9 L3.5,9 Z" fill={TUNIC_D} />
      <path d="M-9.5,-16 Q-9.5,-21 -5,-23" stroke="rgba(255,255,255,0.4)" strokeWidth={1.3} fill="none" strokeLinecap="round" />
      <path d="M-5.5,-25 L1.5,-15 L9,-25" stroke={GOLD} strokeWidth={2.2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M-8,-5 Q-7,-9 -8.4,-12 M9.4,-5.4 Q8,-9 9.2,-13" stroke="rgba(14,24,66,0.45)" strokeWidth={1.1} fill="none" strokeLinecap="round" />
      <path d="M-11.4,1.6 H11.6 L11.8,3.6 H-11.3 Z" fill="rgba(14,24,66,0.3)" />
      <rect x={-12} y={-4} width={24} height={5} fill={GOLD} stroke={OUT} strokeWidth={0.9} />
      <rect x={0.4} y={-4.6} width={5.6} height={6.2} rx={1.2} fill="#ffe27a" stroke={OUT} strokeWidth={0.7} />
      <rect x={-12} y={6} width={24} height={3} fill={GOLD} />
      <Head face={face} />
      <Arm side="R" />
    </P>
  );
}

/** the whole hero is drawn at this scale so it reads as big as the old one on the 150-unit stage (about 111 tall) */
export const HERO_SCALE = 1.08;

export interface BattleHeroProps {
  /** a named pose or an explicit joint-angle pose */
  pose?: HeroPoseName | Pose;
  /** draw the ground shadow (default true) */
  shadow?: boolean;
  className?: string;
}

export function BattleHero({ pose = 'idle', shadow = true, className }: BattleHeroProps) {
  const p = typeof pose === 'string' ? HERO_POSES[pose] : pose;
  return (
    <g data-model="hero" className={className} transform={`scale(${HERO_SCALE})`}>
      <PoseProvider value={p}>
        {shadow && (
          <P n="shadow">
            <ellipse cx={1} cy={1} rx={21} ry={4.6} fill="rgba(0,0,0,0.28)" />
          </P>
        )}
        <P n="root">
          <P n="pelvis" y={-36}>
            <rect x={-9.5} y={-3} width={19} height={10} rx={4} fill={TROUSER} {...ol} />
            <Leg side="L" />
            <Leg side="R" />
            <Torso face={p.face ?? 'normal'} />
          </P>
        </P>
      </PoseProvider>
    </g>
  );
}
