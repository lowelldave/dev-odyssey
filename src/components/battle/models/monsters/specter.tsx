/**
 * Specter (Null Stare family). Faces LEFT. Hovers: ground contact is the tail tip, the body floats about 10 units up.
 * Minion about 76 tall. Boss adds a floating bracket crown, a third eye and bone shoulder spikes.
 * Tree: root > tail1 > tail2 > tail3 ; root > body > hood (> crown), armNU > armNL > clawN ; armFU > armFL > clawF
 * Hanging parts (arms, tail): positive angle swings FORWARD (left, towards the hero). hood leans forward with a negative angle.
 */
import { BONE, Faces, GOLD, OUT, P, hurtEyes, ol, ol2, shade, type Pal } from '../util';

const SKULL = '#e9e0cc';

function Claws({ fill }: { fill: string }) {
  return (
    <g transform="scale(1.5)">
      <path d="M-5,0 Q-9,7 -5,13 Q-3,7 -1,1Z" fill={fill} {...ol2} />
      <path d="M-1.5,0 Q-3,8 0,15 Q2,8 1.5,1Z" fill={fill} {...ol2} />
      <path d="M2,0 Q4,7 8,12 Q7,6 5,0Z" fill={fill} {...ol2} />
    </g>
  );
}

function Arm({ side, p }: { side: 'N' | 'F'; p: Pal }) {
  const far = side === 'F';
  const sl = far ? p.md : p.lt;
  return (
    <P n={`arm${side}U`} x={far ? 11 : -12} y={-9}>
      <path d="M-6,-4 Q-9,10 -6,19 L6,19 Q9,8 6,-4Z" fill={sl} {...ol} />
      <P n={`arm${side}L`} y={17}>
        <path d="M-6,-3 Q-8,8 -4,16 L4,16 Q8,8 6,-3Z" fill={sl} {...ol} />
        <path d="M-6,-3 L-4,16 L0,12 L4,16 L6,-3Z" fill={p.md} opacity={0.35} />
        <P n={`claw${side}`} y={14}>
          <Claws fill={far ? shade(BONE, -0.2) : BONE} />
        </P>
      </P>
    </P>
  );
}

export function Specter({ p, boss, ec }: { p: Pal; boss: boolean; ec: string }) {
  return (
    <P n="root">
      <g transform="scale(0.8)">
      <P n="tail1" x={4} y={-26}>
        <path d="M-9,-4 Q-11,10 -4,20 L4,20 Q11,8 9,-4Z" fill={p.lt} opacity={0.92} {...ol} />
        <P n="tail2" y={18}>
          <path d="M-7,-3 Q-8,8 -3,17 L3,17 Q8,8 7,-3Z" fill={p.lt} opacity={0.9} {...ol} />
          <P n="tail3" y={15}>
            <path d="M-5,-3 Q-5,7 0,17 Q5,7 5,-3Z" fill={p.lt} opacity={0.85} {...ol} />
          </P>
        </P>
      </P>
      <P n="body" y={-52}>
        <Arm side="F" p={p} />
        <path d="M-17,-15 Q-21,12 -11,26 L-4,19 L3,31 L11,18 Q21,6 17,-15 Q0,-24 -17,-15Z" fill={p.lt} {...ol} />
        <path d="M7,-19 Q21,-9 17,6 Q13,16 11,18 L3,31 L6,8Z" fill={p.md} opacity={0.45} />
        <path d="M-14,-4 Q-15,6 -11,14" stroke="#fff" strokeWidth={1.6} fill="none" opacity={0.5} strokeLinecap="round" />
        {boss && <path d="M-16,-12 L-26,-22 L-12,-18 M16,-12 L26,-22 L12,-18" fill={BONE} stroke={OUT} strokeWidth={1.2} strokeLinejoin="round" />}
        <P n="hood" x={-2} y={-14}>
          <path d="M-19,-3 Q-25,-24 -6,-32 Q14,-36 20,-18 Q23,-3 10,5 Q-4,9 -19,-3Z" fill={SKULL} {...ol} />
          <path d="M9,-31 Q21,-26 20,-14 Q19,-2 10,5 Q4,0 7,-12Z" fill={shade(SKULL, -0.16)} opacity={0.7} />
          <path d="M-13,-24 Q-9,-29 -2,-30" stroke="#fff" strokeWidth={1.8} fill="none" strokeLinecap="round" opacity={0.8} />
          <path d="M-20,-10 L-27,-14 M-20,-4 L-26,-1" stroke={OUT} strokeWidth={1.1} fill="none" />
          <Faces
            normal={
              <>
                <ellipse cx={-10} cy={-17} rx={4.4} ry={4} fill="#120c10" />
                <ellipse cx={3} cy={-16} rx={4.2} ry={3.8} fill="#120c10" />
                <ellipse cx={-11} cy={-16.5} rx={2} ry={2.6} fill={ec} />
                <ellipse cx={2} cy={-15.5} rx={1.9} ry={2.5} fill={ec} />
                <path d="M-14,-22 L-6,-19.5 M7,-21 L0,-19" stroke={OUT} strokeWidth={1.5} strokeLinecap="round" />
                <path d="M-15,-7 Q-4,-11 9,-8 Q11,3 -3,7 Q-16,3 -15,-7Z" fill="#120c10" {...ol2} />
                <path d="M-13,-8 L-11,-4 L-8,-8.5 L-5,-4.5 L-2,-9 L1,-4.5 L4,-8.5 L7,-5" fill={BONE} stroke={OUT} strokeWidth={0.7} strokeLinejoin="round" />
                <path d="M-9,5 L-6,0.5 L-3,6 L0,1 L3,4" fill="none" stroke={BONE} strokeWidth={1.2} strokeLinejoin="round" />
              </>
            }
            hurt={
              <>
                <ellipse cx={-10} cy={-17} rx={4.4} ry={4} fill="#120c10" />
                <ellipse cx={3} cy={-16} rx={4.2} ry={3.8} fill="#120c10" />
                {hurtEyes(-10, -17, 3, -16, 2.6, 1.6)}
                <path d="M-14,-24 L-7,-21 M8,-23 L1,-20" stroke={OUT} strokeWidth={1.6} strokeLinecap="round" />
                <path d="M-16,-8 Q-4,-6 10,-9 Q13,3 -3,9 Q-17,5 -16,-8Z" fill="#120c10" {...ol2} />
                <path d="M-14,-8 L-12,-3.5 L-9,-7.5 L-6,-3 L-3,-8 L0,-3.5 L3,-8 L6,-5" fill={BONE} stroke={OUT} strokeWidth={0.7} strokeLinejoin="round" />
              </>
            }
          />
          {boss && <ellipse cx={-4} cy={-27} rx={1.6} ry={2.2} fill={ec} />}
          {boss && (
            <P n="crown" y={-31}>
              <path d="M-14,-3 L-20,-9 L-14,-15 M14,-3 L20,-9 L14,-15" stroke={GOLD} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M-14,-3 L-20,-9 L-14,-15 M14,-3 L20,-9 L14,-15" stroke={OUT} strokeWidth={0.7} fill="none" />
              <path d="M0,-18 L4,-11 L0,-4 L-4,-11Z" fill="#ff4a2a" {...ol2} />
            </P>
          )}
        </P>
        <Arm side="N" p={p} />
      </P>
      </g>
    </P>
  );
}

export const SPECTER_REST = { rot: { tail1: -35, tail2: -30, tail3: -22, armNU: 28, armNL: 30, armFU: 16, armFL: 34, hood: -4 } };
