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
import type { ReactNode } from 'react';
import { HERO_POSES, type HeroPoseName } from './poses';
import type { FaceName } from './util';
import { GOLD, OUT, P, PoseProvider, ol, ol2, shade, type Pose } from './util';

const TUNIC = '#2f63cf';
const TUNIC_D = '#22479b';
const TUNIC_L = '#5b8cf0';
const SKIN = '#ffd5ab';
const SKIN_D = '#eba678';
const HAIR = '#7d401e';
const HAIR_L = '#b8682f';
const CAPE = '#cf3631';
const CAPE_D = '#8f1f22';
const CAPE_L = '#ee6351';
const TROUSER = '#3a4766';
const BOOT = '#65402a';
const GLOVE = '#75492b';
const GOLD_D = '#b27a1e';
const GOLD_L = '#ffe08a';
const STEEL = '#c9d3e3';
const STEEL_D = '#8493ad';

/**
 * A limb segment that narrows from w at its joint to w1 at its end. Both ends are round and as wide as the parts they
 * meet, so no gap opens when a joint bends. Light comes from the upper left: a shadow runs down the far edge.
 */
function Limb({ w, w1 = w, y0, y1, fill }: { w: number; w1?: number; y0: number; y1: number; fill: string }) {
  const a = w / 2;
  const b = w1 / 2;
  return (
    <>
      <path d={`M${-a},${y0 + a} A${a},${a} 0 0 1 ${a},${y0 + a} L${b},${y1 - b} A${b},${b} 0 0 1 ${-b},${y1 - b} Z`} fill={fill} {...ol} />
      <path d={`M${a * 0.2},${y0 + 1} A${a},${a} 0 0 1 ${a - 0.7},${y0 + a} L${b - 0.7},${y1 - b} A${b},${b} 0 0 1 ${b * 0.2},${y1 - 0.9} Q${a * 0.55},${(y0 + y1) / 2} ${a * 0.2},${y0 + 1} Z`} fill="rgba(22,14,44,0.26)" />
    </>
  );
}

/**
 * How battered he is. The wear is always drawn, inside the part it belongs to, and hidden: an ancestor's data-hp (0 to 3, see
 * `heroCondition`) shows it (styles/hero-condition.css). So the look can change in the middle of an effect without React
 * touching the model. `from` is the first level that shows it.
 */
const Wear = ({ from, children }: { from: 1 | 2 | 3; children: ReactNode }) => <g className={`hp-w${from}`}>{children}</g>;
const DIRT = '#6b4a2c';
const CUT = '#b8322a';
const BANDAGE = '#f4ead2';
const BANDAGE_D = '#cbb68c';

function Sword() {
  return (
    <P n="sword" y={3}>
      {/* blade: lit half, shaded half, fuller, edge shine */}
      <polygon points="-4.5,-5 -3.9,-45 0,-52 3.9,-45 4.5,-5" fill="#f1f6fd" {...ol} />
      <polygon points="0,-51 3.4,-44.8 3.9,-6 0,-6" fill="#b4c2d8" />
      <path d="M-1.1,-8 L-0.8,-39 L0,-42 L0.8,-39 L1.1,-8 Z" fill="#8798b4" />
      <path d="M-3,-9 L-2.7,-43" stroke="#fff" strokeWidth={1} strokeLinecap="round" />
      <path d="M-3.2,-20 L2.9,-26 M-3.1,-23 L2.8,-29" stroke="#fff" strokeWidth={0.9} opacity={0.75} />
      {/* winged guard with a gem */}
      <path d="M-10,-8.4 Q-8.4,-6.8 -4.6,-7.4 L0,-8.8 L4.6,-7.4 Q8.4,-6.8 10,-8.4 Q10.8,-4 6,-3 H-6 Q-10.8,-4 -10,-8.4 Z" fill={GOLD} {...ol} />
      <path d="M-8.8,-6.4 Q-6,-5.6 -3.2,-6.3" stroke={GOLD_L} strokeWidth={1} fill="none" strokeLinecap="round" />
      <path d="M-6,-3.7 H6 Q8.8,-4.2 9.6,-6" stroke={GOLD_D} strokeWidth={1} fill="none" />
      <path d="M0,-8 L2.3,-5.4 L0,-2.8 L-2.3,-5.4 Z" fill="#4fc3ff" stroke={OUT} strokeWidth={0.6} />
      <path d="M-0.9,-5.6 L0,-6.7" stroke="#fff" strokeWidth={0.8} strokeLinecap="round" />
      <rect x={-1.9} y={-3} width={3.8} height={10} rx={1.4} fill={BOOT} {...ol2} />
      <path d="M-1.6,-0.6 L1.6,0.8 M-1.6,2 L1.6,3.4 M-1.6,4.6 L1.6,6" stroke="#3a2114" strokeWidth={0.8} />
      <circle cx={0} cy={9.4} r={2.4} fill={GOLD} {...ol2} />
      <circle cx={-0.7} cy={8.7} r={0.7} fill={GOLD_L} />
    </P>
  );
}

function Arm({ side }: { side: 'R' | 'L' }) {
  const far = side === 'L';
  const k = far ? -0.24 : 0;
  const glove = shade(GLOVE, k);
  const gold = shade(GOLD, k);
  return (
    <P n={`upperArm${side}`} x={far ? 9 : -4} y={-21}>
      <Limb w={9.6} w1={8.4} y0={-5} y1={14.5} fill={shade(TUNIC, 0.06 + k)} />
      <path d="M-4.4,7.6 Q0,9.4 4.3,7.6 L4.2,10.6 Q0,12.2 -4.2,10.6 Z" fill={gold} stroke={OUT} strokeWidth={0.7} />
      {!far && <path d="M-2.2,2.6 L-2.4,6.4" stroke={TUNIC_L} strokeWidth={1.3} strokeLinecap="round" />}
      <P n={`lowerArm${side}`} y={13}>
        <Limb w={8} w1={7.4} y0={-4.5} y1={15} fill={shade(SKIN, k * 0.6)} />
        {!far && (
          <Wear from={2}>
            <path d="M-4.4,-2.2 Q0,-0.8 4.4,-2.2 L4.4,2.4 Q0,3.8 -4.4,2.4 Z" fill={BANDAGE} {...ol2} />
            <path d="M-4,0.8 Q0,1.8 4,-0.4" stroke={BANDAGE_D} strokeWidth={0.9} fill="none" />
          </Wear>
        )}
        {/* leather bracer with a gold rim */}
        <path d="M-4.5,3.6 Q0,5.2 4.5,3.6 L4.1,12.4 Q0,14 -4.1,12.4 Z" fill={glove} stroke={OUT} strokeWidth={0.9} strokeLinejoin="round" />
        <path d="M1.4,4.8 L4.2,4.2 L3.8,12.2 L1.4,12.9 Z" fill="rgba(22,14,44,0.28)" />
        <path d="M-4.6,2.8 Q0,4.4 4.6,2.8 L4.5,5 Q0,6.6 -4.5,5 Z" fill={gold} stroke={OUT} strokeWidth={0.6} />
        <path d="M-2.6,8 L0.6,8.8 M-2.6,10.4 L0.6,11.2" stroke={shade(glove, 0.38)} strokeWidth={0.9} strokeLinecap="round" />
        <P n={`hand${side}`} y={14}>
          {!far && <Sword />}
          {/* a closed fist: palm, fingers, thumb */}
          <path d="M-4.6,1.2 Q-4.8,-2.6 -0.6,-2.8 Q4.4,-2.8 4.8,1 Q5.2,5 2.4,6.4 Q-1,7.6 -3.4,5.8 Q-4.6,4.4 -4.6,1.2 Z" fill={glove} {...ol} />
          <path d="M0.8,0.6 L4.4,0.4 M0.6,2.6 L4.6,2.7 M0.6,4.6 L3.8,4.9" stroke={shade(glove, -0.42)} strokeWidth={0.8} strokeLinecap="round" />
          <path d="M-3.2,0.4 Q-2.6,-1.4 -0.6,-1.5" stroke={shade(glove, 0.36)} strokeWidth={1.2} fill="none" strokeLinecap="round" />
        </P>
      </P>
      {/* shoulder guard: steel plates on the near arm, over the sleeve */}
      {!far && (
        <>
          <path d="M-5.8,3.8 Q0,6.4 5.8,3.6 L5.6,0 H-5.8 Z" fill={STEEL_D} {...ol2} />
          <path d="M-6.4,1.4 Q-7,-6.6 0,-7 Q7,-6.6 6.4,1.2 Q0,4 -6.4,1.4 Z" fill={STEEL} {...ol} />
          <path d="M1.6,-6.4 Q6.4,-5.6 5.8,0.9 Q3.8,1.9 1.6,2.1 Q3.6,-2 1.6,-6.4 Z" fill={STEEL_D} opacity={0.75} />
          <path d="M-5.9,0.2 Q0,2.8 5.9,0" stroke={GOLD} strokeWidth={1.5} fill="none" strokeLinecap="round" />
          <path d="M-4.2,-2.4 Q-3.8,-5 -1.2,-5.4" stroke="#fff" strokeWidth={1.3} fill="none" strokeLinecap="round" />
          <Wear from={1}>
            <path d="M-1.6,-3.6 L1.8,-1.6 M-2.6,-1.6 L0,0" stroke="#5d6b86" strokeWidth={0.9} strokeLinecap="round" />
          </Wear>
          <Wear from={3}>
            <path d="M2.4,-6.6 L1,-3.8 L3.4,-2.6 L1.8,0.2 L3.2,2.4" stroke={OUT} strokeWidth={1.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </Wear>
        </>
      )}
    </P>
  );
}

function Leg({ side }: { side: 'R' | 'L' }) {
  const far = side === 'L';
  const k = far ? -0.27 : 0;
  const boot = shade(BOOT, k);
  const gold = shade(GOLD, k);
  return (
    <P n={`thigh${side}`} x={far ? 5 : -4} y={2}>
      <Limb w={11} w1={9.4} y0={-5.5} y1={18.8} fill={shade(TROUSER, k)} />
      {!far && <path d="M-2.8,4 Q-2,8 -2.8,12" stroke={shade(TROUSER, 0.28)} strokeWidth={1.1} fill="none" strokeLinecap="round" />}
      {!far && (
        <>
          <Wear from={1}>
            <ellipse cx={1.4} cy={10} rx={2.6} ry={1.7} fill={DIRT} opacity={0.6} />
          </Wear>
          <Wear from={2}>
            <path d="M-3.4,3.4 L2.6,5 L-1.4,5.6 L2,8 L-3.6,6.4 Z" fill={SKIN_D} stroke={OUT} strokeWidth={0.7} strokeLinejoin="round" />
          </Wear>
        </>
      )}
      {far && (
        <Wear from={3}>
          <path d="M-5,6 Q0,7.6 5,6 L4.8,11.6 Q0,13 -4.8,11.6 Z" fill={shade(BANDAGE, -0.18)} {...ol2} />
          <path d="M-4.6,9.6 Q0,10.6 4.6,8.2" stroke={shade(BANDAGE_D, -0.18)} strokeWidth={0.9} fill="none" />
        </Wear>
      )}
      <P n={`shin${side}`} y={16}>
        <Limb w={9.4} w1={8.4} y0={-4.7} y1={16.5} fill={boot} />
        {/* folded boot cuff and a knee plate */}
        <path d="M-5.6,1.6 Q0,4 5.6,1.6 L5,6.4 Q2.6,5.8 0.4,7.6 Q-2.4,5.8 -5,6.6 Z" fill={shade(BOOT, k + 0.2)} stroke={OUT} strokeWidth={0.9} strokeLinejoin="round" />
        <path d="M-4,-3.6 Q0.6,-6 5,-3.4 Q5.6,0.6 1,3 Q-3.6,0.8 -4,-3.6 Z" fill={shade(STEEL, k)} {...ol2} />
        <path d="M1.2,-4.6 Q4.6,-4 4.6,-2.8 Q4.6,0.4 1.1,2.2 Z" fill={shade(STEEL_D, k)} />
        <path d="M-4.2,11 Q0,12.8 4.2,11 L4.2,13 Q0,14.8 -4.2,13 Z" fill={shade(BOOT, k - 0.35)} />
        <rect x={0.2} y={10.8} width={3.2} height={3.4} rx={0.7} fill={gold} stroke={OUT} strokeWidth={0.6} />
        <P n={`foot${side}`} y={15}>
          <path d="M-4.6,-4 L-4.8,1.4 Q-4.8,3 -3.2,3 L9.2,3 Q12.9,3 12,-0.2 Q10.4,-2.8 5.4,-3 L4.4,-4.4 Z" fill={boot} {...ol} />
          <path d="M6.6,-2.7 Q11,-2.4 11.8,0.4 Q9,1.2 6.2,0.8 Q7.4,-1 6.6,-2.7 Z" fill={shade(BOOT, k + 0.22)} />
          <Wear from={1}>
            <path d="M-4.4,1 Q-1,-1.4 2.4,0.2 Q6,-1 9.4,1.2 Z" fill="#a07a4c" />
          </Wear>
          <path d="M-4.4,1.8 H12" stroke="#23140c" strokeWidth={1.5} />
          <path d="M-2.6,-2 Q1,-0.8 4,-1.6" stroke={shade(BOOT, k + 0.25)} strokeWidth={0.9} fill="none" strokeLinecap="round" />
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

/** both open eyes: white, dark iris warming to amber below, heavy upper lash and two catchlights */
function OpenEyes({ squint = false }: { squint?: boolean }) {
  const ry = squint ? 2.8 : 4.3;
  const cy = squint ? -8.5 : -9.2;
  return (
    <>
      {[{ x: 2, rx: 3.3 }, { x: 12.5, rx: 2.8 }].map(({ x, rx }) => (
        <g key={x}>
          <ellipse cx={x} cy={cy} rx={rx} ry={ry} fill="#fff" />
          <ellipse cx={x + 0.5} cy={cy + 0.1} rx={rx * 0.8} ry={ry * 0.95} fill={INKF} />
          <ellipse cx={x + 0.6} cy={cy + ry * 0.42} rx={rx * 0.58} ry={ry * 0.44} fill="#a35a28" />
          <ellipse cx={x + 0.6} cy={cy + ry * 0.62} rx={rx * 0.34} ry={ry * 0.2} fill="#f0a552" />
          <circle cx={x - 0.6} cy={cy - ry * 0.36} r={squint ? 0.85 : 1.25} fill="#fff" />
          <circle cx={x + 1.6} cy={cy + ry * 0.3} r={0.55} fill="#fff" opacity={0.9} />
          <path d={`M${x - rx - 0.5},${cy - ry * 0.3} Q${x - rx * 0.3},${cy - ry * 1.42} ${x + rx + 0.4},${cy - ry * 0.42}`} stroke={INKF} strokeWidth={1.25} fill="none" strokeLinecap="round" />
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
        <g className="hp-fresh">
          <path d="M-1.6,-15.4 Q1.6,-17 4.8,-15.8 M10.2,-15.9 Q12.8,-17 15.6,-15.2" {...brow} fill="none" />
          <OpenEyes />
          <path d="M4.5,-1.7 Q7.3,0.7 10.1,-1.7" stroke={mouthC} strokeWidth={1.2} fill="none" strokeLinecap="round" />
        </g>
        {/* tired: heavy lids, a flat mouth */}
        <g className="hp-tired">
          <path d="M-2.2,-14.2 L4.6,-15.6 M10.2,-15.6 L15.8,-14" {...brow} />
          <OpenEyes squint />
          <path d="M4.6,-0.9 Q7.3,-2.2 10,-0.9" stroke={mouthC} strokeWidth={1.2} fill="none" strokeLinecap="round" />
        </g>
        {/* spent: one eye shut, panting */}
        <g className="hp-spent">
          <path d="M-2.4,-13 L4.6,-15.4 M10.2,-15.4 L16,-13" {...brow} />
          <OpenEyes squint />
          <path d="M9,-13.4 H17.4 V-5.2 H9 Z" fill={SKIN} />
          <path d="M9.8,-15.2 L16,-13" {...brow} />
          <path d="M10,-9.4 Q12.8,-6.6 15.6,-9.4" {...stroke} />
          <path d="M4.4,-2.4 Q7.3,-3.8 10.2,-2.4 Q10,1.6 7.3,1.6 Q4.6,1.6 4.4,-2.4 Z" fill="#7a2a20" stroke={INKF} strokeWidth={0.8} strokeLinejoin="round" />
        </g>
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

/**
 * The hair is one piece on screen. hairLock (the spikes at the back) and hairTuft (the crest) still sway on their own joints,
 * but each covers the outline under its root and its own outline is left open there, so no line separates them.
 */
const LOCK = 'M-1.1,-13 Q-10,-12.6 -18,-6.4 Q-11.6,-6 -8,-2.6 Q-12.6,1 -16,7.4 Q-9.4,5.6 -5.4,6.4 Q-6.6,11 -5.4,17 Q-1.2,14.6 1.1,10.5';
const CREST = 'M8.4,-2.4 Q3,-9 -8,-13 Q-5.8,-8.4 -6.6,-5.2 Q-12,-7.6 -19,-6.4 Q-14.8,-3 -14,1.7';
const FRINGE = 'M-9.8,-7 Q-11,-15 -7,-23.6 Q-3.4,-18.2 4,-16.8 Q1.6,-20.6 2.4,-24.8 Q6.4,-19.2 13,-17.9 Q10.8,-21.4 11.4,-25 Q15,-19.6 21.2,-15.6';
const CROWN = 'A20.2,18.5 0 0 0 -16.1,-28';

function Head({ face }: { face: FaceName }) {
  return (
    <P n="head" x={1} y={-26}>
      <ellipse cx={0.5} cy={-17.5} rx={20.2} ry={18.5} fill={HAIR} {...ol} />
      <P n="hairLock" x={-15} y={-15}>
        <path d={`${LOCK} L8,8 L8,-10 Z`} fill={HAIR} />
        <path d={LOCK} fill="none" {...ol} />
        <path d="M-6,-8.6 Q-10,-8 -13,-6.2 M-5.4,2 Q-9,3 -11.6,4.8" stroke={HAIR_L} strokeWidth={1.2} fill="none" strokeLinecap="round" />
      </P>
      {/* face */}
      <path d="M-11.6,-13 Q-12,-25 4,-26 Q19.4,-25 19.6,-12 Q19.6,-5 15.4,-0.8 Q11.4,3.5 7.6,3.5 Q0.5,3.2 -5.5,-1.4 Q-11.2,-6 -11.6,-13 Z" fill={SKIN} {...ol} />
      <path d="M-10.8,-13 Q-10.6,-6 -5,-2 Q1,2.5 7.6,2.7 Q3,0.4 -1.8,-3.2 Q-7,-7.6 -6.6,-14 Z" fill={SKIN_D} opacity={0.6} />
      {/* shadow the fringe throws on the forehead */}
      <path d="M-9,-8 Q-9,-14 -6,-21 Q-2,-16 5,-15 Q3.6,-18.6 3.6,-22 Q8,-17.2 14,-16.2 Q12.4,-19 12.4,-22 Q15.6,-17.6 19,-14.6 L18,-25 H-9 Z" fill={SKIN_D} opacity={0.6} />
      <path d={`M${FACE_X + 0.8},-6.2 Q${FACE_X + 2.1},-4.8 ${FACE_X + 0.3},-4.5`} stroke="#c9804f" strokeWidth={0.9} fill="none" strokeLinecap="round" />
      <ellipse cx={-1.4} cy={-3.7} rx={2.4} ry={1.3} fill="#ff9a8a" opacity={0.6} />
      <ellipse cx={15.2} cy={-4} rx={1.9} ry={1.2} fill="#ff9a8a" opacity={0.6} />
      {/* crown and swept fringe: the outline stops where it meets the back hair */}
      <path d={`${FRINGE} ${CROWN} L-15,-13 Z`} fill={HAIR} />
      <path d={`${FRINGE} ${CROWN}`} fill="none" {...ol} />
      <path d="M-12.6,-8.6 Q-13.6,-4.8 -9.4,-5 Q-7.2,-5.6 -7.6,-9 Q-8.4,-12 -11,-11.4 Q-12.4,-10.8 -12.6,-8.6 Z" fill={SKIN} {...ol2} />
      <path d="M-11,-9.2 Q-9.2,-9.8 -9.2,-7.2" stroke="#c9804f" strokeWidth={0.8} fill="none" strokeLinecap="round" />
      <P n="hairTuft" x={1} y={-33}>
        <path d={`${CREST} L-9,7 L4,6 Z`} fill={HAIR} />
        <path d={CREST} fill="none" {...ol} />
      </P>
      {/* one soft shine across the crown */}
      <path d="M-8.6,-27.4 Q0,-33.4 12.6,-30 Q2,-30.2 -8.6,-27.4 Z" fill={HAIR_L} stroke={HAIR_L} strokeWidth={1} strokeLinejoin="round" />
      <Wear from={3}>
        {/* a bandage round the head, over the fringe */}
        <path d="M-19,-25.6 Q1,-20.6 19.4,-25 L20.6,-19.6 Q1,-15.8 -19.6,-20.2 Z" fill={BANDAGE} {...ol} />
        <path d="M-18.6,-22.4 Q-4,-18.6 8,-20.6 M-6,-22.6 Q8,-20.4 19.6,-22.8" stroke={BANDAGE_D} strokeWidth={0.9} fill="none" strokeLinecap="round" />
        <ellipse cx={-3.6} cy={-20.2} rx={2.6} ry={1.5} fill={CUT} opacity={0.75} />
      </Wear>
      <Wear from={1}>
        <path d="M12.6,-3.6 Q15,-6.4 18.4,-6 Q18,-3 15.4,-0.9 Q13,-1.4 12.6,-3.6 Z" fill={DIRT} opacity={0.55} />
        <path d="M-7,-6 L-1.2,-3 M-5,-7.6 L-2.6,-1.4" stroke={CUT} strokeWidth={1.3} strokeLinecap="round" />
      </Wear>
      <Wear from={2}>
        <g transform="translate(14.6 -2.6) rotate(-24)">
          <rect x={-3} y={-1.4} width={6} height={2.8} rx={1.2} fill={BANDAGE} stroke={OUT} strokeWidth={0.6} />
          <path d="M-0.9,-1.2 V1.2 M0.9,-1.2 V1.2" stroke={BANDAGE_D} strokeWidth={0.5} />
        </g>
      </Wear>
      <Face face={face} />
      <Wear from={2}>
        <path d="M-6.6,-17.4 Q-9.6,-12.6 -6.6,-11.6 Q-3.8,-12.4 -6.6,-17.4 Z" fill="#9fe0ff" stroke="#2f6fa8" strokeWidth={0.7} />
      </Wear>
    </P>
  );
}

/** The cape is one cloth: both halves are round at the hidden joint, so it bends there without a line or a gap. */
/** the same hem in tatters */
const TORN_HEM = 'M-13,0 Q-14.2,8 -14.6,16.4 L-11.4,12.6 L-9,21.8 L-5.2,13.4 L-2,20.4 L1.8,12 L4.8,18.6 L8.6,10.6 L11,17.4 L14.4,13.6 Q13.7,7 13,0';
const CAPE_HEM = 'M-13,0 Q-14.4,9 -14.8,20.6 Q-7,23.6 0,21 Q7.6,18.4 15,20 Q13.8,9 13,0';

function Torso({ face }: { face: FaceName }) {
  return (
    <P n="torso" y={-2}>
      {/* cape hangs behind everything */}
      <P n="cape" x={-3} y={-23}>
        <path d="M6,-3 Q-6,-6 -12.6,2 Q-20,11 -20,22 A13,13 0 0 0 6,22 Q8,10 6,-3 Z" fill={CAPE} {...ol} />
        <path d="M-4,-3.2 Q-11.4,-1.6 -14.6,7" stroke={CAPE_L} strokeWidth={1.4} fill="none" strokeLinecap="round" />
        <P n="capeTail" x={-7} y={22}>
          <g className="hp-torn">
            <path d={`${TORN_HEM} L12.3,0 A12.3,12.3 0 0 0 -12.3,0 Z`} fill={CAPE} />
            <path d="M-4.8,3 Q-5.4,8 -5.2,13.4 L-2.4,19 Q-2.6,10 -4.8,3 Z M6.4,4 L6,15 L8.6,10.6 Q8,7 6.4,4 Z" fill={CAPE_D} opacity={0.75} />
            <path d={TORN_HEM} fill="none" {...ol} />
          </g>
          <g className="hp-whole">
            <path d={`${CAPE_HEM} L12.3,0 A12.3,12.3 0 0 0 -12.3,0 Z`} fill={CAPE} />
            <path d="M-4.6,4 Q-5.6,13 -5.4,21.6 Q-2.6,21.6 -0.4,20.6 Q-2.4,12 -4.6,4 Z M6.4,5 Q6.2,12 7.4,19 Q9.2,18.8 11,18.9 Q8.4,12 6.4,5 Z" fill={CAPE_D} opacity={0.75} />
            <path d={CAPE_HEM} fill="none" {...ol} />
          </g>
        </P>
      </P>
      <Arm side="L" />
      <rect x={-2.5} y={-31} width={7} height={9} rx={2} fill={SKIN_D} {...ol2} />
      {/* tunic with a split skirt */}
      <path d="M-11.4,2 L-12,-16 Q-12,-24 -5,-25 L7,-25 Q13,-24 12.5,-16 L12,2 L13,11 Q0,14 -12.6,11 Z" fill={TUNIC} {...ol} />
      <path d="M5,-24.4 L7,-24.4 Q12.4,-23.4 11.9,-16 L11.4,2 L12.3,10.5 Q8,11.9 3.6,12.3 L3.6,2 Q6.6,-10 5,-24.4 Z" fill={TUNIC_D} />
      <path d="M-12.2,8.4 Q0,11.4 12.6,8.4" stroke={GOLD} strokeWidth={1.7} fill="none" />
      <path d="M-10,-14 Q-10,-21 -5.4,-23 M-8.6,3 Q-9.6,5.4 -10,7.4" stroke={TUNIC_L} strokeWidth={1.4} fill="none" strokeLinecap="round" />
      <path d="M-7.6,-6 Q-6.8,-9 -8,-12 M9,-6 Q7.8,-9 8.8,-13 M-4,2.6 L-4.8,7.6 M8,2.6 L8.6,7.4" stroke="rgba(12,22,66,0.5)" strokeWidth={1.1} fill="none" strokeLinecap="round" />
      <Wear from={1}>
        <path d="M-2.6,4 Q1.4,2.4 5.4,4.4 Q6.4,8.6 2,9.6 Q-3.4,9.4 -2.6,4 Z M-10.6,6.6 Q-7.6,5.6 -5.4,7.6 Q-6.6,10.4 -10.8,9.8 Z" fill={DIRT} opacity={0.8} />
        <path d="M-10.6,-9.6 Q-7,-11.6 -3.6,-9 Q-3.4,-5.4 -7,-5 Q-10.8,-5.4 -10.6,-9.6 Z" fill={DIRT} opacity={0.7} />
      </Wear>
      <Wear from={2}>
        <path d="M4.6,3.6 L9.6,4.8 L6.6,6 L9.8,8.4 L4.8,7.4 L6.4,5.6 Z" fill="#14204f" stroke={OUT} strokeWidth={0.7} strokeLinejoin="round" />
      </Wear>
      <Wear from={3}>
        <path d="M-10.4,-12.6 L-3.8,-8.6 L-7,-8.6 L-2.6,-5.2 L-10,-8 L-7.4,-9.6 Z" fill={SKIN} stroke={OUT} strokeWidth={0.8} strokeLinejoin="round" />
        <path d="M-8.6,-10.2 L-4.8,-7.4" stroke={CUT} strokeWidth={1} strokeLinecap="round" />
        <path d="M-1.8,12.6 L0.2,6 L2.2,12.4 Z" fill={TROUSER} stroke={OUT} strokeWidth={0.8} strokeLinejoin="round" />
      </Wear>
      {/* leather strap across the chest */}
      <path d="M-11.4,-18.4 L-8.6,-22.6 L11.8,-6.4 L11.7,-2.6 Z" fill={BOOT} {...ol2} />
      <path d="M-8.6,-20.4 L10.4,-5.4" stroke="#a9744a" strokeWidth={0.9} strokeDasharray="1.8 1.6" />
      {/* cape collar and its clasp */}
      <path d="M-8.6,-24.4 Q-4,-28.6 1,-27.4 Q6.4,-28.6 10,-24 L6.4,-18.8 Q1.6,-15.8 -4,-19.6 Z" fill={CAPE} {...ol} />
      <path d="M3.6,-26.8 Q7.4,-26.8 9.2,-24 L6,-19.4 Q4.4,-18.2 2.6,-17.9 Q5.6,-22 3.6,-26.8 Z" fill={CAPE_D} />
      <path d="M-6.6,-24.2 Q-3.6,-26.4 -0.4,-26" stroke={CAPE_L} strokeWidth={1.2} fill="none" strokeLinecap="round" />
      <circle cx={1.6} cy={-18.4} r={2.9} fill={GOLD} {...ol2} />
      <circle cx={1.6} cy={-18.4} r={1.3} fill="#4fc3ff" stroke={OUT} strokeWidth={0.4} />
      {/* belt, buckle, pouch */}
      <path d="M-12,-4 Q0,-2.4 12.2,-4 L12.2,1.2 Q0,2.8 -12,1.2 Z" fill={BOOT} {...ol2} />
      <path d="M-11.4,-2.9 Q0,-1.3 11.6,-2.9" stroke="#a9744a" strokeWidth={0.8} fill="none" />
      <rect x={0} y={-4.6} width={6.6} height={7} rx={1.4} fill={GOLD} {...ol2} />
      <rect x={1.8} y={-2.8} width={3} height={3.4} rx={0.6} fill={BOOT} />
      <path d="M0.9,-3.4 H4" stroke={GOLD_L} strokeWidth={0.8} strokeLinecap="round" />
      <path d="M-9.6,-1.4 H-3.4 V4 Q-6.5,6 -9.6,4 Z" fill={shade(BOOT, 0.14)} {...ol2} />
      <path d="M-9.8,-1.6 H-3.2 V1 Q-6.5,3 -9.8,1 Z" fill={shade(BOOT, -0.1)} stroke={OUT} strokeWidth={0.7} />
      <circle cx={-6.5} cy={1.6} r={0.8} fill={GOLD_L} />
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
