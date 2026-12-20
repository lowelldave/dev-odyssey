/**
 * Drake (Timeout family): a horned dragon with a plated belly. Faces LEFT. Minion about 84 tall.
 * Boss adds a second pair of horns, back spikes, gold chest armour, wing claws and a tail blade.
 * Tree: root > body > neckA > neckB > head > jaw
 *                   > wingN > wingNTip ; wingF > wingFTip
 *                   > tail1 > tail2 > tail3 > tail4
 *            > foreNU > foreNL ; foreFU > foreFL ; hindNU > hindNL ; hindFU > hindFL
 * The legs stand on the root, not on the body: the body breathes and leans above them and the feet stay flat on the ground.
 * Conventions: neck/head stand up: negative leans FORWARD (left). jaw: negative OPENS. Legs hang: positive swings FORWARD (left).
 * Wings: positive swings the arm BACK and down (folds). wingTip: positive folds the tip back along the body.
 * Tail parts point right (+x) at 0: positive bends DOWN, negative curls up.
 */
import { BONE, Faces, GOLD, OUT, P, hurtEyes, ol, ol2, shade, type Pal } from '../util';
import { Limb, claws } from './limb';

const CREAM = '#f3dfae';

/**
 * One wing, drawn in one piece on the shoulder joint, so it never splits in two. The wrist joint only carries the thumb claw.
 * The far wing is hidden behind this one when seen from the side: its joints stay for the animations, without a drawing.
 */
const WING = 'M-1,5 Q-7,-9 2,-22 Q7,-42 24,-50 Q30,-43 42,-41 Q36,-32 44,-22 Q35,-18 36,-5 Q26,-8 18,3 Q10,0 5,7Z';
function Wing({ side, p, boss }: { side: 'N' | 'F'; p: Pal; boss: boolean }) {
  if (side === 'F') return <P n="wingF" x={-2} y={-12}><P n="wingFTip" x={0.5} y={-20} /></P>;
  const fingers = 'M3,-21 Q11,-38 24,-49 M3,-21 Q20,-36 41,-40.4 M3,-21 Q22,-27 43,-22 M3,-21 Q20,-18 35.4,-6 M3,-21 Q13,-12 17.6,2';
  return (
    <P n="wingN" x={8} y={-12}>
      <path d={WING} fill={p.lt} {...ol} />
      <path d="M3,-21 Q20,-36 41,-40.4 Q36,-32 44,-22 Q22,-27 3,-21Z M3,-21 Q20,-18 35.4,-6 Q26,-8 18,3 Q13,-12 3,-21Z" fill={p.md} opacity={0.75} />
      <path d="M0,4 Q-2,-8 3,-20 Q11,-9 17.6,2 Q10,0 5,7Z" fill={p.dk} opacity={0.35} />
      <path d="M11,-31 Q16,-40 23,-45.6 M14,-27.6 Q24,-34 34,-37 M15,-22 Q26,-22.6 36,-19.6 M12,-14 Q18,-10 23,-6" stroke={p.hi} strokeWidth={1.1} fill="none" strokeLinecap="round" opacity={0.75} />
      <path d={fingers} stroke={OUT} strokeWidth={3} fill="none" strokeLinecap="round" />
      <path d={fingers} stroke={p.dk} strokeWidth={1.6} fill="none" strokeLinecap="round" />
      <path d="M0,4 Q-5.4,-9 2.6,-21 Q8,-40 23,-49" stroke={OUT} strokeWidth={6.4} fill="none" strokeLinecap="round" />
      <path d="M0,4 Q-5.4,-9 2.6,-21 Q8,-40 23,-49" stroke={p.dk} strokeWidth={3.8} fill="none" strokeLinecap="round" />
      <path d="M-2.4,-3 Q-4.6,-11 1.4,-20 Q6.6,-37 18,-45.6" stroke={p.lt} strokeWidth={1.2} fill="none" strokeLinecap="round" />
      <P n="wingNTip" x={0.5} y={-20}>
        <path d={boss ? 'M-2,2 Q-8,-5 -5,-14 Q-1,-9 5,-4Z' : 'M-1.4,1 Q-5,-4 -3.4,-9 Q0,-6 4,-3Z'} fill={boss ? GOLD : BONE} {...ol2} />
      </P>
    </P>
  );
}

/** resting angles of the legs: upper, lower. Each foot is drawn turned back by their sum, so its sole is level. */
const FORE = [-14, 20];
const HIND = [14, -24];

function ForeLeg({ side, p }: { side: 'N' | 'F'; p: Pal }) {
  const far = side === 'F';
  const c = far ? p.dk : p.c;
  return (
    <P n={`fore${side}U`} x={far ? -10 : -19.6} y={far ? -30 : -28.2}>
      <Limb w0={13} w1={9} len={13} fill={c} shade={far ? p.dd : p.dk} hi={far ? undefined : p.lt} belly={0.6} first={far} />
      <P n={`fore${side}L`} y={13}>
        <Limb w0={9} w1={7.4} len={11} fill={c} shade={far ? p.dd : p.dk} cap={false} />
        <g transform={`translate(0 10) rotate(${-(FORE[0] + FORE[1])})`}>
          <path d="M4.4,-1.6 Q6.4,4.6 4,5.4 H-9 Q-12.4,4.8 -10.4,1.8 Q-6,0.6 -4,-2.2 Q0,-0.4 4.4,-1.6Z" fill={far ? p.dk : p.md} {...ol} />
          {claws([-9.4, -5, -0.6], 5.6, BONE, 3)}
        </g>
      </P>
    </P>
  );
}

function HindLeg({ side, p }: { side: 'N' | 'F'; p: Pal }) {
  const far = side === 'F';
  const c = far ? p.dk : p.c;
  return (
    <P n={`hind${side}U`} x={far ? 19 : 12.5} y={far ? -28.9 : -27.1}>
      <path d="M-8,-8 Q-12,3 -5,15 Q0,19 5,15 Q13,6 10,-6 Q2,-14 -8,-8Z" fill={c} {...ol} />
      <path d="M2,-10.4 Q9,-9 10,-6 Q13,6 5,15 Q2,17.4 0,17 Q8,4 2,-10.4Z" fill={far ? p.dd : p.dk} opacity={0.5} />
      {!far && <path d="M-6.6,-5 Q-9,2 -5.6,9" stroke={p.lt} strokeWidth={1.6} fill="none" strokeLinecap="round" />}
      {!far && <path d="M-2,-4 q2.6,2.4 5.2,0 M3,1 q2.4,2.2 4.8,0 M-3,4 q2.6,2.4 5.2,0" stroke={p.dk} strokeWidth={1.1} fill="none" strokeLinecap="round" />}
      <P n={`hind${side}L`} y={13}>
        <Limb w0={10} w1={7.6} len={10} fill={c} shade={far ? p.dd : p.dk} cap={false} />
        <g transform={`translate(0 8) rotate(${-(HIND[0] + HIND[1])})`}>
          <path d="M4.8,-1 Q7,5.4 4.6,6.4 H-12 Q-15,5.6 -12.6,2.6 Q-7,1.6 -4.4,-1.6 Q0,0.6 4.8,-1Z" fill={far ? p.dk : p.md} {...ol} />
          {claws([-11.6, -7, -2.4], 6.6, BONE, 3.2)}
        </g>
      </P>
    </P>
  );
}

export function Drake({ p, boss, ec }: { p: Pal; boss: boolean; ec: string }) {
  return (
    <P n="root">
      <ForeLeg side="F" p={p} />
      <HindLeg side="F" p={p} />
      <P n="body" y={-36}>
        <Wing side="F" p={p} boss={boss} />
        <P n="tail1" x={22} y={2}>
          <g transform={`scale(${boss ? 0.55 : 0.7})`}>
            <Limb to="right" w0={21} w1={15} len={13} fill={p.c} shade={p.dk} hi={p.lt} />
            <P n="tail2" x={13}>
              <path d="M3,-7 L9,-15 L12,-5.6Z" fill={p.dk} {...ol2} />
              <Limb to="right" w0={15} w1={10.6} len={13} fill={p.c} shade={p.dk} hi={p.lt} />
              <P n="tail3" x={13}>
                <path d="M3,-4.6 L9,-11 L11,-3.4Z" fill={p.dk} {...ol2} />
                <Limb to="right" w0={10.6} w1={6.6} len={12} fill={p.c} shade={p.dk} hi={p.lt} />
                <P n="tail4" x={12}>
                  {boss ? (
                    <><path d="M-2,-3.4 L8,-4 Q12,-14 24,-17 Q18,-8 26,0 Q18,8 24,13 Q12,12 8,4 L-2,3.4Z" fill={GOLD} {...ol} /><path d="M10,-3 Q14,-11 20,-14 M9,0 H22" stroke="#fff3b8" strokeWidth={1.8} fill="none" strokeLinecap="round" /></>
                  ) : (
                    <><path d="M-2,-3.2 L6,-3.4 Q8,-11 17,-12 Q14,-6 22,0 Q14,6 17,12 Q8,11 6,3.4 L-2,3.2Z" fill={p.dk} {...ol} /><path d="M8,-3.4 Q10,-8 14,-9.4" stroke={p.lt} strokeWidth={1.6} fill="none" strokeLinecap="round" /></>
                  )}
                </P>
              </P>
            </P>
          </g>
        </P>
        {/* back spikes behind the trunk */}
        <path d={boss ? 'M-17,-12 L-13,-27 L-7,-14Z M-7,-13 L-1,-29 L4,-14Z M4,-13 L12,-26 L15,-12Z M14,-11 L22,-20 L23,-7Z' : 'M-13,-13 L-9,-23 L-4,-14Z M-4,-14 L1,-24 L6,-14Z M6,-13 L12,-22 L15,-12Z M15,-11 L21,-17 L22,-7Z'} fill={p.dk} {...ol} />
        <path d="M-29.6,-3 Q-30,-15 -16,-16 Q2,-19 18,-13.4 Q30.6,-9 28.6,4 Q25,14 10,13.6 Q-1,14 -12,17 Q-28,15.4 -29.6,-3Z" fill={p.c} {...ol} />
        <path d="M14,-14.6 Q30.6,-9 28.6,4 Q25,14 10,13.6 Q21,2 14,-14.6Z" fill={p.dk} opacity={0.45} />
        <path d="M-29,0 Q-27.6,14.8 -12,16.4 Q-1,13.6 10,13 Q15,12.8 19,11 Q8,6 -3,7.6 Q-17,7 -22,-9 Q-29,-8 -29,0Z" fill={CREAM} />
        <path d="M-28.6,1.4 Q-24,1.6 -19.6,-1.6 M-27,7.4 Q-21,7 -15.6,3.4 M-22,12.8 Q-15,11.4 -10,6.6 M-12,16 Q-6,13 -3,8 M0,13.6 Q4,11 5,7.8" stroke="#b98f4e" strokeWidth={1.1} fill="none" strokeLinecap="round" />
        <path d="M-18,-12.4 Q-6,-15.6 6,-14" stroke={p.hi} strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.85} />
        <path d="M-12,-10 q2.6,2.4 5.2,0 M-6,-6 q2.6,2.4 5.2,0 M-12,-2.4 q2.6,2.4 5.2,0 M1,-8 q2.6,2.4 5.2,0 M-4,1 q2.6,2.4 5.2,0 M18,-6 q2.6,2.4 5.2,0 M20,2 q2.4,2.2 4.8,0" stroke={p.dk} strokeWidth={1.2} fill="none" strokeLinecap="round" opacity={0.8} />
        <path d="M-29.6,-3 Q-30,-15 -16,-16 Q2,-19 18,-13.4 Q30.6,-9 28.6,4 Q25,14 10,13.6 Q-1,14 -12,17 Q-28,15.4 -29.6,-3Z" fill="none" {...ol} />
        {boss && (
          <>
            <path d="M-31,-9 Q-19,-20 -3,-13 Q-1,0 -5,13 Q-19,18 -31,6Z" fill={GOLD} {...ol} />
            <path d="M-8,-14 Q-3,-13 -3,-12 Q-1,0 -5,13 L-10,14.6 Q-5,1 -8,-14Z" fill="#a8721c" opacity={0.6} />
            <path d="M-27,-7.6 Q-18,-14 -9,-12" stroke="#fff3b8" strokeWidth={1.8} fill="none" strokeLinecap="round" />
            <path d="M-30,-1 Q-25,1 -21,0 M-30,4 Q-18,10 -5,8" stroke="#8a5a14" strokeWidth={1.2} fill="none" />
            <path d="M-16,-7 l5,6 l-5,7 l-5,-7Z" fill="#ff4a2a" {...ol2} /><path d="M-16,-5 l-3,4 l3,1Z" fill="#ffc9b0" />
          </>
        )}
        <Wing side="N" p={p} boss={boss} />
        <P n="neckA" x={-22} y={-5}>
          <path d="M5,-2 L14,-6 L6,-10Z M5,-11 L13,-16 L5,-18Z" fill={p.dk} {...ol2} />
          <Limb to="up" w0={17} w1={13.4} len={16} fill={p.c} shade={p.dk} />
          <path d="M-7.8,1 Q-7.6,-8 -6,-16 L-1.6,-16 Q-3,-7 -2.4,2Z" fill={CREAM} />
          <path d="M-7.4,-3 L-2.6,-2 M-7,-8 L-2.6,-7 M-6.4,-13 L-2,-12" stroke="#b98f4e" strokeWidth={1} strokeLinecap="round" />
          <P n="neckB" y={-16}>
            <path d="M4.4,-1 L12,-6 L4.4,-9Z" fill={p.dk} {...ol2} />
            <Limb to="up" w0={13.4} w1={12} len={12} fill={p.c} shade={p.dk} />
            <path d="M-6.2,1 Q-6.2,-6 -5.6,-12 L-1.4,-12 Q-2.2,-5 -1.8,1Z" fill={CREAM} />
            <path d="M-5.8,-3 L-2,-2 M-5.6,-8 L-1.8,-7" stroke="#b98f4e" strokeWidth={1} strokeLinecap="round" />
            <P n="head" y={-12}>
              <g transform={boss ? 'translate(-1 1) scale(1.2)' : undefined}>
                <path d="M-6,-13 Q1,-23 12,-23 Q19,-23 23,-30 Q24,-19 14,-17 Q5,-16 1,-9Z" fill={shade(BONE, -0.28)} {...ol} />
                <path d="M0,-12 Q8,-20 19,-18.4 Q27,-18 32,-25 Q32,-12.6 21,-11.6 Q11,-11 7,-4Z" fill={BONE} {...ol} />
                <path d="M3.4,-8.4 Q11,-14 21,-13.4 Q28,-14 31,-19 Q30,-12.6 21,-11.6 Q11,-11 7,-4Z" fill="#b59a6a" opacity={0.55} />
                <path d="M6.6,-16 l3.4,5 M12.4,-18.4 l2.2,6.2 M18.4,-18.4 l0.4,6" stroke="#9c8050" strokeWidth={1.2} strokeLinecap="round" />
                {boss && <path d="M9.6,-18 L13.4,-18.8 L15.6,-11.8 L12,-10.8Z" fill={GOLD} {...ol2} />}
              </g>
              <path d="M9,1 Q17,-2 22,2 Q17,5 8,5Z" fill={BONE} {...ol2} />
              <path d="M6,-1 L19,-4 L12,2 L18,6.6 L7,8Z" fill={p.dk} {...ol} />
              {/* inside of the mouth, then the skull over it */}
              <path d="M6,0 L-26,0 L-24,5 L4,9Z" fill="#6a1522" />
              <path d="M9,5 Q14,-7 5,-12 Q-3,-16 -10,-11.6 Q-16,-8.6 -22,-8.8 Q-30,-8 -31,-3 Q-31.6,1.6 -28,3.4 Q-18,2 -9,5.4 Q0,8 9,5Z" fill={p.c} {...ol} />
              <path d="M5,-12 Q14,-7 9,5 Q3,7 -2,6 Q7,-2 5,-12Z" fill={p.dk} opacity={0.45} />
              <path d="M-29.4,-3.6 Q-27,-6.6 -21,-6.8 Q-16,-7 -12,-9" stroke={p.hi} strokeWidth={1.7} fill="none" strokeLinecap="round" opacity={0.9} />
              {boss && <path d="M-25,-8.4 Q-25,-14 -29,-17 Q-20,-17 -18.6,-8.8Z" fill={BONE} {...ol2} />}
              <path d="M1,-6 q2.4,1.8 4.6,0 M2,-1.6 q2.2,1.8 4.4,0" stroke={p.dk} strokeWidth={1.1} fill="none" strokeLinecap="round" />
              <path d="M-27.6,-3.4 q1.6,-1.8 3.2,-0.4" stroke={OUT} strokeWidth={1.7} fill="none" strokeLinecap="round" />
              <path d="M-27.6,3.2 l1,5 l2.6,-5 M-20.6,2.8 l1.2,3.6 l2,-3.2 M-14.6,3.8 l1.2,3.4 l2,-2.8" fill="#fff" {...ol2} />
              <Faces
                normal={
                  <>
                    <path d="M-12,-4.6 Q-6,-9.6 0.4,-5.4 Q-3,0 -8.6,-1.2 Q-11,-2 -12,-4.6Z" fill={ec} {...ol2} />
                    <path d="M-6.6,-7.4 Q-4.4,-4 -6.2,-1.2 Q-8.4,-4 -6.6,-7.4Z" fill={OUT} /><circle cx={-8.6} cy={-4.8} r={0.9} fill="#fff" />
                    <path d="M-14,-6.4 Q-8,-12 3,-9.4" stroke={OUT} strokeWidth={2.8} fill="none" strokeLinecap="round" />
                  </>
                }
                hurt={
                  <>
                    <path d="M-12.4,-9.4 L-1,-11.6" stroke={OUT} strokeWidth={2.6} strokeLinecap="round" />
                    <ellipse cx={-6} cy={-4.6} rx={4} ry={3.8} fill="#fff" {...ol2} />
                    {hurtEyes(-6, -4.6, -6, -4.6, 2.2, 1.5)}
                  </>
                }
              />
              <P n="jaw" x={5} y={4}>
                <path d="M3,-2 Q-10,-2.4 -22,-0.6 Q-12,3 3,3Z" fill="#e2566a" />
                <path d="M-25,0.4 l2.6,-4 l1.6,4 M-18,1 l1.8,-3 l1.6,3" fill="#fff" {...ol2} />
                <path d="M4,0 Q-6,4 -14,1.4 Q-21,0 -26.6,0.2 Q-29,3 -24.6,5.4 Q-15,9.6 -4,9.4 Q5.6,8 4,0Z" fill={p.c} {...ol} />
                <path d="M-24,4.6 Q-14,8.6 -4,8.4 Q0,8 2,6 Q-10,7 -24,4.6Z" fill={CREAM} />
              </P>
            </P>
          </P>
        </P>
      </P>
      <ForeLeg side="N" p={p} />
      <HindLeg side="N" p={p} />
    </P>
  );
}
export const DRAKE_REST = {
  rot: { body: 4, neckA: -12, neckB: -8, head: -6, jaw: -8, wingN: -4, wingNTip: -2, wingF: -10, wingFTip: -6, foreNU: FORE[0], foreNL: FORE[1], foreFU: FORE[0], foreFL: FORE[1], hindNU: HIND[0], hindNL: HIND[1], hindFU: HIND[0], hindFL: HIND[1], tail1: 26, tail2: 8, tail3: -10, tail4: -26 },
};
