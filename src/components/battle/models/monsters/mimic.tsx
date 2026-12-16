/**
 * Mimic (Pop-up Ambush family). Faces LEFT: the mouth opens towards the hero. Minion about 75 tall with the lid half open.
 * Boss adds a spiked gold crown, gems, a bigger fanged jaw and a lure lock with a green check ("false green").
 * Tree: root > body > lid, tongue ; legNU > footN ; legFU > footF
 * lid: positive angle OPENS (the front edge rises). tongue: positive lifts the tip. Legs: positive swings forward (left).
 */
import { BONE, Faces, GOLD, OUT, P, hurtEyes, ol, ol2, rimStroke, shade, type Pal } from '../util';

const WOOD = '#8a5a30';

function Leg({ side, p }: { side: 'N' | 'F'; p: Pal }) {
  const far = side === 'F';
  return (
    <P n={`leg${side}U`} x={far ? 17 : -19} y={-12}>
      <rect x={-5} y={-3} width={10} height={14} rx={4} fill={far ? shade(WOOD, -0.35) : shade(WOOD, -0.15)} {...ol} />
      <P n={`foot${side}`} y={9}>
        <path d="M5,-2 L5,4 L-12,4 L-10,1 L-13,0 L-9,-1 L-5,-2Z" fill={far ? p.dk : p.md} {...ol} />
        <path d="M-12,4 l-2,-1 M-9,1 l-2,-1" stroke={BONE} strokeWidth={1.4} strokeLinecap="round" />
      </P>
    </P>
  );
}

export function Mimic({ p, boss, ec }: { p: Pal; boss: boolean; ec: string }) {
  const wood = boss ? shade(WOOD, -0.1) : WOOD;
  return (
    <P n="root">
      <g transform="scale(0.98)">
        <Leg side="F" p={p} />
        <Leg side="N" p={p} />
        <P n="body" y={-12}>
          {/* inside, front, bands */}
          <path d="M-27,-26 L-19,-35 L24,-35 L28,-26Z" fill="#3a0f14" {...ol} />
          <rect x={-28} y={-27} width={56} height={27} rx={2} fill={wood} {...ol} />
          <rect x={-28} y={-27} width={56} height={7} fill={p.c} stroke={OUT} strokeWidth={1} />
          <path d="M-28,-10 H28" stroke={p.c} strokeWidth={4} />
          <path d="M-28,-10 H28 M-14,-20 V0 M14,-20 V0" stroke={OUT} strokeWidth={0.8} opacity={0.5} />
          <path d="M14,-27 H28 V0 H14Z" fill="#000" opacity={0.18} />
          <path d="M-26,-18 V-3" stroke="rgba(255,255,255,0.3)" strokeWidth={1.6} strokeLinecap="round" />
          <rect x={-5} y={-21} width={10} height={13} rx={2} fill={GOLD} {...ol} />
          <circle cx={0} cy={-16} r={1.8} fill={OUT} />
          {boss && <path d="M-3.5,-15 L-1,-12 L4,-19" stroke="#47d16a" strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
          <circle cx={-23} cy={-14} r={1.2} fill={GOLD} /><circle cx={23} cy={-14} r={1.2} fill={GOLD} />
          <P n="tongue" x={4} y={-30}>
            <path d="M2,-3 Q-14,-8 -28,2 Q-35,9 -28,12 Q-16,6 2,4Z" fill="#d9465a" {...ol} />
            <path d="M-4,0 Q-16,-1 -26,6" stroke="#a02a40" strokeWidth={1.4} fill="none" strokeLinecap="round" />
          </P>
          <path d={`M-25,-27 l3.4,-7 l3.4,7 l3.4,-7 l3.4,7 l3.4,-7 l3.4,7 l3.4,-7 l3.4,7 ${boss ? 'l3.4,-9 l3.4,9' : ''}`} fill={BONE} stroke={OUT} strokeWidth={0.8} strokeLinejoin="round" />
          <P n="lid" x={26} y={-27}>
            <path d="M3,0 L-54,0 L-54,-5 Q-52,-29 -26,-30 Q2,-30 5,-5Z" fill={shade(wood, 0.12)} {...ol} />
            <path d="M-54,-3 H5" stroke={p.c} strokeWidth={5} />
            <path d="M-40,-4 Q-38,-26 -30,-29 M-12,-4 Q-10,-24 -4,-29" stroke={p.c} strokeWidth={4.4} fill="none" />
            <path d="M-40,-4 Q-38,-26 -30,-29 M-12,-4 Q-10,-24 -4,-29" stroke={OUT} strokeWidth={0.7} fill="none" opacity={0.6} />
            <path d="M-46,-22 Q-38,-28 -28,-28" stroke="rgba(255,255,255,0.4)" strokeWidth={1.6} fill="none" strokeLinecap="round" />
            <path d="M-52,0 l3.6,8 l3.6,-8 l3.6,8 l3.6,-8 l3.6,8 l3.6,-8 l3.6,8 l3.6,-8 l3.6,8 l3.6,-8 l3.6,8 l3.6,-8" fill={BONE} stroke={OUT} strokeWidth={0.8} strokeLinejoin="round" />
            <Faces
              normal={
                <>
                  <path d="M-47,-16 L-37,-13 M-17,-14 L-27,-12" stroke={OUT} strokeWidth={2.2} strokeLinecap="round" />
                  <ellipse cx={-42} cy={-11} rx={4.4} ry={3.6} fill={ec} {...ol2} />
                  <ellipse cx={-22} cy={-10} rx={4.2} ry={3.4} fill={ec} {...ol2} />
                  <circle cx={-43.2} cy={-11} r={1.4} fill={OUT} /><circle cx={-23} cy={-10} r={1.3} fill={OUT} />
                </>
              }
              hurt={
                <>
                  <path d="M-48,-14 L-37,-17 M-17,-16 L-27,-18" stroke={OUT} strokeWidth={2.2} strokeLinecap="round" />
                  <ellipse cx={-42} cy={-11} rx={4.6} ry={3.8} fill="#fff" {...ol2} />
                  <ellipse cx={-22} cy={-10} rx={4.4} ry={3.6} fill="#fff" {...ol2} />
                  {hurtEyes(-42, -11, -22, -10, 2.3, 1.4)}
                </>
              }
            />
            {boss && rimStroke('M-26,-30 Q2,-30 5,-5', p.hi, 1.8)}
            {boss && (
              <>
                <path d="M-48,-26 L-50,-37 L-41,-29 L-32,-41 L-24,-29 L-14,-40 L-8,-27 L-2,-35 L2,-24Z" fill={GOLD} {...ol} />
                <circle cx={-32} cy={-35} r={2.2} fill="#ff4a2a" stroke={OUT} strokeWidth={0.6} />
                <circle cx={-14} cy={-35} r={1.8} fill="#47d16a" stroke={OUT} strokeWidth={0.6} />
                <circle cx={-50} cy={-31} r={1.6} fill="#7fd8ff" stroke={OUT} strokeWidth={0.6} />
              </>
            )}
          </P>
        </P>
      </g>
    </P>
  );
}

export const MIMIC_REST = { rot: { lid: 24, tongue: -6, legNU: 4, legFU: -4 } };
