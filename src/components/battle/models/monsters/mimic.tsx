/**
 * Mimic (Pop-up Ambush family). Faces LEFT: the mouth opens towards the hero. A treasure chest with gums, fangs and a glowing gullet. Minion about 75 tall.
 * Boss adds a jewelled gold crown, gold fittings, bigger fangs and a lock with a green check ("false green").
 * Tree: root > body > lid, tongue ; legNU > footN ; legFU > footF
 * lid: positive angle OPENS (the front edge rises). tongue: positive lifts the tip. Legs: positive swings forward (left).
 */
import { BONE, Faces, GOLD, OUT, P, hurtEyes, ol, ol2, shade, type Pal } from '../util';
import { claws } from './limb';

const WOOD = '#a5683a';
const GUM = '#d9546c';
/** fangs along a row: x, width, length (positive points down) */
const fangs = (list: [number, number, number][], y: number) => list.map(([x, w, l]) => `M${x},${y}Q${x + w * 0.2},${y + l * 0.7} ${x + w * 0.45},${y + l}Q${x + w * 0.9},${y + l * 0.6} ${x + w},${y}Z`).join('');

function Leg({ side, p }: { side: 'N' | 'F'; p: Pal }) {
  const far = side === 'F';
  const c = far ? p.dk : p.c;
  return (
    <P n={`leg${side}U`} x={far ? 17 : -19} y={-12}>
      <path d="M-7,-5 Q-8,4 -5,11 H5 Q8,4 7,-5Z" fill={c} {...ol} /><path d="M1,-5 H7 Q8,4 5,11 H1 Q4,3 1,-5Z" fill={far ? p.dd : p.dk} opacity={0.5} />
      <P n={`foot${side}`} y={9}>
        <path d="M5,-3 Q8.6,3 5.6,4.6 H-11 Q-15,3.6 -12.4,0.6 Q-6.6,-0.6 -5,-3 Q0,-1 5,-3Z" fill={far ? p.dk : p.md} {...ol} />
        {claws([-11.4, -6.6, -1.8], 4.8, BONE, 3.4)}
      </P>
    </P>
  );
}

export function Mimic({ p, boss, ec }: { p: Pal; boss: boolean; ec: string }) {
  const wood = boss ? shade(WOOD, -0.16) : WOOD;
  const dark = shade(wood, -0.36);
  const light = shade(wood, 0.22);
  const metal = boss ? GOLD : p.c;
  const metalHi = boss ? '#fff0b0' : p.hi;
  const metalDk = boss ? '#a8721c' : p.dk;
  const rivets = (d: string) => <><path d={d} stroke={OUT} strokeWidth={3.4} strokeLinecap="round" /><path d={d} stroke={metalHi} strokeWidth={1.8} strokeLinecap="round" /></>;
  return (
    <P n="root">
      <g transform="scale(0.98)">
        <Leg side="F" p={p} />
        <Leg side="N" p={p} />
        <P n="body" y={-12}>
          {/* gullet, with light coming up from the treasure */}
          <path d="M-28,-25 L-20,-37 L25,-37 L29,-25Z" fill="#3a0c18" {...ol} />
          <path d="M-18,-27 Q2,-42 22,-27Z" fill="#ffb03a" opacity={0.5} />
          <path d="M6,-27 a4,3.4 0 0 1 8,0Z M13,-26 a4,3.6 0 0 1 8,0Z M9,-29.4 a4,3 0 0 1 8,0Z" fill={GOLD} {...ol2} />
          <path d="M-29,-27 H29 L27.6,0.6 H-27.6Z" fill={wood} {...ol} />
          <path d="M-28.6,-18.4 H28.6 M-28.2,-9.2 H28.2" stroke={dark} strokeWidth={1.3} />
          <path d="M-24,-14.6 q5,-1.4 10,0 M-3,-4.4 q5,-1.4 9,0 M10,-14 q4,-1 7,0 M-23,-4.6 q3,-1 6,0" stroke={dark} strokeWidth={1} fill="none" strokeLinecap="round" opacity={0.7} />
          <path d="M-25,-24.6 H12" stroke={light} strokeWidth={1.6} strokeLinecap="round" />
          <path d="M16,-27 H29 L27.6,0.6 H15Z" fill={OUT} opacity={0.24} />
          {/* iron corners and feet */}
          <path d="M-29,-27 H-21 L-20,0.6 H-27.6Z M29,-27 H21 L20,0.6 H27.6Z" fill={metal} {...ol} />
          <path d="M-29,-6 L-12,-3 V0.6 H-27.6Z M29,-6 L12,-3 V0.6 H27.6Z" fill={metal} {...ol} />
          <path d="M-26.6,-24 L-25.8,-8 M22.6,-24 V-9" stroke={metalHi} strokeWidth={1.4} strokeLinecap="round" opacity={0.9} />
          <path d="M26,-26 L29,-27 L27.6,0.6 H24Z" fill={metalDk} opacity={0.6} />
          {rivets('M-23.4,-20h.1M-23.2,-12h.1M-16,-1.6h.1M23.4,-20h.1M23.2,-12h.1M16,-1.6h.1')}
          {/* lock */}
          <path d="M-7,-22 H7 V-11 Q7,-5 0,-3.6 Q-7,-5 -7,-11Z" fill={boss ? '#f6f0e0' : GOLD} {...ol} />
          <path d="M-5,-20.4 H3.6" stroke="#fff3b8" strokeWidth={1.4} strokeLinecap="round" />
          {boss ? <path d="M-4,-12.6 L-1,-9 L4.4,-17" stroke="#2fb457" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : <path d="M0,-17.6 a2.6,2.6 0 0 1 1.4,4.8 l0.8,4 h-4.4 l0.8,-4 a2.6,2.6 0 0 1 1.4,-4.8Z" fill={OUT} />}
          <path d="M-29,-29.6 Q-26,-32.6 -22,-30.4 Q-18,-33 -14,-30.4 Q-10,-33 -6,-30.4 Q-2,-33 2,-30.2 Q6,-32 8,-27 H-29Z" fill={GUM} {...ol2} />
          <P n="tongue" x={4} y={-30}>
            <path d="M3,-4 Q-12,-10 -27,-1 Q-37,6 -33,13 Q-28,18 -23,11 Q-14,4.6 3,5Z" fill="#e2566a" {...ol} />
            <path d="M-2,1.6 Q-16,0.6 -27,9 Q-30,12.6 -32,11 Q-28,18 -23,11 Q-14,4.6 3,5Z" fill="#9c2c44" opacity={0.55} />
            <path d="M-3,-0.6 Q-17,-2.4 -28,6" stroke="#9c2c44" strokeWidth={1.4} fill="none" strokeLinecap="round" />
            <path d="M-10,-5.4 Q-19,-4.6 -26,1" stroke="#ffc0c8" strokeWidth={1.7} fill="none" strokeLinecap="round" />
          </P>
          <path d={fangs(boss ? [[-28, 6, -11], [-20.6, 5, -7], [-14.4, 6, -10], [-7, 5, -7], [-0.6, 5, -8]] : [[-28, 5.6, -8.6], [-21, 4.8, -5.6], [-15, 5.4, -7.6], [-8, 4.6, -5.4], [-2, 4.6, -6.4]], -26.6)} fill={BONE} {...ol2} />
          <P n="lid" x={26} y={-27}>
            <path d="M3,0 L-54,0 L-55,-6 Q-53,-30 -26,-31 Q3,-31 6,-6Z" fill={light} {...ol} />
            <path d="M-54.6,-8 Q0,-12 5.8,-8 L3,0 H-54Z" fill={wood} /><path d="M-51.6,-18 Q-24,-22 3,-18 M-54.6,-8.6 Q-24,-12 5.8,-8.6" stroke={dark} strokeWidth={1.3} fill="none" />
            <path d="M-10,-30 Q3,-27 6,-6 L3,0 H-8 Q-3,-16 -10,-30Z" fill={OUT} opacity={0.24} />
            <path d="M-50,-19 Q-45,-27.6 -34,-28.6" stroke="#fff" strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.65} />
            {/* iron bands */}
            <path d="M-35,-30 L-28,-31 Q-32,-18 -31,0 H-39 Q-39,-18 -35,-30Z M-9,-29.6 L-3,-27 Q0,-16 0,0 H-8 Q-7,-18 -9,-29.6Z" fill={metal} {...ol} />
            <path d="M-34,-27 Q-37,-16 -36.4,-4 M-6.4,-26 Q-4.8,-15 -5.4,-4" stroke={metalHi} strokeWidth={1.3} fill="none" strokeLinecap="round" opacity={0.9} />
            {rivets('M-33.4,-25h.1M-35,-4h.1M-5,-24h.1M-4,-4h.1')}
            <path d="M-55,-5 H5.6 L3,1.4 Q0,4 -4,1.6 Q-9,4.6 -14,1.8 Q-19,4.6 -24,1.8 Q-29,4.6 -34,1.8 Q-39,4.6 -44,1.8 Q-49,4 -54,1Z" fill={GUM} {...ol2} />
            <path d="M-52,-3 H-20" stroke="#ffb0bc" strokeWidth={1.2} strokeLinecap="round" />
            <path d={fangs(boss ? [[-53, 7, 14], [-44.6, 5.4, 8], [-37.6, 6.4, 12], [-29.6, 5, 7], [-23, 6, 10], [-15.6, 5, 6]] : [[-53, 6.4, 11], [-45, 5, 6.6], [-38.6, 5.8, 9.4], [-31, 4.8, 6], [-24.6, 5.4, 8], [-17.4, 4.6, 5]], 1.6)} fill={BONE} {...ol2} />
            <Faces
              normal={
                <>
                  <path d="M-51,-14 Q-45,-21 -37,-13.6 Q-40,-7 -46,-8 Q-50,-9.4 -51,-14Z" fill={ec} {...ol} /><path d="M-29,-13 Q-21,-21 -13.6,-13.4 Q-16,-7.4 -22,-7.6 Q-27,-8.4 -29,-13Z" fill={ec} {...ol} />
                  <path d="M-45.6,-17 Q-43.4,-12.6 -45,-8.6 Q-47.6,-12.6 -45.6,-17Z M-22.6,-17 Q-20.4,-12.4 -22,-8.2 Q-24.6,-12.4 -22.6,-17Z" fill={OUT} />
                  <circle cx={-47.4} cy={-13.4} r={1} fill="#fff" /><circle cx={-24.6} cy={-13.2} r={1} fill="#fff" />
                  <path d="M-53,-18 L-37,-13 M-11.6,-18 L-27.4,-13" stroke={OUT} strokeWidth={3.2} strokeLinecap="round" />
                </>
              }
              hurt={
                <>
                  <path d="M-52,-16.6 L-39,-20.6 M-12.4,-17.4 L-25,-21" stroke={OUT} strokeWidth={2.8} strokeLinecap="round" />
                  <ellipse cx={-44.6} cy={-12.4} rx={5.4} ry={4.6} fill="#fff" {...ol2} /><ellipse cx={-21} cy={-12.4} rx={5.6} ry={4.6} fill="#fff" {...ol2} />
                  {hurtEyes(-44.6, -12.4, -21, -12.4, 2.7, 1.7)}
                </>
              }
            />
            {boss && (
              <>
                <path d="M-48,-25 L-52,-40 L-42,-33 L-33,-46 L-25,-34 L-14,-44 L-9,-32 L2,-37 L0,-24 Q-24,-35 -48,-25Z" fill={GOLD} {...ol} />
                <path d="M-46,-27.6 Q-24,-37 -2,-27" stroke="#fff3b8" strokeWidth={1.6} fill="none" strokeLinecap="round" />
                <path d="M-33,-39.6 l3,3.6 l-3,4 l-3,-4Z" fill="#ff4a2a" {...ol2} /><path d="M-14,-38.6 l2.6,3 l-2.6,3.4 l-2.6,-3.4Z" fill="#47d16a" {...ol2} />
                <circle cx={-52} cy={-40} r={2.2} fill="#7fd8ff" {...ol2} /><circle cx={2} cy={-37} r={2.2} fill="#7fd8ff" {...ol2} />
              </>
            )}
          </P>
        </P>
      </g>
    </P>
  );
}


export const MIMIC_REST = { rot: { lid: 24, tongue: -6, legNU: 4, legFU: -4 } };
