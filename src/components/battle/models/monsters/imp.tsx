/**
 * Imp (Infinite Loop family). Faces LEFT. A big-headed, grinning little devil with a trident it can throw. Minion about 66 tall.
 * Boss adds a gold centre horn, spiked shoulder guards, larger wings, an ember tail and a gold trident.
 * Tree: root > legFU > legFL ; legNU > legNL ; torso > wingF ; wingN ; tail1 > tail2 ; head
 *                                          > armFU > armFL > handF ; armNU > armNL > handN > fork
 * Hanging limbs: positive swings FORWARD (left). Tail parts point right: positive bends down.
 * fork: pivot is the grip, the blade points along -y at 0. It is a child of handN so it follows the hand; to throw it,
 * re-parent or copy its world transform (see rig.ts anchors.projectile).
 */
import { BONE, Faces, GOLD, OUT, P, hurtEyes, ol, ol2, shade, type Pal } from '../util';
import { Limb, claws } from './limb';

function Leg({ side, p }: { side: 'N' | 'F'; p: Pal }) {
  const far = side === 'F';
  const c = far ? p.dk : p.c;
  return (
    <P n={`leg${side}U`} x={far ? 6 : -5} y={-22}>
      <Limb w0={11} w1={7.6} len={10} fill={c} shade={far ? p.dd : p.dk} hi={far ? undefined : p.lt} belly={0.6} first={far} />
      <P n={`leg${side}L`} y={10}>
        <Limb w0={7.6} w1={6} len={8} fill={c} shade={far ? p.dd : p.dk} cap={false} />
        <path d="M3.6,5 Q6,11 4,12.2 H-9 Q-12.4,11.6 -10,8.6 Q-5,7.6 -3.4,4.6 Q0,6.4 3.6,5Z" fill={far ? p.dd : p.dk} {...ol} />
        {claws([-9, -5, -1], 12.4, BONE, 2.8)}
      </P>
    </P>
  );
}

function Arm({ side, p, fork, boss }: { side: 'N' | 'F'; p: Pal; fork: boolean; boss: boolean }) {
  const far = side === 'F';
  const c = far ? p.dk : p.c;
  const metal = boss ? GOLD : '#c9d1dc';
  const prongs = boss ? 'M-9,-23 Q0,-16 9,-23 M-9,-23 V-33 M9,-23 V-33 M0,-20 V-38' : 'M-8,-24 Q0,-17 8,-24 M-8,-24 V-32 M8,-24 V-32 M0,-21 V-36';
  const tips = boss ? 'M-9,-40 l4,8 h-8Z M9,-40 l4,8 h-8Z M0,-46 l4.6,9 h-9.2Z' : 'M-8,-38 l3.4,7 h-6.8Z M8,-38 l3.4,7 h-6.8Z M0,-43 l4,8 h-8Z';
  return (
    <P n={`arm${side}U`} x={far ? 9 : -9} y={-7}>
      <Limb w0={8.4} w1={6.6} len={10} fill={c} shade={far ? p.dd : p.dk} hi={far ? undefined : p.lt} first />
      {boss && <><path d="M-7.4,1 Q-9,-8 0,-9 Q9,-8 7.4,1 Q0,4 -7.4,1Z" fill={far ? '#6b6258' : '#9a9088'} {...ol} /><path d="M-2.6,-8.6 L0,-17 L2.8,-8.4Z M-6.6,-5 L-13,-9 L-7.6,-0.6Z" fill={BONE} {...ol2} /><path d="M-5,-2 Q-5,-6 -0.6,-6.6" stroke="#fff" strokeWidth={1.2} fill="none" strokeLinecap="round" opacity={0.7} /></>}
      <P n={`arm${side}L`} y={10}>
        <Limb w0={6.6} w1={5.6} len={9} fill={c} shade={far ? p.dd : p.dk} />
        {boss && <path d="M-4.2,4 H4.2 L3.8,8 H-3.8Z" fill={GOLD} {...ol2} />}
        <P n={`hand${side}`} y={10}>
          {fork && (
            <P n="fork" y={1}>
              <path d="M0,21 V-22" stroke={OUT} strokeWidth={5} strokeLinecap="round" />
              <path d="M0,21 V-22" stroke="#8a5a30" strokeWidth={2.6} strokeLinecap="round" />
              <path d="M-0.5,18 V2 M-0.5,-6 V-18" stroke="#c98f58" strokeWidth={0.9} strokeLinecap="round" />
              <path d="M-2.4,21 h4.8" stroke={OUT} strokeWidth={5} strokeLinecap="round" /><path d="M-1.6,21 h3.2" stroke={metal} strokeWidth={2.6} strokeLinecap="round" />
              <path d={prongs} stroke={OUT} strokeWidth={5} fill="none" strokeLinejoin="round" />
              <path d={prongs} stroke={metal} strokeWidth={2.6} fill="none" strokeLinejoin="round" />
              <path d={tips} fill={metal} {...ol2} strokeWidth={1.2} />
              <path d="M-3.6,-18.6 h7.2 v-3.6 h-7.2Z" fill={boss ? '#ff4a2a' : shade(metal, -0.25)} {...ol2} />
            </P>
          )}
          <path d="M-3.8,-1 Q-5.6,3 -4,6 Q0,8.4 4,6 Q5.6,3 3.8,-1 Q0,-3 -3.8,-1Z" fill={c} {...ol} />
          <path d="M-4.4,4 l-2.8,3 l3.8,0.4Z M-1.2,6.2 l-0.8,4 l3,-3.4Z M2.6,5.8 l2,3.4 l0.4,-4.6Z" fill={BONE} {...ol2} />
        </P>
      </P>
    </P>
  );
}

/** a bat wing on the upper back: drawn behind the whole body, the far one a darker copy peeking out above */
function Wing({ side, p, boss }: { side: 'N' | 'F'; p: Pal; boss: boolean }) {
  const far = side === 'F';
  const mem = far ? p.dd : p.dk;
  const bone = far ? p.dk : p.md;
  const fingers = 'M9,-19 Q17,-25 26,-28 M9,-19 Q21,-19 32.4,-14 M9,-19 Q20,-12 28.4,-1 M9,-19 Q13,-7 15.6,5.4';
  return (
    <P n={`wing${side}`} x={far ? 5 : 3} y={-10}>
      <g transform={far ? 'translate(1 2) rotate(-30) scale(0.92)' : 'translate(3 4)'}>
        <path d="M-2,3 Q0,-13 9,-20 Q16,-29 27,-29 Q25,-20 33.4,-14.4 Q26,-9 29,-0.4 Q21,-1 16,6 Q8,3 1,9Z" fill={mem} {...ol} />
        <path d="M9,-19 Q21,-19 32.4,-14 Q26,-9 29,-0.4 Q20,-12 9,-19Z M9,-19 Q13,-7 15.6,5.4 Q8,3 1,9 L-1,3 Q1,-12 9,-19Z" fill={far ? '#000' : p.dd} opacity={far ? 0.22 : 0.6} />
        <path d="M14,-20.6 Q19,-24 24,-25.4 M17,-17.6 Q23,-17 28,-14.4 M17,-11 Q21,-7.6 24,-3.4" stroke={p.lt} strokeWidth={1} fill="none" strokeLinecap="round" opacity={far ? 0.25 : 0.6} />
        <path d={fingers} stroke={OUT} strokeWidth={2.8} fill="none" strokeLinecap="round" />
        <path d={fingers} stroke={bone} strokeWidth={1.5} fill="none" strokeLinecap="round" />
        <path d="M-0.6,4 Q0.6,-11 9,-19.4" stroke={OUT} strokeWidth={5.2} fill="none" strokeLinecap="round" /><path d="M-0.6,4 Q0.6,-11 9,-19.4" stroke={bone} strokeWidth={2.9} fill="none" strokeLinecap="round" />
        <path d={boss ? 'M6,-20 Q4,-28 8,-33 Q10,-26 12.6,-21Z' : 'M6.6,-20 Q5.6,-25.6 8.4,-29 Q10,-24.6 12,-21Z'} fill={boss ? GOLD : BONE} {...ol2} />
      </g>
    </P>
  );
}

export function Imp({ p, boss, ec }: { p: Pal; boss: boolean; ec: string }) {
  const belly = shade(p.c, 0.52);
  const horn = boss ? BONE : '#f3e3bd';
  return (
    <P n="root">
      <g transform="scale(1.15)">
        <Leg side="F" p={p} />
        <P n="torso" y={-24}>
          <Wing side="F" p={p} boss={boss} />
          <Wing side="N" p={p} boss={boss} />
          <Arm side="F" p={p} fork={false} boss={boss} />
          <P n="tail1" x={7} y={6}>
            <g transform={`scale(${boss ? 0.78 : 1})`}>
              <Limb to="right" w0={7} w1={4.8} len={13} fill={p.c} shade={p.dk} />
              <P n="tail2" x={13}>
                <Limb to="right" w0={4.8} w1={3.2} len={12} fill={p.c} shade={p.dk} />
                <path d="M11,0 Q10,-7 17,-8 Q18,-3 27,0 Q18,3 17,8 Q10,7 11,0Z" fill={boss ? '#ff6a2a' : p.dk} {...ol} />
                <path d={boss ? 'M14,0 Q14,-4 17,-5 Q18,-2 23,0 Q18,2 17,5 Q14,4 14,0Z' : 'M13.6,-2.6 Q14,-5 16,-5.4'} fill={boss ? '#ffd34d' : 'none'} stroke={boss ? 'none' : p.lt} strokeWidth={1.3} strokeLinecap="round" />
              </P>
            </g>
          </P>
          <Leg side="N" p={p} />
          <path d="M-8,-14 Q-14,-4 -12,4 Q-8,11.6 0,11.4 Q10,11 12,3 Q13,-6 7,-14 Q0,-18 -8,-14Z" fill={p.c} {...ol} />
          <path d="M5,-15 Q13,-6 12,3 Q10,11 1,11.2 Q9,0 5,-15Z" fill={p.dk} opacity={0.45} />
          <path d="M-8.6,-9 Q-12,0 -8.6,6.6 Q-4,10.4 0.6,6 Q3,-2 -1,-10 Q-5,-12 -8.6,-9Z" fill={belly} />
          <path d="M-10,-2.6 Q-5,-0.8 1.4,-2.6 M-9.8,2 Q-5,4 1,2" stroke={p.md} strokeWidth={1} fill="none" strokeLinecap="round" />
          <path d="M-12.6,3 Q0,8.6 12.6,2.6 L12,7.6 Q0,13 -11.6,8Z" fill={boss ? GOLD : '#7a4d29'} {...ol} />
          <path d="M-5,5.4 h5 v5.4 h-5Z" fill={boss ? '#ff4a2a' : GOLD} {...ol2} />
          <path d="M-9,10 L-11,16 L-5,13.4 L-2,18 L2,13.4 L8,15.6 L9,9.6 Q0,13 -9,10Z" fill={boss ? '#5a2030' : '#a8703c'} {...ol2} />
          <Arm side="N" p={p} fork boss={boss} />
          <P n="head" x={-1} y={-13}>
            {/* ears, horns */}
            <path d="M8,-5 Q16,-15 28,-13 Q23,-3 9,2Z" fill={p.c} {...ol} /><path d="M11,-5 Q17,-11 23,-10.6 Q19,-4.6 11,-1Z" fill={p.md} />
            <path d="M-13,-7 Q-20,-14 -28,-11 Q-24,-3 -13,-1Z" fill={p.md} {...ol} />
            <path d="M-12,-13 Q-19,-21 -15,-33 Q-8,-27 -4,-18Z" fill={horn} {...ol} /><path d="M3,-17 Q7,-28 16,-32 Q18,-20 10,-11Z" fill={horn} {...ol} />
            <path d="M-14.6,-22 l4.6,-1.4 M-14.8,-27 l2.6,-0.6 M9,-25.6 l5,2.6 M12.6,-29 l3,1.4" stroke="#b59a6a" strokeWidth={1.2} strokeLinecap="round" />
            {boss && <path d="M-6,-17 Q-7,-29 -2,-37 Q4,-28 3,-17Z" fill={GOLD} {...ol} />}
            <path d="M-17,-5 Q-17.6,-17 -5,-19.4 Q9,-21 13,-10 Q15,1 5,6 Q-4,9.4 -11,5.4 Q-16.6,2 -17,-5Z" fill={p.c} {...ol} />
            <path d="M6,-18 Q12,-15 13,-10 Q15,1 5,6 Q1,7.6 -2,7.6 Q9,-2 6,-18Z" fill={p.dk} opacity={0.45} />
            <path d="M-13,-11 Q-10.6,-16 -5,-17" stroke={p.hi} strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.9} />
            <path d="M7,1.6h.1M9.4,-0.4h.1M8.8,3.2h.1M-6,-15.4h.1M-2,-16.4h.1" stroke={p.dk} strokeWidth={1.7} strokeLinecap="round" />
            <path d="M-15.6,-0.4 q2,-2.4 3.8,0" stroke={p.dk} strokeWidth={1.3} fill="none" strokeLinecap="round" />
            <Faces
              normal={
                <>
                  <path d="M-15,-8.6 Q-9,-10 -6.6,-4 Q-9,0.4 -12.6,-0.8 Q-15.8,-3 -15,-8.6Z" fill="#fff6d8" {...ol2} /><path d="M-2.4,-4 Q0,-10 7,-9 Q7.8,-3 4,-0.8 Q-0.4,0.4 -2.4,-4Z" fill="#fff6d8" {...ol2} />
                  <circle cx={-11.4} cy={-4} r={2.4} fill={ec} /><circle cx={1.6} cy={-4} r={2.5} fill={ec} />
                  <circle cx={-11.6} cy={-4} r={1.1} fill={OUT} /><circle cx={1.4} cy={-4} r={1.1} fill={OUT} />
                  <path d="M-16.6,-11.6 L-6.4,-6.6 M9.4,-12 L-2,-6.6" stroke={OUT} strokeWidth={2.6} strokeLinecap="round" />
                  <path d="M-14,1.8 Q-5,4.6 7,0.6 Q4,8 -4,7.8 Q-12,7.4 -14,1.8Z" fill="#4a1018" {...ol} />
                  <path d="M-12,2.6 l1.6,3.6 l1.8,-3 M-4.6,3.4 l1.4,2.6 l1.6,-2.8 M2,2.4 l1.2,3 l1.8,-3.8" fill="#fff" {...ol2} strokeWidth={0.6} />
                </>
              }
              hurt={
                <>
                  <path d="M-16,-9 L-7,-11.6 M8.6,-9.6 L-1,-12" stroke={OUT} strokeWidth={2.4} strokeLinecap="round" />
                  <ellipse cx={-11} cy={-4.4} rx={3.8} ry={4} fill="#fff" {...ol2} /><ellipse cx={2} cy={-4.4} rx={4} ry={4.2} fill="#fff" {...ol2} />
                  {hurtEyes(-11, -4.4, 2, -4.4, 2.2, 1.5)}
                  <path d="M-11,3.6 Q-4,0 3,3 Q2,8 -4,8 Q-10,8 -11,3.6Z" fill="#4a1018" {...ol2} />
                </>
              }
            />
          </P>
        </P>
      </g>
    </P>
  );
}


export const IMP_REST = {
  rot: { legNU: -12, legNL: 14, legFU: 10, legFL: 4, armNU: 62, armNL: 40, fork: -140, armFU: 14, armFL: 28, tail1: 28, tail2: -34, wingN: 8, wingF: -4, head: -2 },
};
