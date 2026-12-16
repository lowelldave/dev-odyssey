/**
 * Hydra (Race Condition family). Faces LEFT. Three segmented necks (a, b) each ending in a head with an opening jaw. Minion about 86 tall.
 * Boss adds horn crests on every head, gold neck collars, dorsal spikes and a spiked tail club.
 * Tree: root > body > neck1a > neck1b > head1 > jaw1 ; neck2a.. ; neck3a.. ; tail1 > tail2 ; legNU, legFU
 * Neck parts stand up: negative angle leans FORWARD (left), positive leans back. jaw: negative OPENS (the tip drops).
 * Hanging parts (legs, tail): positive swings forward (left).
 */
import { BONE, Faces, GOLD, OUT, P, hurtEyes, ol, ol2, rimStroke, type Pal } from '../util';

function Head({ n, p, boss, ec, s = 1 }: { n: string; p: Pal; boss: boolean; ec: string; s?: number }) {
  return (
    <P n={`head${n}`} y={-17}>
      <g transform={`scale(${s})`}>
        {boss && <path d="M6,-7 L20,-26 L11,-5 M0,-9 L7,-34 L-3,-8 M-6,-9 L-7,-30 L-13,-7" fill={p.dd} stroke={OUT} strokeWidth={1.1} strokeLinejoin="round" />}
        <path d="M7,5 Q10,-8 -2,-11 Q-14,-12 -28,-4 Q-33,0 -29,4 L-8,6Z" fill={p.c} {...ol} />
        <path d="M-2,-11 Q10,-8 7,5 L0,5 Q4,-4 -2,-11Z" fill={p.dk} opacity={0.4} />
        <path d="M-27,-1 L-12,2" stroke={OUT} strokeWidth={0.8} opacity={0.5} />
        <path d="M-12,-8 Q-6,-11 0,-10" stroke={p.hi} strokeWidth={1.6} fill="none" strokeLinecap="round" opacity={0.7} />
        <circle cx={-26} cy={-2} r={1.2} fill={OUT} />
        <Faces
          normal={
            <>
              <path d="M-12,-9 L-4,-6" stroke={OUT} strokeWidth={2} strokeLinecap="round" />
              <circle cx={-8} cy={-4} r={3} fill={ec} {...ol2} />
              <circle cx={-8.6} cy={-4} r={1.1} fill={OUT} />
            </>
          }
          hurt={
            <>
              <path d="M-13,-7 L-4,-9" stroke={OUT} strokeWidth={2} strokeLinecap="round" />
              <circle cx={-8} cy={-4} r={3.2} fill="#fff" {...ol2} />
              {hurtEyes(-8, -4, -8, -4, 1.9, 1.3)}
            </>
          }
        />
        <path d="M-26,4 l2,4 l2,-4 l2,4 l2,-4 l2,4 l2,-4" fill={BONE} stroke={OUT} strokeWidth={0.7} strokeLinejoin="round" />
        <P n={`jaw${n}`} x={4} y={4}>
          <path d="M3,0 L-24,0 Q-29,3 -24,7 L-3,9 Q4,6 3,0Z" fill={p.md} {...ol} />
          <path d="M-22,0 l2,-4 l2,4 l2,-4 l2,4 l2,-4 l2,4" fill={BONE} stroke={OUT} strokeWidth={0.7} strokeLinejoin="round" />
          <path d="M-18,3 Q-10,6 -2,5" stroke="#d9465a" strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.9} />
        </P>
      </g>
    </P>
  );
}

function Neck({ n, x, p, boss, ec, s, ext = 0 }: { n: string; x: number; p: Pal; boss: boolean; ec: string; s?: number; ext?: number }) {
  return (
    <P n={`neck${n}a`} x={x} y={-9}>
      <rect x={-6.5} y={-21 - ext} width={13} height={27 + ext} rx={6} fill={p.c} {...ol} />
      <rect x={-5} y={-19 - ext} width={3.4} height={22 + ext} rx={1.7} fill={p.lt} opacity={0.65} />
      <path d={`M6,-4 l4,-3 v7 M6,-14 l4,-3 v7`} fill={p.dk} stroke={OUT} strokeWidth={0.8} strokeLinejoin="round" />
      {boss && <rect x={-7.5} y={-6} width={15} height={4} rx={1.5} fill={GOLD} {...ol2} />}
      <P n={`neck${n}b`} y={-18 - ext}>
        <rect x={-5.8} y={-21} width={11.6} height={27} rx={5.5} fill={p.c} {...ol} />
        <rect x={-4.4} y={-19} width={3} height={22} rx={1.5} fill={p.lt} opacity={0.65} />
        <path d="M5.8,-4 l3.6,-3 v6.6" fill={p.dk} stroke={OUT} strokeWidth={0.8} strokeLinejoin="round" />
        <Head n={n} p={p} boss={boss} ec={ec} s={s} />
      </P>
    </P>
  );
}

export function Hydra({ p, boss, ec }: { p: Pal; boss: boolean; ec: string }) {
  return (
    <P n="root">
      <g transform="scale(0.92)">
        <P n="body" y={-34}>
          <P n="tail1" x={22} y={4}>
          <g transform={`scale(${boss ? 0.58 : 0.72})`}>
            <path d="M-6,-6 Q0,-10 14,-6 L26,-2 Q22,4 12,6 Q0,8 -6,6Z" fill={p.c} {...ol} />
            <P n="tail2" x={22} y={0}>
              <path d="M0,-6 Q14,-6 28,-2 Q32,0 28,3 Q14,6 0,6Z" fill={p.md} {...ol} />
              {boss ? <path d="M22,-3 L36,-10 L34,0 L40,6 L28,4Z" fill={GOLD} {...ol} /> : <path d="M26,-1 L36,3 L26,5Z" fill={p.dk} {...ol2} />}
            </P>
          </g>
          </P>
          <P n="legFU" x={14} y={10}>
            <rect x={-6} y={-4} width={12} height={20} rx={5} fill={p.dk} {...ol} />
            <path d="M5,14 L5,22 L-10,22 L-8,18 L-11,17 L-6,15Z" fill={p.dd} {...ol2} />
          </P>
          <ellipse cx={0} cy={0} rx={27} ry={16} fill={p.c} {...ol} />
          <ellipse cx={-2} cy={6} rx={19} ry={7} fill={p.hi} opacity={0.55} />
          <path d="M12,-14 Q26,-6 25,4 Q20,12 8,15 Q16,2 12,-14Z" fill={p.dk} opacity={0.4} />
          <path d="M-16,-12 Q-6,-16 4,-15" stroke={p.hi} strokeWidth={1.6} fill="none" strokeLinecap="round" opacity={0.7} />
          <path d="M14,-14 l3,-7 l3,8 M20,-9 l4,-6 l2,8" fill={p.dk} stroke={OUT} strokeWidth={0.9} strokeLinejoin="round" />
          {boss && rimStroke('M12,-14 Q26,-6 25,4', p.hi, 1.8)}
          {boss && <path d="M-2,-16 l3,-10 l4,10 M6,-16 l3,-9 l3,9" fill={p.dd} stroke={OUT} strokeWidth={1} strokeLinejoin="round" />}
          <P n="legNU" x={-13} y={10}>
            <rect x={-6.5} y={-4} width={13} height={20} rx={5} fill={p.md} {...ol} />
            <path d="M5,14 L5,22 L-11,22 L-9,18 L-12,17 L-6,15Z" fill={p.dk} {...ol2} />
            <path d="M-11,22 l-2,-1 M-8,19 l-2,-1" stroke={BONE} strokeWidth={1.3} strokeLinecap="round" />
          </P>
          <Neck n="3" x={15} p={p} boss={boss} ec={ec} s={0.9} />
          <Neck n="2" x={-2} p={p} boss={boss} ec={ec} s={1} ext={9} />
          <Neck n="1" x={-19} p={p} boss={boss} ec={ec} s={0.95} />
        </P>
      </g>
    </P>
  );
}

export const HYDRA_REST = {
  rot: { neck1a: -74, neck1b: -30, head1: 80, jaw1: -14, neck2a: -12, neck2b: -8, head2: 30, jaw2: -18, neck3a: 30, neck3b: 2, head3: -26, jaw3: -12, tail1: -30, tail2: 10, legNU: 6, legFU: -6 },
};
