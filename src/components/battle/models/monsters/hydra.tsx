/**
 * Hydra (Race Condition family). Faces LEFT. Three scaled necks (a, b) each ending in a crested head with an opening jaw. Minion about 86 tall.
 * Boss adds horns on every head, gold neck collars, back spikes and a spiked tail club.
 * Tree: root > body > neck1a > neck1b > head1 > jaw1 ; neck2a.. ; neck3a.. ; tail1 > tail2 ; legNU, legFU
 * Neck parts stand up: negative angle leans FORWARD (left), positive leans back. jaw: negative OPENS (the tip drops).
 * Hanging parts (legs, tail): positive swings forward (left).
 */
import { BONE, Faces, GOLD, OUT, P, hurtEyes, ol, ol2, type Pal } from '../util';
import { Limb, claws } from './limb';

const CREAM = '#eef0b4';
const CREAM_LINE = '#a8a860';

function Head({ n, p, boss, ec, s = 1 }: { n: string; p: Pal; boss: boolean; ec: string; s?: number }) {
  const fin = n === '3' ? p.dd : p.dk;
  return (
    <P n={`head${n}`} y={-17}>
      <g transform={`scale(${s})`}>
        {/* fin, and the boss's horns */}
        {boss && <path d="M-4,-8 Q-2,-24 10,-31 Q8,-19 5,-7Z M4,-7 Q12,-18 25,-20 Q18,-10 10,-2Z" fill={BONE} {...ol} />}
        <path d="M-7,-9 Q-2,-19 8,-20 Q7,-15 13,-14 Q11,-9 17,-6 Q12,-3 15,2 Q11,4 7,6Z" fill={fin} {...ol} />
        <path d="M0,-10 L7,-18 M4,-7 L12,-13 M6,-3 L15,-5" stroke={p.lt} strokeWidth={1.3} strokeLinecap="round" opacity={0.85} />
        <path d="M5,0 L-25,0 L-23,5 L3,8Z" fill="#6a1522" />
        <path d="M8,5 Q12,-6 3,-10.6 Q-5,-14 -12,-10 Q-18,-7 -23,-7.4 Q-31,-7 -31.6,-2 Q-32,2 -28,3.6 Q-18,2.2 -9,5.2 Q0,8 8,5Z" fill={p.c} {...ol} />
        <path d="M3,-10.6 Q12,-6 8,5 Q3,7 -2,6 Q6,-1 3,-10.6Z" fill={p.dk} opacity={0.45} />
        <path d="M-29.6,-3 Q-27,-5.6 -21,-5.6 Q-16,-6 -12,-8" stroke={p.hi} strokeWidth={1.7} fill="none" strokeLinecap="round" opacity={0.9} />
        <path d="M-28,-2.6 q1.6,-1.6 3,-0.2" stroke={OUT} strokeWidth={1.6} fill="none" strokeLinecap="round" />
        <path d="M-27.6,3.4 l0.8,5.2 l2.8,-5 M-20,3 l1.2,3.6 l2,-3.2 M-13.6,4 l1.2,3.2 l2,-2.6" fill="#fff" {...ol2} />
        <Faces
          normal={
            <>
              <path d="M-13,-3.8 Q-7.6,-9 -1.4,-5 Q-4,0.6 -9.6,-0.4 Q-12,-1.4 -13,-3.8Z" fill={ec} {...ol2} />
              <path d="M-7.6,-6.8 Q-5.6,-3.4 -7.2,-0.6 Q-9.4,-3.4 -7.6,-6.8Z" fill={OUT} /><circle cx={-9.6} cy={-4.2} r={0.8} fill="#fff" />
              <path d="M-15,-5.8 Q-9,-11 1,-8.6" stroke={OUT} strokeWidth={2.6} fill="none" strokeLinecap="round" />
            </>
          }
          hurt={
            <>
              <path d="M-13.4,-8.6 L-2.4,-10.4" stroke={OUT} strokeWidth={2.4} strokeLinecap="round" />
              <ellipse cx={-7.4} cy={-3.8} rx={3.8} ry={3.6} fill="#fff" {...ol2} />
              {hurtEyes(-7.4, -3.8, -7.4, -3.8, 2.1, 1.4)}
            </>
          }
        />
        <P n={`jaw${n}`} x={4} y={4}>
          <path d="M3,-2 Q-10,-2.4 -20,-0.6 Q-11,3 3,3Z" fill="#e2566a" />
          <path d="M-24,0.4 l2.6,-3.8 l1.4,3.8 M-17,1 l1.8,-3 l1.6,3" fill="#fff" {...ol2} />
          <path d="M4,0 Q-6,4 -13,1.4 Q-20,0 -25.6,0.2 Q-28,3 -23.6,5.2 Q-14,9 -4,9 Q5,7.6 4,0Z" fill={p.c} {...ol} />
          <path d="M-23,4.6 Q-13,8 -4,8 Q0,7.6 2,5.6 Q-10,6.8 -23,4.6Z" fill={CREAM} />
        </P>
      </g>
    </P>
  );
}

function Neck({ n, x, p, boss, ec, s, ext = 0 }: { n: string; x: number; p: Pal; boss: boolean; ec: string; s?: number; ext?: number }) {
  const len = 18 + ext;
  const back = n === '3';
  const c = back ? p.md : p.c;
  const pp = back ? { ...p, c } : p;
  let bands = '';
  for (let y = 3; y < len; y += 5) bands += `M-6.8,${-y} Q-4,${-y + 2} -1.8,${-y + 1}`;
  return (
    <P n={`neck${n}a`} x={x} y={-9}>
      <path d={`M5,-2 L13,-6 L5.6,-10Z M5.4,-11 L12.6,-15 L5,-19Z`} fill={p.dk} {...ol2} />
      <Limb to="up" w0={17} w1={13} len={len} fill={c} shade={p.dk} belly={-0.6} />
      <path d={`M-7.8,1 Q-7,${-len / 2} -5.8,${-len} L-1.8,${-len} Q-2.6,${-len / 2} -2.4,2Z`} fill={CREAM} />
      <path d={bands} stroke={CREAM_LINE} strokeWidth={1.1} fill="none" strokeLinecap="round" />
      {boss && <><path d="M-9,-3 Q0,1.6 9,-3 V-8 Q0,-4 -9,-8Z" fill={GOLD} {...ol} /><path d="M-6.6,-5 Q0,-2 5,-4" stroke="#fff3b8" strokeWidth={1.2} fill="none" strokeLinecap="round" /></>}
      <P n={`neck${n}b`} y={-18 - ext}>
        <path d="M4.6,-1 L11.6,-5 L4.6,-9Z M4.4,-10 L10.6,-14 L4,-17Z" fill={p.dk} {...ol2} />
        <Limb to="up" w0={13} w1={12} len={17} fill={c} shade={p.dk} />
        <path d="M-5.8,1 Q-5.8,-8 -5.4,-17 L-1.6,-17 Q-2,-8 -1.8,1Z" fill={CREAM} />
        <path d="M-5.6,-3 Q-3.6,-1.4 -2,-2 M-5.4,-8 Q-3.6,-6.4 -2,-7 M-5.2,-13 Q-3.6,-11.4 -1.8,-12" stroke={CREAM_LINE} strokeWidth={1.1} fill="none" strokeLinecap="round" />
        <Head n={n} p={pp} boss={boss} ec={ec} s={s} />
      </P>
    </P>
  );
}

export function Hydra({ p, boss, ec }: { p: Pal; boss: boolean; ec: string }) {
  const leg = (far: boolean) => (
    <>
      <path d="M-9,-8 Q0,-15 8,-8 Q11,4 7,14 H-7 Q-11,4 -9,-8Z" fill={far ? p.dk : p.c} /><path d="M-9.4,-3 Q-10.6,5 -7,14 H7 Q10.6,5 8.8,-3" fill="none" {...ol} />
      <path d="M2,-8 Q6,-7 8.6,-4 Q11,4 7,14 H1 Q5,4 1,-8Z" fill={far ? p.dd : p.dk} opacity={0.5} />
      <path d="M7,11 Q10,20 7,22.6 H-11 Q-15,21.6 -12,17.6 Q-8,16 -7,11 Q0,14 7,11Z" fill={far ? p.dk : p.md} {...ol} />
      {!far && <path d="M-5,-1 q2.4,2.2 4.8,0 M-1,4 q2.4,2.2 4.8,0 M-6,7 q2.4,2.2 4.8,0" stroke={p.dk} strokeWidth={1.1} fill="none" strokeLinecap="round" />}
      {claws([-11, -6, -1], 22.6, BONE, 3.4)}
    </>
  );
  return (
    <P n="root">
      <g transform="scale(0.92)">
        <P n="body" y={-34}>
          <P n="tail1" x={22} y={4}>
            <g transform={`scale(${boss ? 0.58 : 0.72})`}>
              <Limb to="right" w0={25} w1={14} len={22} fill={p.c} shade={p.dk} hi={p.lt} />
              <path d="M6,-9 L14,-18 L17,-7Z" fill={p.dk} {...ol2} />
              <P n="tail2" x={22} y={0}>
                <Limb to="right" w0={14} w1={5} len={26} fill={p.c} shade={p.dk} hi={p.lt} />
                <path d="M4,-6 L12,-14 L15,-4.6Z" fill={p.dk} {...ol2} />
                {boss ? <><path d="M22,-5 L26,-15 L31,-8 L40,-12 L37,-2 L45,3 L35,6 L33,15 L26,8 L20,6Z" fill={GOLD} {...ol} /><path d="M26,-5 L30,-2 L37,-7" stroke="#fff3b8" strokeWidth={1.8} fill="none" strokeLinecap="round" /></> : <path d="M24,-4 Q34,-9 40,-4 Q36,0 41,5 Q33,8 24,4Z" fill={p.dk} {...ol} />}
              </P>
            </g>
          </P>
          <P n="legFU" x={14} y={10}>{leg(true)}</P>
          <path d={boss ? 'M-6,-13 L0,-30 L6,-13Z M5,-13 L13,-27 L16,-10Z M15,-10 L24,-19 L25,-4Z' : 'M6,-13 L13,-24 L16,-10Z M15,-10 L23,-17 L24,-4Z'} fill={p.dk} {...ol} />
          <path d="M-28,-2 Q-27,-16 -10,-17 Q12,-19 23,-10 Q31,-1 25,9 Q17,18 0,18 Q-25,17 -28,-2Z" fill={p.c} {...ol} />
          <path d="M14,-15 Q31,-6 25,9 Q19,17 6,17.6 Q21,4 14,-15Z" fill={p.dk} opacity={0.45} />
          <path d="M-27.4,1 Q-23,16 -4,17.4 Q8,17.6 16,14 Q2,12 -8,4 Q-16,-3 -20,-12 Q-28,-8 -27.4,1Z" fill={CREAM} />
          <path d="M-27,3 Q-21,3 -17,-3 M-23,10 Q-15,9 -10.4,2.6 M-14,15.4 Q-6,13 -3,8 M-3,17.4 Q3,15 5,11.4" stroke={CREAM_LINE} strokeWidth={1.2} fill="none" strokeLinecap="round" />
          <path d="M-8,-11 q2.6,2.4 5.2,0 M4,-10 q2.6,2.4 5.2,0 M-2,-6 q2.6,2.4 5.2,0 M10,-5 q2.6,2.4 5.2,0 M4,-1 q2.6,2.4 5.2,0 M-3,3 q2.6,2.4 5.2,0 M16,0 q2.6,2.4 5.2,0 M9,5 q2.6,2.4 5.2,0" stroke={p.dk} strokeWidth={1.2} fill="none" strokeLinecap="round" opacity={0.8} />
          <path d="M-28,-2 Q-27,-16 -10,-17 Q12,-19 23,-10 Q31,-1 25,9 Q17,18 0,18 Q-25,17 -28,-2Z" fill="none" {...ol} />
          <P n="legNU" x={-13} y={10}>{leg(false)}</P>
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
