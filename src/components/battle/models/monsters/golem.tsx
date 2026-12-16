/**
 * Golem (Merge Conflict family). Faces LEFT. Stone body with a glowing "<< >>" chest rune. Minion about 86 tall.
 * Boss adds a spiked stone crown with a gold band, iron shoulder pauldrons and magma cracks.
 * Tree: root > legNU > footN ; legFU > footF ; torso > head ; armNU > armNL > fistN ; armFU > armFL > fistF
 * Hanging parts: positive angle swings FORWARD (left). The head leans forward with a negative angle.
 */
import { Faces, GOLD, OUT, P, hurtEyes, ol, ol2, rimStroke, shade, type Pal } from '../util';

const EMBER = '#ff5a2a';

function Arm({ side, p, boss }: { side: 'N' | 'F'; p: Pal; boss: boolean }) {
  const far = side === 'F';
  const c = far ? p.md : p.c;
  const d = far ? p.dk : p.md;
  return (
    <P n={`arm${side}U`} x={far ? 25 : -25} y={-30}>
      <rect x={-8.5} y={-9} width={17} height={30} rx={5} fill={c} {...ol} />
      <path d="M-8.5,10 H8.5" stroke={d} strokeWidth={1.2} />
      {!far && <rect x={-7} y={-8} width={4} height={14} rx={2} fill={p.hi} opacity={0.35} />}
      {boss ? (
        <path d="M-11,-8 Q-12,-16 0,-16 Q12,-16 11,-8 L9,0 H-9Z" fill={far ? '#6b6258' : '#8a8076'} {...ol} />
      ) : (
        <ellipse cx={0} cy={-8} rx={7} ry={2.5} fill="#5f9a4a" opacity={far ? 0.6 : 1} />
      )}
      {boss && <path d="M-4,-15 L0,-24 L4,-15Z" fill="#8a8076" {...ol2} />}
      <P n={`arm${side}L`} y={19}>
        <rect x={-8} y={-5} width={16} height={26} rx={4.5} fill={c} {...ol} />
        {!far && <rect x={-6.5} y={-4} width={3.4} height={12} rx={1.7} fill={p.hi} opacity={0.3} />}
        <rect x={-8} y={7} width={16} height={3.2} fill={GOLD} opacity={boss ? 1 : 0} />
        <P n={`fist${side}`} y={21}>
          <g transform="translate(0 5.5) scale(1.35) translate(0 -5.5)">
          <rect x={-10} y={-4} width={20} height={19} rx={5} fill={far ? p.dk : p.md} {...ol} />
          <path d="M-5,-1 V12 M2,-1 V12" stroke={p.dd} strokeWidth={1} opacity={0.7} />
          <rect x={-8} y={-2} width={6} height={3} rx={1.5} fill={p.hi} opacity={0.35} />
          </g>
        </P>
      </P>
    </P>
  );
}

function Leg({ side, p }: { side: 'N' | 'F'; p: Pal }) {
  const far = side === 'F';
  return (
    <P n={`leg${side}U`} x={far ? 11 : -12} y={-31}>
      <rect x={-9} y={-6} width={18} height={26} rx={5} fill={far ? p.dk : p.md} {...ol} />
      <P n={`foot${side}`} y={17}>
        <rect x={-15} y={-2} width={28} height={16} rx={4} fill={far ? p.dd : p.dk} {...ol} />
        <path d="M-9,2 V12" stroke={p.dd} strokeWidth={1.1} opacity={0.8} />
        <rect x={-13} y={-1} width={8} height={3} rx={1.5} fill={p.hi} opacity={far ? 0.15 : 0.3} />
      </P>
    </P>
  );
}

export function Golem({ p, boss, ec }: { p: Pal; boss: boolean; ec: string }) {
  return (
    <P n="root">
      <g transform="scale(0.92)">
        <Leg side="F" p={p} />
        <Leg side="N" p={p} />
        <P n="torso" y={-31}>
          <Arm side="F" p={p} boss={boss} />
          <path d="M-21,8 L-26,-24 Q-27,-38 -12,-40 L13,-40 Q27,-38 26,-24 L21,8Z" fill={p.c} {...ol} />
          <path d="M8,-40 L13,-40 Q27,-38 26,-24 L21,8 L8,8Z" fill={p.dk} opacity={0.4} />
          <rect x={-21} y={-3} width={42} height={5} fill={p.dk} opacity={0.5} />
          <path d="M-22,-16 H24 M-8,-39 V-30 M10,-30 V-16" stroke={p.dd} strokeWidth={1} opacity={0.55} fill="none" />
          <path d="M-25,-34 Q-24,-39 -14,-39" stroke="rgba(255,255,255,0.45)" strokeWidth={1.6} fill="none" strokeLinecap="round" />
          <ellipse cx={-17} cy={-38} rx={6} ry={2.4} fill="#5f9a4a" />
          {boss && rimStroke('M13,-40 Q27,-38 26,-24 L21,8', p.hi, 1.8)}
          {/* chest rune: the merge conflict */}
          <rect x={-14} y={-30} width={28} height={20} rx={4} fill={p.dd} stroke={OUT} strokeWidth={1} />
          <path d="M-5,-26 L-10,-20 L-5,-14 M5,-26 L10,-20 L5,-14" stroke={EMBER} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M-1,-27 L1.5,-22 L-1.5,-18 L0.5,-13" stroke="#ffd34d" strokeWidth={1.2} fill="none" />
          {boss && <path d="M-20,-6 L-17,2 M18,-10 L22,-2 M-22,-24 L-18,-30" stroke={EMBER} strokeWidth={1.6} strokeLinecap="round" />}
          <P n="head" x={-4} y={-38}>
            {boss && <path d="M-17,-24 L-21,-42 L-12,-30 L-5,-47 L2,-30 L10,-44 L13,-24Z" fill={shade(p.c, 0.15)} {...ol} />}
            <rect x={-22} y={-31} width={38} height={33} rx={7} fill={p.lt} {...ol} />
            <path d="M5,-31 H9 Q16,-31 16,-24 V-5 Q16,2 9,2 H5Z" fill={p.c} opacity={0.5} />
            <path d="M-21,-30 Q-18,-31 -12,-31" stroke="rgba(255,255,255,0.5)" strokeWidth={1.6} fill="none" strokeLinecap="round" />
            {/* brow: one heavy slab per side, slanting down towards the nose */}
            <path d="M-21,-25 L-3,-18 L-3,-12.5 L-21,-19.5Z" fill={p.dd} {...ol2} />
            <path d="M0,-18 L13,-24 L13,-18.5 L0,-12.5Z" fill={p.dd} {...ol2} />
            <Faces
              normal={
                <>
                  <rect x={-19} y={-12} width={13} height={7} rx={1.5} fill={ec} {...ol2} />
                  <rect x={1.5} y={-11} width={10.5} height={6} rx={1.5} fill={ec} {...ol2} />
                  <rect x={-17.5} y={-10.8} width={4} height={2.2} rx={1} fill="#fff" opacity={0.85} />
                  <rect x={3} y={-9.8} width={3.4} height={2} rx={1} fill="#fff" opacity={0.85} />
                </>
              }
              hurt={
                <>
                  <rect x={-19} y={-12} width={13} height={7} rx={1.5} fill={ec} {...ol2} />
                  <rect x={1.5} y={-11} width={10.5} height={6} rx={1.5} fill={ec} {...ol2} />
                  {hurtEyes(-12.5, -8.5, 6.7, -8, 2.4, 1.6)}
                  <path d="M-21,-27 L-3,-20 M0,-20 L13,-26" stroke={OUT} strokeWidth={1.4} />
                </>
              }
            />
            <path d="M-2.5,-10 V-3" stroke={p.dd} strokeWidth={1.4} strokeLinecap="round" />
            <rect x={-18} y={-5.5} width={31} height={6.5} rx={1.5} fill={p.dd} {...ol2} />
            <path d="M-12,-5.5 V1 M-6,-5.5 V1 M0,-5.5 V1 M6,-5.5 V1" stroke={p.lt} strokeWidth={1.6} />
            <ellipse cx={-4} cy={-31} rx={8} ry={2.4} fill="#5f9a4a" />
            {boss && rimStroke('M0,-31 H9 Q16,-31 16,-24 V-5', p.hi, 1.8)}
            {boss && <rect x={-22} y={-30} width={38} height={4.4} fill={GOLD} stroke={OUT} strokeWidth={0.9} />}
          </P>
          <Arm side="N" p={p} boss={boss} />
        </P>
      </g>
    </P>
  );
}

export const GOLEM_REST = { rot: { armNU: 8, armNL: 14, armFU: -6, armFL: 12, head: -2 } };
