/**
 * Drake (Timeout family), redrawn as a proper dragon. Faces LEFT. Rears up on four legs: head and neck up front, wings folded
 * on the back, tail trailing down behind. Minion about 84 tall. Boss adds a double horn crown, spine spikes, gold chest armour, wing claws and a tail blade.
 * Tree: root > body > neckA > neckB > head > jaw
 *                   > wingN > wingNTip ; wingF > wingFTip
 *                   > foreNU > foreNL ; foreFU > foreFL ; hindNU > hindNL ; hindFU > hindFL
 *                   > tail1 > tail2 > tail3 > tail4
 * Conventions: neck/head stand up: negative leans FORWARD (left). jaw: negative OPENS. Legs hang: positive swings FORWARD (left).
 * Wings: positive swings the arm BACK and down (folds). wingTip: positive folds the tip back along the body.
 * Tail parts point right (+x) at 0: positive bends DOWN, negative curls up.
 */
import { BONE, Faces, GOLD, OUT, P, hurtEyes, ol, ol2, rimStroke, type Pal } from '../util';

function Wing({ side, p, boss }: { side: 'N' | 'F'; p: Pal; boss: boolean }) {
  const far = side === 'F';
  const mem = far ? p.md : p.lt;
  const bone = far ? p.dd : p.dk;
  return (
    <P n={`wing${side}`} x={far ? -2 : 8} y={-12}>
      {/* inner wing: curved arm bone and a scalloped arm membrane */}
      <path d="M1,-19 Q11,-10 25,-4 Q18,-3 16,4 Q9,1 4,5 Q1,-8 1,-19Z" fill={mem} {...ol} />
      <path d="M0,3 Q-5,-9 0.5,-20" stroke={OUT} strokeWidth={6} fill="none" strokeLinecap="round" />
      <path d="M0,3 Q-5,-9 0.5,-20" stroke={bone} strokeWidth={3.4} fill="none" strokeLinecap="round" />
      <P n={`wing${side}Tip`} x={0.5} y={-20}>
        {/* outer wing: curved leading edge, three finger bones, scalloped trailing edge */}
        <path d="M0,0 Q3,-20 18,-29 Q30,-27 39,-21 Q31,-16 40,-7 Q33,-5 33,4 Q23,-1 15,6 Q9,2 3,4Z" fill={mem} {...ol} />
        <path d="M1,-1 Q4,-19 18,-29 M6,-12 L39,-21 M6,-12 L40,-7 M6,-12 L33,4" stroke={bone} strokeWidth={1.5} fill="none" strokeLinecap="round" />
        <circle cx={6} cy={-12} r={2.2} fill={bone} stroke={OUT} strokeWidth={0.7} />
        {boss && <path d="M16,-29 L22,-38 L24,-27Z" fill={BONE} {...ol2} />}
      </P>
    </P>
  );
}

function ForeLeg({ side, p }: { side: 'N' | 'F'; p: Pal }) {
  const far = side === 'F';
  const c = far ? p.dk : p.md;
  return (
    <P n={`fore${side}U`} x={far ? -11 : -19} y={9}>
      <rect x={-5} y={-4} width={10} height={16} rx={4.5} fill={c} {...ol} />
      <P n={`fore${side}L`} y={11}>
        <rect x={-4} y={-3} width={8} height={13} rx={3.5} fill={c} {...ol} />
        <path d="M4,9 L4,13 L-9,13 L-7,10 L-10,9 L-6,7Z" fill={far ? p.dd : p.dk} {...ol2} />
        <path d="M-10,13 l-2,0 M-8,10.5 l-2,-1" stroke={BONE} strokeWidth={1.3} strokeLinecap="round" />
      </P>
    </P>
  );
}

function HindLeg({ side, p }: { side: 'N' | 'F'; p: Pal }) {
  const far = side === 'F';
  const c = far ? p.dk : p.md;
  return (
    <P n={`hind${side}U`} x={far ? 12 : 8} y={9}>
      <ellipse cx={0} cy={5} rx={9} ry={12} fill={c} {...ol} />
      <P n={`hind${side}L`} y={13}>
        <rect x={-4.5} y={-3} width={9} height={15} rx={4} fill={c} {...ol} />
        <path d="M5,10 L5,14 L-12,14 L-10,11 L-13,10 L-8,8Z" fill={far ? p.dd : p.dk} {...ol2} />
        <path d="M-13,14 l-2,0 M-11,11 l-2,-1" stroke={BONE} strokeWidth={1.3} strokeLinecap="round" />
      </P>
    </P>
  );
}

export function Drake({ p, boss, ec }: { p: Pal; boss: boolean; ec: string }) {
  const tailW = [8, 6.5, 5, 3.5];
  return (
    <P n="root">
      <P n="body" y={-37}>
        <Wing side="F" p={p} boss={boss} />
        <ForeLeg side="F" p={p} />
        <HindLeg side="F" p={p} />
        {/* tail */}
        <P n="tail1" x={22} y={2}>
          <g transform={`scale(${boss ? 0.55 : 0.7})`}>
          <path d={`M-4,${-tailW[0]} L14,${-tailW[1]} L14,${tailW[1]} L-4,${tailW[0]}Z`} fill={p.c} {...ol} />
          <P n="tail2" x={13}>
            <path d={`M-2,${-tailW[1]} L14,${-tailW[2]} L14,${tailW[2]} L-2,${tailW[1]}Z`} fill={p.c} {...ol} />
            <P n="tail3" x={13}>
              <path d={`M-2,${-tailW[2]} L13,${-tailW[3]} L13,${tailW[3]} L-2,${tailW[2]}Z`} fill={p.md} {...ol} />
              <P n="tail4" x={12}>
                {boss ? (
                  <path d="M-2,-3.5 L8,-4 L16,-14 L20,0 L16,10 L8,4 L-2,3.5Z" fill={GOLD} {...ol} />
                ) : (
                  <path d="M-2,-3.5 L8,-8 L16,0 L8,8 L-2,3.5Z" fill={p.dk} {...ol} />
                )}
              </P>
            </P>
          </P>
          </g>
        </P>
        <ellipse cx={0} cy={0} rx={29} ry={16} fill={p.c} {...ol} />
        <path d="M-24,6 Q-2,17 24,7 Q26,2 22,0 Q0,9 -24,2Z" fill={p.hi} opacity={0.6} />
        <path d="M-20,9 h8 M-8,11 h8 M4,11 h8 M15,9 h6" stroke={p.lt} strokeWidth={1.2} opacity={0.8} />
        <path d="M10,-15 Q26,-6 25,6 Q20,13 8,16 Q16,0 10,-15Z" fill={p.dk} opacity={0.4} />
        <path d="M-22,-9 Q-10,-16 4,-15" stroke={p.hi} strokeWidth={1.8} fill="none" strokeLinecap="round" opacity={0.7} />
        <path d="M-8,-16 l4,-7 l3,7 M2,-16 l4,-8 l3,8 M12,-14 l4,-7 l2,8" fill={p.dk} stroke={OUT} strokeWidth={0.9} strokeLinejoin="round" />
        {boss && (
          <>
            <path d="M-14,-14 l3,-11 l4,11 M18,-12 l4,-9 l2,10" fill={p.dd} stroke={OUT} strokeWidth={1} strokeLinejoin="round" />
            <path d="M-29,-8 Q-17,-19 -2,-11 L-4,14 Q-18,17 -30,5Z" fill={GOLD} {...ol} />
            <path d="M-22,-8 L-17,-10 M-25,-1 L-8,-3 M-26,5 L-9,7" stroke={OUT} strokeWidth={0.9} opacity={0.6} />
            <path d="M-17,-9 L-12,5" stroke="#fff" strokeWidth={1.6} opacity={0.5} strokeLinecap="round" />
            <circle cx={-15} cy={0} r={3.4} fill="#ff4a2a" stroke={OUT} strokeWidth={0.8} />
            <circle cx={-16} cy={-1} r={1} fill="#ffd0a0" />
            {rimStroke('M10,-15 Q26,-6 25,6', p.hi, 1.8)}
          </>
        )}
        <ForeLeg side="N" p={p} />
        <Wing side="N" p={p} boss={boss} />
        {/* neck and head */}
        <P n="neckA" x={-22} y={-5}>
          <rect x={-7} y={-18} width={14} height={22} rx={6} fill={p.c} {...ol} />
          <path d="M-6,-1 L-5,-16" stroke={p.lt} strokeWidth={3} strokeLinecap="round" opacity={0.7} />
          <path d="M6,-6 l5,-3 l-1,7 M5,-14 l5,-4 l-1,7" fill={p.dk} stroke={OUT} strokeWidth={0.8} strokeLinejoin="round" />
          <P n="neckB" y={-16}>
            <rect x={-6} y={-15} width={12} height={20} rx={5.5} fill={p.c} {...ol} />
            <path d="M-5,1 L-4,-12" stroke={p.lt} strokeWidth={3} strokeLinecap="round" opacity={0.7} />
            <path d="M5,-5 l5,-3 l-1,7" fill={p.dk} stroke={OUT} strokeWidth={0.8} strokeLinejoin="round" />
            <P n="head" y={-12}>
              {boss && <path d="M7,-6 Q16,-34 38,-34 Q27,-24 15,-2Z" fill={p.dd} {...ol} />}
              {boss && <path d="M-2,-12 Q-6,-30 -18,-33 Q-12,-22 -8,-10Z" fill={p.dd} {...ol} />}
              <path d="M5,-9 Q16,-22 29,-18 Q18,-13 11,-2Z" fill={BONE} {...ol} />
              <path d="M9,3 Q12,-9 0,-12 Q-12,-13 -26,-4 Q-31,0 -27,4 L-6,7Z" fill={p.c} {...ol} />
              <path d="M0,-12 Q12,-9 9,3 L2,5 Q6,-4 0,-12Z" fill={p.dk} opacity={0.4} />
              <path d="M-10,-9 L-2,-6" stroke={OUT} strokeWidth={2.2} strokeLinecap="round" />
              <path d="M-8,-12 Q-2,-14 3,-12" stroke={p.hi} strokeWidth={1.4} fill="none" strokeLinecap="round" opacity={0.8} />
              <Faces
                normal={
                  <>
                    <ellipse cx={-6} cy={-4.4} rx={3} ry={3.4} fill={ec} {...ol2} />
                    <ellipse cx={-6.5} cy={-4.4} rx={0.9} ry={2.6} fill={OUT} />
                  </>
                }
                hurt={
                  <>
                    <path d="M-11,-11 L-2,-8" stroke={OUT} strokeWidth={2.2} strokeLinecap="round" />
                    <ellipse cx={-6} cy={-4.4} rx={3.2} ry={3.5} fill="#fff" {...ol2} />
                    {hurtEyes(-6, -4.4, -6, -4.4, 2, 1.3)}
                  </>
                }
              />
              <circle cx={-25} cy={-1.5} r={1.4} fill={OUT} />
              <path d="M-24,4 l2,3.6 l2,-3.6 l2,3.6 l2,-3.6 l2,3.6" fill={BONE} stroke={OUT} strokeWidth={0.7} strokeLinejoin="round" />
              <P n="jaw" x={5} y={4}>
                <path d="M4,-1 L-22,-1 Q-27,2 -22,6 L-3,9 Q5,6 4,-1Z" fill={p.md} {...ol} />
                <path d="M-20,-1 l2,-3.4 l2,3.4 l2,-3.4 l2,3.4 l2,-3.4 l2,3.4" fill={BONE} stroke={OUT} strokeWidth={0.7} strokeLinejoin="round" />
                <path d="M-18,3 Q-10,6 -2,5" stroke="#ff7a3a" strokeWidth={2} fill="none" strokeLinecap="round" />
              </P>
            </P>
          </P>
        </P>
        <HindLeg side="N" p={p} />
      </P>
    </P>
  );
}

export const DRAKE_REST = {
  rot: { body: 12, neckA: -20, neckB: -8, head: -6, jaw: -8, wingN: -4, wingNTip: -2, wingF: -10, wingFTip: -6, foreNU: -8, foreNL: 12, foreFU: 6, foreFL: 8, hindNU: -22, hindNL: 24, hindFU: -10, hindFL: 14, tail1: 22, tail2: 14, tail3: 4, tail4: -16 },
};
