/**
 * Specter (Null Stare family). Faces LEFT. A ragged ghost behind a cracked bone mask. Hovers: the tail tip touches the ground,
 * the body floats about 10 units up. Minion about 76 tall. Boss adds a floating bracket crown, a third eye and bone shoulder spikes.
 * Tree: root > tail1 > tail2 > tail3 ; root > body > hood (> crown), armNU > armNL > clawN ; armFU > armFL > clawF
 * Hanging parts (arms, tail): positive angle swings FORWARD (left, towards the hero). hood leans forward with a negative angle.
 */
import { BONE, Faces, GOLD, OUT, P, hurtEyes, ol, ol2, shade, type Pal } from '../util';
import { Limb } from './limb';

const SKULL = '#f6eedb';

function Arm({ side, p }: { side: 'N' | 'F'; p: Pal }) {
  const far = side === 'F';
  const sl = far ? p.md : p.lt;
  const bone = far ? shade(BONE, -0.24) : BONE;
  return (
    <P n={`arm${side}U`} x={far ? 11 : -12} y={-9}>
      <Limb w0={13} w1={12} len={17} fill={sl} shade={far ? p.dk : p.md} hi={far ? undefined : p.hi} belly={0.4} first={far} />
      <P n={`arm${side}L`} y={17}>
        <P n={`claw${side}`} y={14}>
          <g transform="scale(1.5)">
            <path d="M-3.4,-2 Q-9.6,2 -7.6,11.6 Q-4.6,8 -2.4,3.4Z M-1.6,0 Q-5,7 -1.4,14.4 Q1.2,9 1.4,2Z M1.6,0 Q2.6,8 7.4,12 Q7.6,6 4.4,-1.4Z" fill={bone} {...ol2} />
            <path d="M-4,-3 Q0,-5.4 4.4,-3 Q5.4,1.6 2.4,3 Q-0.6,4 -3.4,2.6 Q-5,0 -4,-3Z" fill={bone} {...ol2} />
          </g>
        </P>
        <path d="M-6,0 Q-9.6,8 -9.6,17 L-5.4,13.6 L-3,19 L0.4,14 L3.6,19.4 L5.4,13.6 L9.6,16.6 Q9.4,8 6,0Z" fill={sl} />
        <circle r={5.4} fill={sl} />
        <path d="M0.6,1 Q3,8 1.6,15.4 L3.6,19.4 L5.4,13.6 L9.6,16.6 Q9.4,8 6,0Z" fill={far ? p.dk : p.md} opacity={0.55} />
        {!far && <path d="M-5,2 Q-7.4,7 -7.6,12" stroke={p.hi} strokeWidth={1.5} fill="none" strokeLinecap="round" />}
        <path d="M-6,0 Q-9.6,8 -9.6,17 L-5.4,13.6 L-3,19 L0.4,14 L3.6,19.4 L5.4,13.6 L9.6,16.6 Q9.4,8 6,0" fill="none" {...ol} />
      </P>
    </P>
  );
}

export function Specter({ p, boss, ec }: { p: Pal; boss: boolean; ec: string }) {
  return (
    <P n="root">
      <g transform="scale(0.8)">
        <P n="tail1" x={4} y={-26}>
          <Limb w0={25} w1={16} len={18} fill={p.lt} shade={p.md} hi={p.hi} belly={0.6} />
          <P n="tail2" y={18}>
            <path d="M6,2 Q15,7 14,16 Q9,12 4,12Z" fill={p.md} {...ol2} />
            <Limb w0={16} w1={9.4} len={15} fill={p.lt} shade={p.md} hi={p.hi} />
            <P n="tail3" y={15}>
              <path d="M4.7,0 Q5,8 -1,18 Q-6,14 -4.7,0" fill={p.lt} /><circle r={4.2} fill={p.lt} />
              <path d="M1,1 Q2,9 -1,17 Q4.6,9 4.6,0Z" fill={p.md} opacity={0.6} />
              <path d="M4.7,0 Q5,8 -1,18 Q-6,14 -4.7,0" fill="none" {...ol} />
            </P>
          </P>
        </P>
        <P n="body" y={-52}>
          <Arm side="F" p={p} />
          {boss && <path d="M-13,-14 Q-26,-16 -31,-27 Q-18,-27 -9,-20Z M13,-14 Q26,-16 31,-27 Q18,-27 9,-20Z M15,-6 Q26,-6 33,-13 Q24,-15 15,-12Z" fill={BONE} {...ol} />}
          {/* robe: a torn hem that covers the top of the tail */}
          <path d="M-16,-17 Q-23,2 -20,20 L-13.6,17 L-11,27 L-4,20 L1,32 L8,21 L14,27 L16,16 L21,18 Q22,0 16,-17 Q0,-27 -16,-17Z" fill={p.lt} {...ol} />
          <path d="M8,-21 Q14,-20 16,-17 Q22,0 21,18 L16,16 L14,27 L8,21 L4,27 Q14,4 8,-21Z" fill={p.md} opacity={0.7} />
          <path d="M-6,-4 Q-9,8 -7,18 M1,0 Q1,12 0,24" stroke={p.md} strokeWidth={1.8} fill="none" strokeLinecap="round" />
          <path d="M-16.6,-6 Q-18.6,4 -17.6,13" stroke="#fff" strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.75} />
          <path d="M-13,6 l3,3 M-10,6 l-3,3 M7,2 l3.4,1 M6.6,5 l3.4,1 M9,0.6 l-1,7" stroke={p.dk} strokeWidth={1.2} strokeLinecap="round" />
          {/* collar */}
          <path d="M-17,-15 Q-19,-5 -11,-7 Q-8,0 -2,-5 Q4,1 8,-6 Q15,-3 17,-14 Q0,-8 -17,-15Z" fill={p.dk} {...ol} />
          <Arm side="N" p={p} />
          <P n="hood" x={-2} y={-14}>
            {/* trailing wisps of the hood */}
            <path d="M8,-31 Q22,-38 34,-31 Q27,-29 27,-24 Q35,-23 37,-15 Q28,-17 23,-12 Q27,-5 22,2 Q15,-2 11,4Z" fill={p.lt} {...ol} />
            <path d="M13,-24 Q21,-22 26,-24 Q35,-23 37,-15 Q28,-17 23,-12 Q27,-5 22,2 Q15,-2 11,4Z" fill={p.md} opacity={0.65} />
            <path d="M-20,-12 Q-22,-32 -2,-36 Q18,-37 22,-19 Q23,-2 10,6 Q-4,11 -15,5 Q-20,-2 -20,-12Z" fill={p.lt} {...ol} />
            <path d="M-13,-30 Q-7,-34.6 2,-34.4" stroke="#fff" strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.8} />
            {/* mask */}
            <path d="M-23,-14 Q-23,-29 -7,-30 Q11,-30 13,-16 Q13.6,-9 9,-5 Q10,3 2,7 Q-6,9.6 -13,6.6 Q-18,4 -18,-3 Q-23,-7 -23,-14Z" fill={SKULL} {...ol} />
            <path d="M4,-28.6 Q12,-25 13,-16 Q13.6,-9 9,-5 Q10,3 2,7 Q-1,8 -4,8 Q6,-2 4,-28.6Z" fill={shade(SKULL, -0.24)} opacity={0.75} />
            <path d="M2,-30 L-1,-25 L3,-22 L0.4,-18 M-21.6,-9 L-17.6,-8.6" stroke={OUT} strokeWidth={1.2} fill="none" strokeLinejoin="round" />
            <path d="M-18.6,-22 Q-15.6,-27 -9,-27.6" stroke="#fff" strokeWidth={2} fill="none" strokeLinecap="round" />
            <path d="M-6,-8.4 l1.8,-3.4 l1.8,3.4Z" fill="#1a0f18" />
            <Faces
              normal={
                <>
                  <path d="M-20,-17 Q-12,-20 -7,-12 Q-9,-7 -14.6,-8 Q-20,-10 -20,-17Z M-1,-12 Q4,-20 11,-17 Q11,-9.6 5.6,-8 Q0.6,-7 -1,-12Z" fill="#1a0f18" {...ol2} />
                  <circle cx={-13.4} cy={-12.6} r={5} fill={ec} opacity={0.3} /><circle cx={4.8} cy={-12.6} r={5} fill={ec} opacity={0.3} />
                  <circle cx={-13.4} cy={-12.6} r={2.5} fill={ec} /><circle cx={4.8} cy={-12.6} r={2.5} fill={ec} /><circle cx={-14} cy={-13.2} r={0.9} fill="#fff" /><circle cx={4.2} cy={-13.2} r={0.9} fill="#fff" />
                  <path d="M-15.4,-4 Q-4,-7.6 7,-4.4 Q7,3 -3,5.6 Q-13,4.6 -15.4,-4Z" fill="#1a0f18" {...ol2} />
                  <path d="M-14,-4.4 l2.4,4.4 l2,-5 l2.4,4.2 l2.4,-4.8 l2.4,4.6 l2.2,-4.2 l2.2,3.8 l2,-3.2 M-10.6,3.4 l1.8,-3.2 l2.2,4 l2,-3.4 l2.2,3 l2.2,-3.4 l1,2.2" fill={BONE} stroke={OUT} strokeWidth={0.7} strokeLinejoin="round" />
                </>
              }
              hurt={
                <>
                  <ellipse cx={-13.4} cy={-13} rx={5.6} ry={5.2} fill="#fff" {...ol2} /><ellipse cx={4.6} cy={-13} rx={5.6} ry={5.2} fill="#fff" {...ol2} />
                  {hurtEyes(-13.4, -13, 4.6, -13, 2.9, 1.8)}
                  <path d="M-20,-20.6 L-10,-22.6 M11,-20.6 L2,-22.6" stroke={OUT} strokeWidth={1.8} strokeLinecap="round" />
                  <path d="M-12,-1 Q-4,-7 4,-1.6 Q4,5 -4,5.6 Q-11,5 -12,-1Z" fill="#1a0f18" {...ol2} />
                </>
              }
            />
            {boss && <><path d="M-5,-27 l3.4,4.4 l-3.4,4.6 l-3.4,-4.6Z" fill={ec} {...ol2} /><circle cx={-5} cy={-22.6} r={1.1} fill={OUT} /></>}
            {boss && (
              <P n="crown" y={-31}>
                <path d="M-14,-3 L-21,-11 L-14,-19 M14,-3 L21,-11 L14,-19" stroke={OUT} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M-14,-3 L-21,-11 L-14,-19 M14,-3 L21,-11 L14,-19" stroke={GOLD} strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M-14.6,-5 L-20,-11 M14.6,-17 L18.6,-12.4" stroke="#fff3b8" strokeWidth={1.2} strokeLinecap="round" />
                <path d="M0,-23 L6,-13 L0,-4 L-6,-13Z" fill="#ff4a2a" {...ol} /><path d="M0,-20.6 L-3.6,-13 L0,-11Z" fill="#ffc0a8" />
              </P>
            )}
          </P>
        </P>
      </g>
    </P>
  );
}


export const SPECTER_REST = { rot: { tail1: -35, tail2: -30, tail3: -22, armNU: 28, armNL: 30, armFU: 16, armFL: 34, hood: -4 } };
