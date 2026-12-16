/**
 * Imp (Infinite Loop family). Faces LEFT. A cheeky horned imp with a separate pitchfork it can throw. Minion about 66 tall.
 * Boss adds a triple-horn crown, spiked pauldrons, larger wings, an ember tail flame and a gold trident.
 * Tree: root > legFU > legFL ; legNU > legNL ; wingF ; wingN ; tail1 > tail2 ; torso > head
 *                                          > armFU > armFL > handF ; armNU > armNL > handN > fork
 * Hanging limbs: positive swings FORWARD (left). Tail parts point right: positive bends down.
 * fork: pivot is the grip, the blade points along -y at 0. It is a child of handN so it follows the hand; to throw it,
 * re-parent or copy its world transform (see rig.ts anchors.projectile).
 */
import { BONE, Faces, GOLD, OUT, P, hurtEyes, ol, ol2, rimStroke, type Pal } from '../util';

function Leg({ side, p }: { side: 'N' | 'F'; p: Pal }) {
  const far = side === 'F';
  const c = far ? p.dk : p.md;
  return (
    <P n={`leg${side}U`} x={far ? 6 : -5} y={-22}>
      <Cap2 c={c} w={8} y0={-4} y1={11} />
      <P n={`leg${side}L`} y={10}>
        <Cap2 c={c} w={7} y0={-3} y1={9} />
        <path d="M4,6 L4,12 L-10,12 L-8,9 L-11,8 L-5,6Z" fill={far ? p.dd : p.dk} {...ol} />
        <path d="M-11,12 l-2,0 M-8,9.5 l-2,-1" stroke={BONE} strokeWidth={1.2} strokeLinecap="round" />
      </P>
    </P>
  );
}
const Cap2 = ({ c, w, y0, y1 }: { c: string; w: number; y0: number; y1: number }) => <rect x={-w / 2} y={y0} width={w} height={y1 - y0} rx={w / 2} fill={c} {...ol} />;

function Arm({ side, p, fork, boss }: { side: 'N' | 'F'; p: Pal; fork: boolean; boss: boolean }) {
  const far = side === 'F';
  const c = far ? p.dk : p.c;
  return (
    <P n={`arm${side}U`} x={far ? 9 : -9} y={-7}>
      <Cap2 c={c} w={6} y0={-3} y1={11} />
      {boss && <path d="M-6,-4 Q0,-10 6,-4 L4,2 H-4Z" fill={p.dd} {...ol} />}
      {boss && <path d="M0,-8 L0,-14" stroke={OUT} strokeWidth={2.4} strokeLinecap="round" />}
      <P n={`arm${side}L`} y={10}>
        <Cap2 c={c} w={5.4} y0={-3} y1={11} />
        <P n={`hand${side}`} y={10}>
          {fork && (
            <P n="fork" y={1}>
              <path d="M0,20 V-28" stroke={OUT} strokeWidth={4} strokeLinecap="round" />
              <path d="M0,20 V-28" stroke={boss ? GOLD : '#7a6a58'} strokeWidth={2} strokeLinecap="round" />
              <path d={boss ? 'M-8,-24 Q0,-19 8,-24 M-8,-24 V-36 M8,-24 V-36 M0,-26 V-42' : 'M-7,-25 Q0,-20 7,-25 M-7,-25 V-35 M7,-25 V-35 M0,-27 V-39'} stroke={OUT} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <path d={boss ? 'M-8,-24 Q0,-19 8,-24 M-8,-24 V-36 M8,-24 V-36 M0,-26 V-42' : 'M-7,-25 Q0,-20 7,-25 M-7,-25 V-35 M7,-25 V-35 M0,-27 V-39'} stroke="#d7dde6" strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </P>
          )}
          <circle cx={0} cy={2} r={4} fill={c} {...ol} />
          <path d="M-3,5 l-1.5,3 M0,6 v3 M3,5 l1.5,3" stroke={BONE} strokeWidth={1.3} strokeLinecap="round" />
        </P>
      </P>
    </P>
  );
}

function Wing({ side, p, boss }: { side: 'N' | 'F'; p: Pal; boss: boolean }) {
  const far = side === 'F';
  const k = boss ? 1.15 : 1;
  return (
    <P n={`wing${side}`} x={far ? 5 : 3} y={-10}>
      <g transform={`scale(${k})`}>
        {/* bat wing: curved leading edge, three finger bones, scalloped trailing edge */}
        <path d="M0,3 Q2,-16 13,-24 Q23,-25 29,-18 Q22,-17 22,-10 Q27,-8 26,-3 Q19,-5 17,2 Q12,-1 7,3 Q3,2 0,3Z" fill={far ? p.dd : p.dk} {...ol} />
        <path d="M1,2 Q3,-15 13,-23 M13,-23 L28,-18 M13,-23 L24,-6 M13,-23 L16,1" stroke={far ? p.md : p.lt} strokeWidth={1.2} fill="none" strokeLinecap="round" opacity={0.85} />
        <circle cx={13} cy={-23} r={2} fill={far ? p.md : p.lt} stroke={OUT} strokeWidth={0.7} />
      </g>
    </P>
  );
}

export function Imp({ p, boss, ec }: { p: Pal; boss: boolean; ec: string }) {
  return (
    <P n="root">
      <g transform="scale(1.15)">
      <Leg side="F" p={p} />
      <Wing side="F" p={p} boss={boss} />
      <P n="torso" y={-24}>
        <Arm side="F" p={p} fork={false} boss={boss} />
        <P n="tail1" x={7} y={6}>
          <g transform={`scale(${boss ? 0.78 : 1})`}>
          <path d="M0,-3.4 L14,-2.4 L14,2.4 L0,3.4Z" fill={p.c} {...ol} />
          <P n="tail2" x={13}>
            <path d="M0,-2.4 L12,-1.6 L12,1.6 L0,2.4Z" fill={p.c} {...ol} />
            <path d="M11,-6 L24,0 L11,6 L14,0Z" fill={boss ? '#ff5a2a' : p.dk} {...ol} />
            {boss && <path d="M17,-1 L22,0 L17,1Z" fill="#ffd34d" />}
          </P>
          </g>
        </P>
        <Leg side="N" p={p} />
        <ellipse cx={0} cy={-3} rx={11.5} ry={12.5} fill={p.c} {...ol} />
        <path d="M5,-14 Q13,-8 10,3 Q6,9 0,9 Q8,-2 5,-14Z" fill={p.dk} opacity={0.4} />
        {boss && rimStroke('M3,-15 Q13,-8 10,3', p.hi, 1.5)}
        <ellipse cx={-3} cy={-1} rx={6} ry={8} fill={p.hi} opacity={0.5} />
        <path d="M-9,-10 Q-6,-14 -2,-14" stroke={p.hi} strokeWidth={1.4} fill="none" strokeLinecap="round" opacity={0.7} />
        <rect x={-11} y={3} width={22} height={4} rx={1.5} fill={boss ? GOLD : '#5a4030'} stroke={OUT} strokeWidth={0.9} />
        <P n="head" x={-1} y={-13}>
          <path d="M-9,-12 Q-16,-20 -12,-30 Q-8,-22 -4,-17Z" fill={boss ? BONE : p.lt} {...ol} />
          <path d="M6,-12 Q13,-20 10,-30 Q4,-22 1,-17Z" fill={boss ? BONE : p.lt} {...ol} />
          {boss && <path d="M-2,-15 Q-1,-24 -4,-32 Q3,-26 3,-15Z" fill={GOLD} {...ol} />}
          <path d="M-12,-4 L-23,-8 L-13,-9Z M10,-4 L19,-9 L9,-10Z" fill={p.c} {...ol} />
          <ellipse cx={-2} cy={-6} rx={13} ry={12} fill={p.c} {...ol} />
          <ellipse cx={-14} cy={-3} rx={3} ry={2.6} fill={p.lt} {...ol2} />
          <path d="M4,-14 Q12,-9 10,0 Q6,5 0,6 Q6,-4 4,-14Z" fill={p.dk} opacity={0.35} />
          <Faces
            normal={
              <>
                <path d="M-12,-13 L-5,-10 M6,-12 L0,-10" stroke={OUT} strokeWidth={2} strokeLinecap="round" />
                <ellipse cx={-8} cy={-6} rx={3.6} ry={4} fill="#fff" {...ol2} />
                <ellipse cx={0} cy={-6} rx={3} ry={3.6} fill="#fff" {...ol2} />
                <circle cx={-9} cy={-5.6} r={1.8} fill={ec} /><circle cx={-1} cy={-5.6} r={1.6} fill={ec} />
                <path d="M-12,1 Q-6,5 1,1 Q-5,2 -12,1Z" fill="#3a1a14" {...ol2} />
                <path d="M-10,1.6 v2 M-6,2.6 v2 M-2,2 v2" stroke="#fff" strokeWidth={1.3} />
              </>
            }
            hurt={
              <>
                <path d="M-12,-11 L-5,-13 M6,-10 L0,-13" stroke={OUT} strokeWidth={2} strokeLinecap="round" />
                <ellipse cx={-8} cy={-6} rx={3.6} ry={4} fill="#fff" {...ol2} />
                <ellipse cx={0} cy={-6} rx={3} ry={3.6} fill="#fff" {...ol2} />
                {hurtEyes(-8, -6, 0, -6, 2, 1.3)}
                <path d="M-12,1 Q-6,-1 1,1 Q0,6 -6,7 Q-11,6 -12,1Z" fill="#3a1a14" {...ol2} />
              </>
            }
          />
        </P>
        <Arm side="N" p={p} fork boss={boss} />
        <Wing side="N" p={p} boss={boss} />
      </P>
      </g>
    </P>
  );
}

export const IMP_REST = {
  rot: { legNU: -12, legNL: 14, legFU: 10, legFL: 4, armNU: 62, armNL: 40, fork: -140, armFU: 14, armFL: 28, tail1: 28, tail2: -34, wingN: 8, wingF: -4, head: -2 },
};
