import type { ReactNode } from 'react';
import type { Family } from '../data/monsters';
import { BONE, BOSS_EYE, EYE, GOLD, OUT, fit, pal } from './battle/models/util';
import { D, shade } from './Overworld';

/**
 * The map's small monsters: simple versions of the battle models (battle/models/monsters), same colours and features, facing
 * left. Dozens are on screen at once, so each is a handful of shapes; what is inside <D> is hidden when zoomed out.
 */
const ol = { stroke: OUT, strokeWidth: 1.1, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
const ol2 = { ...ol, strokeWidth: 0.7 };
const DARK = '#1a0f18';
/** where a boss's crown sits */
const CROWN: Record<Family, [number, number]> = { slime: [0, -18], specter: [0, -33], golem: [-1, -34], hydra: [-3, -30], mimic: [1, -30], drake: [-11, -30], imp: [0, -28], wraith: [1, -34] };

/** a glowing eye with a glint */
const eye = (x: number, y: number, r: number, c: string) => (
  <>
    <circle cx={x} cy={y} r={r} fill={c} stroke={DARK} strokeWidth="0.6" />
    <D><circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.35} fill="#fff" /></D>
  </>
);
/** a limb or neck: an outlined line */
const rope = (d: string, w: number, fill: string) => (
  <>
    <path d={d} stroke={OUT} strokeWidth={w + 2} fill="none" strokeLinecap="round" />
    <path d={d} stroke={fill} strokeWidth={w} fill="none" strokeLinecap="round" />
  </>
);

function body(family: Family, color: string, boss: boolean): ReactNode {
  const p = pal(fit(shade(color, boss ? -0.08 : -0.12)));
  const ec = boss ? BOSS_EYE : EYE;
  switch (family) {
    case 'slime':
      return (
        <>
          <path d="M-13.4,-0.6 Q-13.4,-2 -11.2,-2.4 Q-12,-16.8 0,-16.8 Q12,-16.8 11.2,-2.4 Q13.8,-1.8 13.8,-0.4 Q13,0.8 9.6,0.8 Q8.6,2.6 7,1 Q2,0.8 -2.6,1.2 Q-4.6,3 -6.6,1 Q-12.6,1 -13.4,-0.6Z" fill={p.hi} {...ol} />
          <path d="M-10,-2.6 Q-10.8,-15.6 0,-15.6 Q10.8,-15.6 10,-2.6 Q0,-0.6 -10,-2.6Z" fill={p.c} />
          <rect x="2" y="-8.4" width="5.6" height="5.6" rx="1.1" fill="#ff9a35" {...ol2} />
          <circle cx="-7.8" cy="-9.4" r="2" fill="#fff" {...ol2} /><circle cx="-2.4" cy="-9.4" r="2" fill="#fff" {...ol2} />
          <circle cx="-8.2" cy="-9.2" r="1" fill={ec} /><circle cx="-2.8" cy="-9.2" r="1" fill={ec} />
          <D>
            <path d="M-9.6,-12.6 L-6.4,-11.4 M-0.6,-12.6 L-3.8,-11.4" {...ol} />
            <path d="M-8,-5.8 Q-5,-4.4 -2,-6" {...ol2} fill="none" />
            <path d="M-6,-13.6 Q-4,-15 -1,-15" stroke="#fff" strokeWidth="1.3" fill="none" strokeLinecap="round" />
            <path d="M7.4,-11.6 h.1 M-7.6,-3.8 h.1" stroke={p.hi} strokeWidth="2" strokeLinecap="round" />
          </D>
        </>
      );
    case 'specter':
      return (
        <g className="m-float">
          <path d="M-3,-12 L9,-12 Q10,-4 20,-2.6 Q9,2 3,-3 Q-1,-7 -3,-12Z" fill={p.lt} {...ol} />
          <path d="M-5,-21 Q-8,-13 -7.4,-6 L-4.4,-8 L-2.6,-3.6 L1.4,-7 L4.6,-3 L7,-7 L10.6,-6 Q11,-15 7,-21Z" fill={p.lt} {...ol} />
          <path d="M4,-20 L7,-21 Q11,-15 10.6,-6 L7,-7 L4.6,-3 L3,-5 Q6,-12 4,-20Z" fill={p.md} opacity="0.7" />
          <path d="M-16,-9 L-20,-5 M-15,-8 L-17,-3 M-13.6,-8 L-13,-3" stroke={OUT} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M-16,-9 L-20,-5 M-15,-8 L-17,-3 M-13.6,-8 L-13,-3" stroke={BONE} strokeWidth="1.2" strokeLinecap="round" />
          {rope('M-4,-16 Q-11,-14.6 -14.4,-9.6', 4, p.lt)}
          <path d="M3,-33 Q9,-37 14,-34 Q11,-32.6 11.6,-30 Q15.4,-29.6 16,-26 Q12,-26.6 10,-24Z" fill={p.md} {...ol} />
          <path d="M-9,-25 Q-9.6,-34 -0.6,-34.6 Q9.6,-34.4 10.4,-26 Q10,-16.6 1,-16.4 Q-8,-17 -9,-25Z" fill={p.lt} {...ol} />
          <path d="M-10,-25 Q-10,-31.6 -3,-31.8 Q5.4,-31.6 5.6,-25.4 Q5.4,-22.4 3.4,-21 Q3.4,-16.2 -2.6,-16.2 Q-7.8,-16.4 -8,-20.8 Q-10,-22 -10,-25Z" fill="#f6eedb" {...ol2} />
          <path d="M-8.4,-26.4 Q-4.4,-27 -3.4,-23.6 Q-6,-21.4 -8.4,-23.4Z M4,-26.4 Q0,-27 -1,-23.6 Q1.6,-21.4 4,-23.4Z M-6.4,-20 Q-2.4,-21.4 1.6,-20 Q1,-17.4 -2.4,-17.2 Q-6,-17.4 -6.4,-20Z" fill={DARK} />
          <circle cx="-5.8" cy="-24.4" r="1.2" fill={ec} /><circle cx="1.4" cy="-24.4" r="1.2" fill={ec} />
          <D>
            <path d="M-5.4,-19.8 l0.9,1.5 l0.9,-1.6 l1,1.6 l1,-1.6 l0.9,1.5" stroke={BONE} strokeWidth="0.8" fill="none" />
            <path d="M1,-31 l-1.2,2 l1.4,1.4" {...ol2} fill="none" />
            <path d="M-1.6,-14 Q-2,-10 -1.6,-8 M2,-13 V-8.6" stroke={p.dk} strokeWidth="0.9" fill="none" strokeLinecap="round" />
          </D>
        </g>
      );
    case 'golem':
      return (
        <>
          <path d="M-10.4,-22 L-15.6,-20.6 L-17.6,-9 L-11.6,-7 L-8,-18Z" fill={p.dk} {...ol} />
          <path d="M-20,-9.6 L-13.6,-11.6 L-9.4,-8 L-10.2,-2.4 L-16.6,-1 L-20.4,-4.6Z" fill={p.dk} {...ol} />
          <path d="M-9,-8 H-1.4 V0 H-10Z" fill={p.dk} {...ol} /><path d="M1.6,-8 H9 L10,0 H1.6Z" fill={p.md} {...ol} />
          <path d="M-11.6,-21 L-8,-24.6 L9,-24.6 L12,-20.6 L9,-6.6 L-8.6,-6.6Z" fill={p.c} {...ol} />
          <path d="M9,-24.6 L12,-20.6 L9,-6.6 L3.4,-6.6 L6,-24.6Z" fill={p.md} opacity="0.7" />
          <path d="M-6.6,-19.6 H4.4 V-11.4 H-6Z" fill="#2a1226" {...ol2} />
          <path d="M-3,-17.6 L-5,-15.4 L-3,-13.4 M1.2,-17.6 L3.2,-15.4 L1.2,-13.4" stroke="#ff8a35" strokeWidth="1.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M8.6,-23.6 L15,-22.6 L17,-10 L10.4,-9.4Z" fill={p.lt} {...ol} />
          <path d="M8,-10.6 L15,-11.6 L19.4,-8 L18.4,-1.4 L10.4,-0.4 L7.2,-4Z" fill={p.lt} {...ol} />
          <path d="M-9,-31.6 L-6.6,-34 L5,-34 L7,-31 L6.4,-23.6 L-6,-22 L-9,-25Z" fill={p.lt} {...ol} />
          <path d="M-7.6,-29.4 L-2.4,-28.2 L-2.6,-26.4 L-7,-26.8Z M4.4,-29.4 L0,-28.2 L0.2,-26.4 L4,-26.8Z" fill={ec} {...ol2} />
          {boss
            ? <path d="M-9.4,-32 L-8.6,-35 L-4.6,-34 L-1.6,-38 L1.6,-34 L6,-35 L7.4,-31Z" fill={p.dk} {...ol} />
            : <path d="M-9.4,-30.8 Q-9.4,-36.6 -1,-36.8 Q7.4,-36.4 7.6,-30.6 L4.4,-32 L2,-30.4 L-1.4,-32 L-5,-30.2Z" fill="#62b04a" {...ol} />}
          <D>
            <path d="M-5.6,-24.6 H3.6 M-3,-25.6 v2 M0,-25.6 v2" stroke={DARK} strokeWidth="1" />
            <path d="M-17.4,-8 l0.4,4 M-14,-8.6 l0.2,5 M11,-7.4 l0.2,4.4 M14.4,-8 l0.2,4.6" stroke={p.dd} strokeWidth="0.9" strokeLinecap="round" />
            <path d="M-9,-22.4 H5 M10,-21.8 L13.6,-21.2" stroke={p.hi} strokeWidth="1" strokeLinecap="round" />
            <path d="M-9,-11 l2.6,1.4 M8.4,-16 l-2,2" stroke={p.dk} strokeWidth="0.9" />
          </D>
        </>
      );
    case 'hydra': {
      const head = (x: number, y: number) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d="M1,-4.4 Q4,-8.4 8,-7.4 L6.6,-4 L9,-1.6 L5,1.4Z" fill={p.dk} {...ol2} />
          <path d="M4.4,-2.6 Q5,3.2 -0.6,3.6 L-7.4,3.4 Q-9.6,0.8 -7.6,-1.4 Q-2.6,-5.4 1,-5 Q3.6,-4.8 4.4,-2.6Z" fill={p.lt} {...ol} />
          <path d="M-7,1 Q-2.6,2.2 1.4,0.6" stroke={OUT} strokeWidth="1" fill="none" strokeLinecap="round" />
          <circle cx="-1.4" cy="-2" r="1.4" fill={ec} stroke={DARK} strokeWidth="0.5" />
          <D><path d="M-6.4,1.4 l0.8,1.6 l0.8,-1.4 l0.8,1.5 l0.8,-1.5 l0.8,1.3" stroke="#fff" strokeWidth="0.8" fill="none" /></D>
        </g>
      );
      return (
        <>
          <path d="M8,-9 Q17,-7 24,-12 L23,-8 Q17,-2 7,-3Z" fill={p.c} {...ol} />
          {rope('M6,-10 Q11,-14 11,-19.6', 4.4, p.md)}
          <path d="M2,-6 H8 V0 H1.4Z" fill={p.dk} {...ol} />
          <path d="M-10,-7 Q-10.4,-14 1,-14 Q13,-14 12,-6.4 Q10,-2.4 1,-2.4 Q-9,-2.4 -10,-7Z" fill={p.c} {...ol} />
          <path d="M-7,-5 Q0,-1 9,-4.4 Q4,-2.6 -1,-2.6 Q-5,-2.8 -7,-5Z" fill="#efe9b0" />
          <path d="M-8,-7 H-2 V0 H-9Z" fill={p.lt} {...ol} />
          {rope('M-5,-9.6 Q-9,-14 -14.6,-12', 4.4, p.c)}
          {rope('M-1,-11.6 Q-1.4,-20 -1.6,-24.6', 5, p.c)}
          <D>
            <path d="M-2.6,-13 V-22 M-7,-10.6 Q-10,-11.8 -13.4,-10.4" stroke="#efe9b0" strokeWidth="1.5" fill="none" strokeDasharray="1.6 0.9" />
            <path d="M3,-10.4 q1.4,1.4 2.8,0 M6.4,-8 q1.4,1.4 2.8,0 M2,-6.8 q1.4,1.4 2.8,0" stroke={p.dk} strokeWidth="0.9" fill="none" strokeLinecap="round" />
          </D>
          {head(11, -21.4)}{head(-17, -11.6)}{head(-2, -26)}
        </>
      );
    }
    case 'mimic': {
      const wood = '#9a6236', strap = boss ? GOLD : '#7a4a26';
      return (
        <>
          <path d="M-9.6,-4 H-3.6 V0 H-11Z" fill="#7a4a26" {...ol} /><path d="M4,-4 H10 V0 H3Z" fill="#5f391d" {...ol} />
          <path d="M-12,-21 L12,-17 L10.6,-12 L-11,-12Z" fill="#3a1018" {...ol} />
          <path d="M-11.6,-13.6 H11.6 L10.6,-2.6 H-10.6Z" fill={wood} {...ol} />
          <path d="M-13,-20 Q-12.4,-30.4 -0.4,-30.4 Q12.6,-29.6 13.4,-16.4Z" fill="#b07648" {...ol} />
          <path d="M-12.6,-20 L13,-16.4" stroke={OUT} strokeWidth="3.8" strokeLinecap="round" /><path d="M-12.6,-20 L13,-16.4" stroke="#e0567a" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M-11.4,-18.8 L-10,-14.6 L-8,-18.4 L-6.4,-14.2 L-4.4,-17.8 L-2.8,-14 L-0.8,-17.4 L0.8,-13.8 L2.8,-16.8Z" fill="#fff6e0" {...ol2} />
          <path d="M-5,-13.6 Q-11,-12.6 -12.4,-7.4 Q-9,-5.6 -7,-9.6 Q-5,-12.4 1,-13.6Z" fill="#e0567a" {...ol2} />
          {eye(-7.4, -24, 1.9, ec)}{eye(2, -23, 1.9, ec)}
          <path d="M-1.4,-12.6 H4 V-8.4 Q1.4,-5.4 -1.4,-8.4Z" fill={GOLD} {...ol2} />
          <D>
            <path d="M-10,-27 L-5.4,-25.4 M4.4,-25.6 L-0.6,-24.8" {...ol} />
            <path d="M6.4,-28 Q9.6,-23 9.8,-17.6 M9,-12.8 V-3.4" stroke={strap} strokeWidth="2" fill="none" />
            <path d="M-10.6,-8 H-1.8 M4.2,-8 H10.6" stroke="#5f391d" strokeWidth="0.8" />
            <path d="M1.3,-11 v2" {...ol} />
          </D>
        </>
      );
    }
    case 'drake':
      return (
        <>
          <path d="M8,-10 Q15,-9 20,-3.6 L25,-5.4 L23,1 L17.6,0 Q12,-3.4 7,-4Z" fill={p.c} {...ol} />
          <path d="M-3,-7 H1.6 V0 H-3.6Z M8,-7 H12 V0 H7Z" fill={p.dk} {...ol} />
          <path d="M-10,-8 Q-12,-16 -13,-22 L-5.6,-22 Q-5,-15.6 2,-14.6 Q12.4,-14.6 11.6,-7.6 Q10,-3.6 2,-3.6 Q-8,-3.6 -10,-8Z" fill={p.c} {...ol} />
          <path d="M-9.6,-9 Q-11.4,-16 -11.8,-20.6 L-9.6,-20.6 Q-9,-13 -4,-7 Q0,-4.6 6,-4.6 Q-7,-3 -9.6,-9Z" fill="#f0dfae" />
          <path d="M-9,-7 H-3.6 V0 H-10.4Z" fill={p.lt} {...ol} /><path d="M2,-9 Q10,-10.6 9.4,-4 V0 H2.6Z" fill={p.lt} {...ol} />
          <path d="M3,-11 Q1,-18 5.6,-22.6 Q9,-30.4 16.6,-32.6 Q18.6,-29 23.6,-28.4 Q21,-24 23.8,-19.6 Q19.4,-18.4 18.6,-13.6 Q14,-14.6 10.4,-10.4 Q7,-11.6 3,-11Z" fill={p.lt} {...ol} />
          <path d="M3.4,-12 Q2,-18 6,-22.4 Q9.4,-29.6 16,-32" stroke={p.dk} strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path d="M-11,-28.6 Q-6.6,-33 -1.6,-32.6 Q1.6,-33 3,-36 Q4,-29 -1.6,-28 Q-5,-27.6 -7,-24.6Z" fill={BONE} {...ol} />
          <path d="M-4.6,-25 Q-4.8,-30 -11,-30 Q-15.4,-29.4 -18.4,-25.6 L-22.4,-23.8 Q-23.4,-20.8 -20,-20 Q-13,-18 -7.6,-19.8 Q-4.6,-21.4 -4.6,-25Z" fill={p.lt} {...ol} />
          <path d="M-21.4,-21.8 Q-15,-20.6 -10.4,-22.6" stroke={OUT} strokeWidth="1.1" fill="none" strokeLinecap="round" />
          {eye(-12.6, -25.6, 1.6, ec)}
          <D>
            <path d="M6,-22.4 L23,-28 M6,-22.4 L23,-19.8 M6,-22.4 L18.2,-14.4 M6,-22.4 L10.4,-11.2" stroke={p.dk} strokeWidth="0.9" strokeLinecap="round" />
            <path d="M-15.4,-28 L-10.6,-27" {...ol} />
            <path d="M-20,-21.4 l0.8,1.9 l1,-1.7 M-16.4,-21.2 l0.8,1.8 l1,-1.6" fill="#fff" stroke="#fff" strokeWidth="0.4" />
            <path d="M-3,-11 q1.4,1.4 2.8,0 M-1,-8 q1.4,1.4 2.8,0" stroke={p.dk} strokeWidth="0.9" fill="none" strokeLinecap="round" />
          </D>
        </>
      );
    case 'imp':
      return (
        <>
          <path d="M3,-12 Q4,-21 9.6,-24 Q13,-27.6 18.4,-27.4 Q17.4,-23 21.4,-20 Q17.6,-17.6 18.8,-13 Q14.6,-13.2 12,-9.6 Q8,-11 3,-8Z" fill={p.dk} {...ol} />
          <D><path d="M9.6,-22.6 L20.6,-20 M9.6,-22.6 L18.2,-13.6 M9.6,-22.6 L12,-10.4" stroke={p.md} strokeWidth="0.9" strokeLinecap="round" /></D>
          {rope('M4,-5 Q9,-2.4 13,-4.6', 1.8, p.c)}
          <path d="M12.4,-7.6 L18.6,-4.6 L12.8,-1.4 Q14,-4.6 12.4,-7.6Z" fill={p.dk} {...ol2} />
          <path d="M-4.6,-4 H-0.8 V0 H-5.6Z" fill={p.lt} {...ol} /><path d="M1.2,-4 H4.8 V0 H0.6Z" fill={p.md} {...ol} />
          <path d="M-5,-14 H5 L5.6,-6 H-5.6Z" fill={p.c} {...ol} />
          <path d="M-5.8,-7 H5.8 L5,-2.6 L2.6,-4.4 L0,-2.4 L-2.6,-4.4 L-5,-2.6Z" fill="#8a5a33" {...ol2} />
          <path d="M-15,-21 L-8.4,-1.6" stroke={OUT} strokeWidth="2.8" strokeLinecap="round" /><path d="M-15,-21 L-8.4,-1.6" stroke="#9a6236" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M-20.4,-26 Q-19.4,-20.4 -15,-21.4 Q-11,-23 -12.8,-28.4 M-15,-21.4 L-17,-28.6" stroke={OUT} strokeWidth="3" fill="none" strokeLinecap="round" />
          <path d="M-20.4,-26 Q-19.4,-20.4 -15,-21.4 Q-11,-23 -12.8,-28.4 M-15,-21.4 L-17,-28.6" stroke={boss ? GOLD : '#cfd3e2'} strokeWidth="1.4" fill="none" strokeLinecap="round" />
          {rope('M-4,-11.6 L-11.4,-11', 2.4, p.c)}
          <path d="M-7.6,-21.4 L-14,-23.6 Q-12.6,-17 -7,-16.4Z M7.6,-21.4 L14,-23.6 Q12.6,-17 7,-16.4Z" fill={p.c} {...ol} />
          <path d="M-7,-24 Q-9.6,-28.6 -7.6,-32.6 Q-3.6,-30 -2,-26.6Z M7,-24 Q9.6,-28.6 7.6,-32.6 Q3.6,-30 2,-26.6Z" fill={BONE} {...ol} />
          <path d="M-9,-19.6 Q-9.4,-27.4 0,-27.6 Q9.4,-27.4 9,-19.6 Q8,-11.6 0,-11.4 Q-8,-11.6 -9,-19.6Z" fill={p.c} {...ol} />
          <circle cx="-3.8" cy="-19.8" r="2.3" fill="#fff" {...ol2} /><circle cx="3" cy="-19.8" r="2.3" fill="#fff" {...ol2} />
          <circle cx="-4.2" cy="-19.4" r="1.1" fill={ec} /><circle cx="2.6" cy="-19.4" r="1.1" fill={ec} />
          <path d="M-5.6,-16 Q-0.4,-15 4.8,-16 Q3,-12.6 -0.4,-12.6 Q-4,-12.6 -5.6,-16Z" fill={DARK} {...ol2} />
          <D>
            <path d="M-7.4,-23 L-1.6,-21.2 M6.6,-23 L0.8,-21.2" {...ol} />
            <path d="M-4,-15.4 l0.7,1.5 l0.8,-1.3 M2.2,-15.2 l0.7,1.4 l0.8,-1.5" fill="#fff" stroke="#fff" strokeWidth="0.4" />
            <path d="M-5.6,-24.4 Q-3,-26.4 0,-26.4" stroke={p.hi} strokeWidth="1" fill="none" strokeLinecap="round" />
          </D>
        </>
      );
    case 'wraith':
      return (
        <g className="m-float">
          <path d="M-6.4,-20 L-8.4,-1 L-5.6,-3.6 L-3,0.6 L0,-2.6 L3,0.8 L6,-3 L9.4,-0.6 L8.4,-20Z" fill={p.dk} {...ol} />
          <path d="M3,-20 H8.4 L9.4,-0.6 L6,-3 L3,0.8Z" fill={p.dd} opacity="0.7" />
          <circle cx="-14" cy="-4.4" r="7" fill="#ffb84a" opacity="0.28" className="flicker" />
          <path d="M-14,-11.4 V-8" {...ol} />
          <path d="M-16.6,-7.6 H-11.4 L-11.8,-1 H-16.2Z" fill="#ffc45a" {...ol} /><path d="M-17.4,-7.4 L-14,-10 L-10.6,-7.4Z" fill="#6b4a2b" {...ol2} />
          <path d="M-4,-17.6 L-13.6,-14.4 L-15,-10.8 L-12,-11.6 L-11,-9.4 L-3,-11.6Z" fill={p.md} {...ol} />
          <path d="M-8.4,-20 Q-4,-15 0.4,-16.6 Q6,-15 9.4,-20Z" fill={p.md} {...ol} />
          <path d="M-8,-23 Q-8.6,-34 1,-35 Q5.4,-36 11.4,-34 Q8.6,-31 9.4,-25 Q8.4,-17.4 0,-17.2 Q-7.4,-17.4 -8,-23Z" fill={p.dk} {...ol} />
          <path d="M-7,-24 Q-6.6,-31 -2,-31 Q3,-30.6 3,-24.4 Q2.6,-18.6 -2.2,-18.4 Q-6.8,-18.8 -7,-24Z" fill="#0c0810" {...ol2} />
          <path d="M-6.2,-26.4 L-2.8,-24.6 Q-4,-22.8 -5.8,-23.8Z M2.2,-26.4 L-1.2,-24.6 Q0,-22.8 1.8,-23.8Z" fill={ec} />
          <D>
            <path d="M-4.8,-21 l1,1 l1,-1 l1,1 l1,-1 l1,1" stroke="#fff" strokeWidth="0.9" fill="none" strokeLinecap="round" />
            <path d="M-6.8,-11 H8.4" stroke={GOLD} strokeWidth="1.5" />
            <path d="M-5.4,-30 Q-2.4,-33.6 2,-33.6" stroke={p.lt} strokeWidth="1.1" fill="none" strokeLinecap="round" />
            <path d="M-3,-9 V-3.6 M1.4,-9 V-4" stroke={p.dd} strokeWidth="1" strokeLinecap="round" />
          </D>
        </g>
      );
  }
}

export function Monster({ family, c, boss = false, name, x, y, delay = 0 }: { family: Family; /** the area colour */ c: string; boss?: boolean; name: string; x: number; y: number; delay?: number }) {
  const s = boss ? 1.85 : 1;
  const [kx, ky] = CROWN[family];
  return (
    <g transform={`translate(${x},${y})`} className={`monster ${boss ? 'monster-boss' : ''}`}>
      <title>{boss ? `${name} (boss)` : name}</title>
      {boss && <ellipse cx="0" cy="1" rx="26" ry="9" fill="none" stroke="#ff4a2a" strokeWidth="2" className="boss-ring" />}
      <ellipse cx="0" cy="1" rx={11 * s} ry={3.6 * s} fill="rgba(0,0,0,0.36)" />
      <g transform={`scale(${s})`}>
        <g className="m-body" style={{ animationDelay: `${delay}s` }}>
          {body(family, c, boss)}
          {boss && <path d={`M${kx - 5},${ky + 1.6} l-1.4,-6 l3.4,2.8 l3,-5 l3,5 l3.4,-2.8 l-1.4,6Z`} fill={GOLD} {...ol2} />}
        </g>
      </g>
    </g>
  );
}
