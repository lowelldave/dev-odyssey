/**
 * Slime (Memory Leak family). Faces LEFT. Minion about 58 tall x 70 wide; boss gets a crown, back thorns and heavier drips.
 * Tree: root > body > core, face, pseudopod ; root > dropA, dropB, dropC (+ crown on boss, inside body).
 * body may be scaled (squash/stretch) about its base centre: use pose.scl.body = [sx, sy].
 */
import { Faces, GOLD, OUT, P, hurtEyes, ol, ol2, rimStroke, type Pal } from '../util';

const drop = (fill: string) => (
  <>
    <path d="M0,-7.5 C1.6,-5 5.8,-2.6 5.8,1.4 A5.8,5.8 0 0 1 -5.8,1.4 C-5.8,-2.6 -1.6,-5 0,-7.5Z" fill={fill} {...ol2} />
    <circle cx={-2} cy={0} r={1.5} fill="#fff" opacity={0.6} />
  </>
);

export function Slime({ p, boss, ec }: { p: Pal; boss: boolean; ec: string }) {
  return (
    <>
      <P n="root">
        <g transform="scale(1.2)">
        <P n="dropA" x={-36} y={-38}>{drop(p.lt)}</P>
        <P n="dropB" x={33} y={-34}>{drop(p.lt)}</P>
        <P n="dropC" x={-34} y={-10}><g transform="scale(0.8)">{drop(p.c)}</g></P>
        <P n="body">
          <P n="pseudopod" x={-27} y={-12}>
            <path d="M8,-10 Q-2,-8 -11,-5.5 Q-25,-4.5 -23,1.5 Q-20,7 -9,6 Q0,8 8,10Z" fill={p.c} {...ol} />
            <circle cx={-19} cy={-1} r={2} fill={p.hi} opacity={0.6} />
          </P>
          {/* back thorns (boss) */}
          {boss && rimStroke('M2,-45 C20,-46 35,-26 31,-4', p.hi, 2)}
          {boss && <path d="M10,-40 L14,-56 L18,-38 L25,-50 L26,-28 Z" fill={p.dk} {...ol} />}
          <path d="M-31,0 C-37,-20 -23,-44 -2,-45 C20,-46 35,-26 31,0 Q0,7 -31,0Z" fill={p.c} {...ol} />
          <ellipse cx={-29.5} cy={-8} rx={5} ry={8.5} fill={p.c} />
          <path d="M14,-44 C28,-40 35,-24 31,0 Q22,3 12,3 Q19,-20 14,-44Z" fill={p.dk} opacity={0.35} />
          <path d="M-30,-1 Q0,6 30,-1 L29.5,-9 Q0,-3 -29.5,-9Z" fill={p.md} opacity={0.8} />
          <path d="M-24,-24 Q-20,-37 -6,-40" stroke={p.hi} strokeWidth={4} fill="none" strokeLinecap="round" />
          <circle cx={14} cy={-34} r={2.4} fill={p.hi} opacity={0.7} />
          <circle cx={22} cy={-12} r={3.2} fill={p.lt} opacity={0.6} />
          <circle cx={-18} cy={-9} r={2.2} fill={p.lt} opacity={0.6} />
          {/* drips under the skirt */}
          <path d="M-26,2 q1,6 4,0 M6,3 q1.5,7 5,0 M22,1 q1,5 3.4,0" stroke={OUT} strokeWidth={1.2} fill={p.c} strokeLinecap="round" />
          <P n="core" x={13} y={-13}><g transform="scale(0.78)">
            <circle r={13} fill="#ffb23a" opacity={0.25} />
            <path d="M-6,-9 v-3 M0,-9 v-3 M6,-9 v-3 M-6,9 v3 M0,9 v3 M6,9 v3 M-9,-5 h-3 M-9,2 h-3 M9,-5 h3 M9,2 h3" stroke={OUT} strokeWidth={1.4} strokeLinecap="round" />
            <rect x={-9} y={-9} width={18} height={18} rx={3} fill="#ffb23a" {...ol} />
            <rect x={-5} y={-5} width={10} height={10} rx={1.5} fill="#fff2b0" stroke={OUT} strokeWidth={0.8} />
          </g></P>
          <P n="face" x={-15} y={-27}>
            <Faces
              normal={
                <>
                  <path d="M-11,-8 L-3,-5 M10,-8 L3,-5" stroke={OUT} strokeWidth={2} strokeLinecap="round" />
                  <circle cx={-7} cy={0} r={5} fill="#fff" {...ol2} />
                  <circle cx={7} cy={0} r={5} fill="#fff" {...ol2} />
                  <circle cx={-8.3} cy={0.6} r={2.4} fill={ec} />
                  <circle cx={5.7} cy={0.6} r={2.4} fill={ec} />
                  <path d="M-8,10 Q-1,15 7,9 Q0,10 -8,10Z" fill="#3a1a14" {...ol2} />
                  <path d="M-5,10.4 v2 M-1,11.2 v2.2 M3,10.8 v2" stroke="#fff" strokeWidth={1.3} />
                </>
              }
              hurt={
                <>
                  <path d="M-12,-6 L-3,-8 M11,-6 L3,-8" stroke={OUT} strokeWidth={2} strokeLinecap="round" />
                  <circle cx={-7} cy={0} r={5} fill="#fff" {...ol2} />
                  <circle cx={7} cy={0} r={5} fill="#fff" {...ol2} />
                  {hurtEyes(-7, 0, 7, 0, 2.6, 1.5)}
                  <path d="M-9,12 Q-6,7 -3,12 Q0,7 3,12 Q6,7 9,12 Q0,18 -9,12Z" fill="#3a1a14" {...ol2} />
                </>
              }
            />
          </P>
          {boss && (
            <P n="crown" x={-2} y={-44}>
              <path d="M-12,2 L-15,-12 L-7,-5 L0,-15 L7,-5 L15,-12 L12,2Z" fill={GOLD} {...ol} />
              <circle cx={0} cy={-3} r={2.2} fill="#ff4a2a" stroke={OUT} strokeWidth={0.6} />
              <circle cx={-7} cy={-1} r={1.5} fill="#7fd8ff" />
              <circle cx={7} cy={-1} r={1.5} fill="#7fd8ff" />
            </P>
          )}
        </P>
        </g>
      </P>
    </>
  );
}
