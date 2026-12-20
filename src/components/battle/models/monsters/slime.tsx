/**
 * Slime (Memory Leak family): a glassy dome with a pale rim, bubbles, a glowing chip and a melting skirt.
 * Faces LEFT. Boss gets a crown and back thorns. The body may be scaled (squash/stretch) about its base centre: pose.scl.body = [sx, sy].
 * Tree: root > body > core, face, pseudopod ; root > dropA, dropB, dropC (+ crown on boss, inside body).
 */
import { Faces, GOLD, OUT, P, hurtEyes, ol, ol2, shade, type Pal } from '../util';

const drop = (fill: string, hi: string) => (
  <>
    <path d="M0,-7.5 C1.6,-5 5.8,-2.6 5.8,1.4 A5.8,5.8 0 0 1 -5.8,1.4 C-5.8,-2.6 -1.6,-5 0,-7.5Z" fill={fill} {...ol2} />
    <path d="M-3.6,2.2 Q-4.2,-0.6 -2.2,-2.8 M3.8,0.6 Q3.8,3 2.2,4.4" stroke={hi} strokeWidth={1.2} fill="none" strokeLinecap="round" />
  </>
);

/** x, y, radius of the bubbles inside the dome */
const BUBBLES = [[10.5, -35, 4.4], [5.4, -28.6, 1.8], [-22.4, -8.4, 3.9], [-5, -8.6, 4.8], [3, -4.6, 1.5], [-12.6, -3.8, 1.2], [23.4, -7.4, 3], [21.6, -27, 1.3]];

export function Slime({ p, boss, ec }: { p: Pal; boss: boolean; ec: string }) {
  const glass = shade(p.c, 0.1);
  const rim = shade(p.c, 0.46);
  return (
    <>
      <P n="root">
        <g transform="scale(1.2)">
        <P n="dropA" x={-36} y={-38}>{drop(p.lt, p.hi)}</P>
        <P n="dropB" x={33} y={-34}>{drop(p.lt, p.hi)}</P>
        <P n="dropC" x={-34} y={-10}><g transform="scale(0.8)">{drop(p.lt, p.hi)}</g></P>
        <P n="body">
          <P n="pseudopod" x={-27} y={-12}>
            <path d="M9,-10 Q-1,-9.4 -10,-7 Q-24.4,-5.4 -23.4,0.8 Q-21.6,6.6 -10,5.6 Q0,7 9,10Z" fill={glass} {...ol} />
            <path d="M8,3 Q-4,2.4 -11,3 Q-18,3.4 -21.4,1.8 Q-19,5.4 -10,4.5 Q0,5.8 8,8.6Z" fill={p.md} opacity={0.75} />
            <path d="M-20.4,-1.6 Q-17.4,-4.4 -9.4,-5.4" stroke={rim} strokeWidth={1.8} fill="none" strokeLinecap="round" />
          </P>
          {boss && <path d="M10,-40 L14,-56 L18,-38 L25,-50 L26,-28 Z" fill={p.dk} {...ol} />}
          {/* dome and melting skirt: the pale rim is the base colour, the glass sits inside it */}
          <path d="M-37,-1.2 Q-37,-4.2 -32,-5 Q-30.6,-6 -30.6,-9 C-31.4,-28 -20,-46.4 0,-46.4 C20,-46.4 31.4,-28 30.6,-9 Q30.6,-6 33,-5 Q38,-3.8 38,-0.8 Q37,1.6 31,1.6 Q27.6,1.6 27.4,3.6 Q26.8,6 24.6,5.6 Q22.6,5 22.6,3 Q20,1.6 8,2.4 Q-3,2.2 -6,4.8 Q-9,7.2 -13.6,6.4 Q-17.2,5.6 -17.8,3.2 Q-19.4,1.6 -27,1.8 Q-36,1.8 -37,-1.2Z" fill={rim} {...ol} />
          <path d="M-28,-5.6 C-28.8,-27 -18.4,-43.8 0,-43.8 C18.4,-43.8 28.8,-27 28,-5.6 Q0,-0.4 -28,-5.6Z" fill={glass} />
          <path d="M12,-41.4 C24,-36 28.8,-22 28,-5.6 Q18,-3.6 8,-3.2 Q20,-20 12,-41.4Z" fill={p.dk} opacity={0.3} />
          <path d="M-28.2,-11 Q0,-5.6 28.2,-11 L28,-5.6 Q0,-0.4 -28,-5.6Z" fill={p.md} opacity={0.6} />
          <path d="M-16.4,2.6 Q-14,0.4 -5,0 Q-8,4.6 -12,4.9 Q-15.4,4.6 -16.4,2.6Z M8,0.7 Q20,-0.6 34,-1.6 Q35,-0.6 30,0 Q18,0.2 8,0.7Z M-34,-1.4 Q-30,-3 -26,-1.8 Q-28,0 -33,0.2Z" fill={p.c} opacity={0.6} />
          <path d="M-12.8,3.6 Q-11.6,4.8 -9.6,4 M24.4,2.6 V3.8 M-34.4,-2 Q-32.6,-3.2 -30,-3.2" stroke="#fff" strokeWidth={1.1} fill="none" strokeLinecap="round" opacity={0.85} />
          {BUBBLES.map(([x, y, r]) => (
            <g key={`${x}`}>
              <circle cx={x} cy={y} r={r} fill={p.hi} fillOpacity={0.36} stroke={p.hi} strokeWidth={0.8} strokeOpacity={0.9} />
              {r > 2.5 && <circle cx={x - r * 0.36} cy={y - r * 0.42} r={r * 0.24} fill="#fff" opacity={0.9} />}
            </g>
          ))}
          {/* window shine, and light along the near wall */}
          <path d="M-21,-31 Q-14.6,-42.6 -1,-42.4 Q4,-41.6 1,-38.4 Q-12,-38.6 -21,-31Z" fill={p.hi} opacity={0.55} />
          <ellipse cx={-9.6} cy={-39.4} rx={4.8} ry={2} transform="rotate(-24 -9.6 -39.4)" fill="#fff" />
          <path d="M-26,-8 Q-26.4,-15 -24.4,-21" stroke="#fff" strokeWidth={1.3} fill="none" strokeLinecap="round" opacity={0.75} />
          <P n="core" x={13} y={-13}><g transform="scale(0.78)">
            <circle r={18} fill="#ff9a3a" opacity={0.16} />
            <circle r={14.6} fill="#ffb04a" opacity={0.3} />
            <path d="M-5.6,-9 v-3.4 M0,-9 v-3.4 M5.6,-9 v-3.4 M-5.6,9 v3.4 M0,9 v3.4 M5.6,9 v3.4 M-9,-3.6 h-3.4 M-9,3.6 h-3.4 M9,-3.6 h3.4 M9,3.6 h3.4" stroke={OUT} strokeWidth={1.6} strokeLinecap="round" />
            <rect x={-9.4} y={-9.4} width={18.8} height={18.8} rx={3.4} fill="#ff9a35" {...ol} />
            <path d="M-7.6,-5.6 Q-7.6,-7.6 -5.6,-7.6 H5.4" stroke="#ffd08a" strokeWidth={1.4} fill="none" strokeLinecap="round" />
            <path d="M-6,8 H6.4 Q8,8 8,6.4 V-5" stroke="#d96a1c" strokeWidth={1.3} fill="none" strokeLinecap="round" />
            <rect x={-5} y={-5} width={10} height={10} rx={1.6} fill="#ffd27a" stroke="#a84e14" strokeWidth={1} />
          </g></P>
          <P n="face" x={-15} y={-27}>
            <Faces
              normal={
                <>
                  <circle cx={-7} cy={0} r={5.2} fill="#fff" {...ol2} />
                  <circle cx={7} cy={0} r={5.2} fill="#fff" {...ol2} />
                  <circle cx={-8} cy={0.5} r={2.6} fill={ec} />
                  <circle cx={6} cy={0.5} r={2.6} fill={ec} />
                  <circle cx={-8.9} cy={-0.5} r={0.8} fill="#fff" />
                  <circle cx={5.1} cy={-0.5} r={0.8} fill="#fff" />
                  <path d="M-11.4,-8.2 L-3,-4.8 M11,-8.2 L3,-4.8" stroke={OUT} strokeWidth={2.4} strokeLinecap="round" />
                  <path d="M-8.4,9.6 Q-1,11 7.4,8.6 Q4,14.4 -1.4,13.8 Q-6,13.4 -8.4,9.6Z" fill="#5a1c16" {...ol2} />
                  <path d="M-5,10.6 v2 M-1,10.8 v2.4 M3,10.4 v2.2" stroke="#fff" strokeWidth={1.5} />
                </>
              }
              hurt={
                <>
                  <path d="M-12,-6 L-3,-8 M11,-6 L3,-8" stroke={OUT} strokeWidth={2.2} strokeLinecap="round" />
                  <circle cx={-7} cy={0} r={5.2} fill="#fff" {...ol2} />
                  <circle cx={7} cy={0} r={5.2} fill="#fff" {...ol2} />
                  {hurtEyes(-7, 0, 7, 0, 2.6, 1.5)}
                  <path d="M-9,12 Q-6,7 -3,12 Q0,7 3,12 Q6,7 9,12 Q0,18 -9,12Z" fill="#5a1c16" {...ol2} />
                </>
              }
            />
          </P>
          {boss && (
            <P n="crown" x={-2} y={-44}>
              <path d="M-12,2 L-15,-12 L-7,-5 L0,-15 L7,-5 L15,-12 L12,2Z" fill={GOLD} {...ol} />
              <path d="M-10.4,0.2 H10.4" stroke="#ffe08a" strokeWidth={1} strokeLinecap="round" />
              <circle cx={0} cy={-3} r={2.2} fill="#ff4a2a" stroke={OUT} strokeWidth={0.6} />
              <circle cx={-7} cy={-1.6} r={1.5} fill="#7fd8ff" />
              <circle cx={7} cy={-1.6} r={1.5} fill="#7fd8ff" />
            </P>
          )}
        </P>
        </g>
      </P>
    </>
  );
}
