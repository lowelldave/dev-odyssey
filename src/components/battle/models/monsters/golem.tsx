/**
 * Golem (Merge Conflict family). Faces LEFT. Living boulders with moss on top and a glowing "<< >>" carved in the chest. Minion about 86 tall.
 * Boss adds a crown of stone with a gold band, iron shoulder guards and magma cracks.
 * Tree: root > legNU > footN ; legFU > footF ; torso > head ; armNU > armNL > fistN ; armFU > armFL > fistF
 * Hanging parts: positive angle swings FORWARD (left). The head leans forward with a negative angle.
 */
import { Faces, GOLD, P, hurtEyes, ol, ol2, type Pal } from '../util';

const EMBER = '#ff6a2a';
const MOSS = '#6cae4c';
const MOSS_HI = '#a5d66d';

/** one boulder: outline, a lit top facet, a dark side facet, and a few chips */
function Rock({ d, top, side, chips, p, far }: { d: string; top: string; side: string; chips?: string; p: Pal; far?: boolean }) {
  return (
    <>
      <path d={d} fill={far ? p.dk : p.c} {...ol} />
      <path d={side} fill={far ? p.dd : p.dk} opacity={0.6} />
      <path d={top} fill={far ? p.md : p.lt} opacity={far ? 0.7 : 1} />
      {chips && <path d={chips} stroke={far ? p.dd : p.dk} strokeWidth={1.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />}
      <path d={d} fill="none" {...ol} />
    </>
  );
}

/** The golem is turned a little to its right: limb N (left in the picture) is behind the body, limb F (right) in front. */
function Arm({ side, p, boss }: { side: 'N' | 'F'; p: Pal; boss: boolean }) {
  const far = side === 'N';
  return (
    <P n={`arm${side}U`} x={far ? -25 : 25} y={-30}>
      <Rock p={p} far={far} d="M-9,-8 L-3,-12 L6,-11 L10,-5 L9,12 L5,20 L-5,20 L-9.6,11Z" top="M-8,-7.6 L-3,-11 L6,-10.2 L8.6,-6 L1,-3 L-6,-3.6Z" side="M9.4,-5 L8.6,12 L5,19.4 L0,19.4 L4,8 L2,-3Z" chips="M-6,6 l4,2 l-1,4" />
      {boss ? (
        <g transform="translate(-2 -1) scale(0.84)">
          <path d="M-13,-2 Q-14,-17 0,-18 Q14,-17 13,-2 Q6,2 0,0 Q-6,2 -13,-2Z" fill={far ? '#6b6258' : '#9a9088'} {...ol} />
          <path d="M-3.6,-17 L0,-28 L4,-17Z M-11,-12 L-19,-18 L-13,-6Z M11,-12 L19,-18 L13,-6Z" fill={far ? '#857b70' : '#d3cabb'} {...ol2} />
          <path d="M-9.6,-7 Q-8,-13.6 -1,-14" stroke="#fff" strokeWidth={1.6} fill="none" strokeLinecap="round" opacity={far ? 0.3 : 0.75} />
          <path d="M-12.6,-3.6 Q-6,0 0,-2 Q6,0 12.6,-3.6" stroke={GOLD} strokeWidth={2} fill="none" />
        </g>
      ) : (
        <>
          <path d="M-9.6,-6 Q-8,-13 0,-12.6 Q8,-13 10.4,-5 Q7,-1.6 4.6,-5.4 Q2,-1 -1,-5 Q-4.4,0 -6,-4.4 Q-8,-2.6 -9.6,-6Z" fill={far ? '#4c7d38' : MOSS} {...ol2} />
          {!far && <path d="M-6.4,-8 Q-3,-11 2,-10.4" stroke={MOSS_HI} strokeWidth={1.6} fill="none" strokeLinecap="round" />}
        </>
      )}
      <P n={`arm${side}L`} y={19}>
        <Rock p={p} far={far} d="M-8,-5 L0,-7.4 L8,-5 L10,8 L8,20 L-8,20 L-10,9Z" top="M-7.4,-4.4 L0,-6.4 L7.4,-4.4 L4,-1 L-4.6,-1Z" side="M8,-4 L9.4,8 L7.6,19.4 L2,19.4 L4.6,8 L4,-1Z" chips="M-6.6,10 l4,-2 l2,3" />
        {boss && <path d="M-10,6 H10 L9.6,11 H-9.6Z" fill={GOLD} {...ol2} />}
        <P n={`fist${side}`} y={21}>
          <g transform="translate(0 5.5) scale(1.35) translate(0 -5.5)">
            <Rock p={p} far={far} d="M-8,-4.6 L4,-5.4 L9.6,-1.6 L10.6,8 L7,14.6 L-6,15 L-10.6,10 L-11,0Z" top="M-7.6,-3.8 L4,-4.6 L8.6,-1.6 L2,0.6 L-9,0.4Z" side="M9,-1.4 L10,8 L6.8,14 L1,14.2 L5,7 L2.4,0.6Z" />
            <path d="M-5.6,3 V14 M-0.6,3.4 V14.4 M4.2,3 V13.8" stroke={far ? p.dd : p.dk} strokeWidth={1.3} strokeLinecap="round" />
            {!far && <path d="M-8.6,-1.6 L1,-2.6" stroke={p.hi} strokeWidth={1.2} strokeLinecap="round" opacity={0.8} />}
          </g>
        </P>
      </P>
    </P>
  );
}

function Leg({ side, p }: { side: 'N' | 'F'; p: Pal }) {
  const far = side === 'N';
  return (
    <P n={`leg${side}U`} x={far ? -12 : 11} y={-31}>
      <Rock p={p} far={far} d="M-9,-6 H9 L10.6,8 L8,20 H-8 L-10.6,8Z" top="M-8,-5 H8 L5,0 H-5Z" side="M8.4,-5 L10,8 L7.6,19.4 H1 L5,8 L4,-5Z" />
      <P n={`foot${side}`} y={17}>
        <Rock p={p} far={far} d="M-10,-3 L8,-4 L13,3 L13.6,14 H-16 L-16.6,6Z" top="M-9.6,-2 L7.6,-3 L11,2 L1,3.4 L-14.6,5.4Z" side="M11.6,2.4 L13,13.4 H2 L6,7 L1,3.4Z" chips="M-9.6,13 V8.6 M-3.4,13 V8.4" />
      </P>
    </P>
  );
}

export function Golem({ p, boss, ec }: { p: Pal; boss: boolean; ec: string }) {
  return (
    <P n="root">
      <g transform="scale(0.92)">
        <Leg side="N" p={p} />
        <Leg side="F" p={p} />
        <P n="torso" y={-31}>
          <Arm side="N" p={p} boss={boss} />
          <Rock
            p={p}
            d="M-19,8 L-25,-8 L-27.6,-26 L-22,-38 L-8,-42 L14,-41 L25,-35 L28,-22 L24,-4 L19,8Z"
            top="M-26,-27 L-21.4,-37 L-8,-41 L14,-40 L23.6,-34.6 L12,-32 L-8,-33 L-18,-29Z"
            side="M24.4,-34.4 L27,-22 L23.4,-4 L18.6,7.4 H6 L14,-6 L18,-20 L12,-32Z"
            chips="M-24,-12 l6,2 l-1,5 M-19,2 l8,-3 M-25,-21 l5,1 M-12,-35 l6,2 l5,-2 M2,4 l4,-3 l5,1 M-6,-4 l5,2"
          />
          {/* the carved conflict, lit from inside */}
          <path d="M-17,-29 L11,-30 L14,-11 L-13,-9Z" fill={p.dd} {...ol} />
          <path d="M-13,-26 L8.6,-27 L10.6,-13.6 L-10.6,-12Z" fill={EMBER} opacity={0.22} />
          <path d="M-6,-25 L-12,-19 L-5,-13.4 M3,-25.6 L10,-20 L4.4,-13.8" stroke={EMBER} strokeWidth={3.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M-6,-25 L-12,-19 L-5,-13.4 M3,-25.6 L10,-20 L4.4,-13.8" stroke="#ffe08a" strokeWidth={1.2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M-1.4,-27 L1,-21.6 L-2.4,-18 L0.6,-12" stroke="#ffd34d" strokeWidth={1.5} fill="none" strokeLinejoin="round" />
          {boss ? (
            <>
              <path d="M-23,-20 l4,4 l-2,5 l4,4 M21,-26 l-3,5 l3,5 l-4,6 M-8,3 l3,-5 l5,1 l3,-4" stroke={EMBER} strokeWidth={2.4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M-23,-20 l4,4 l-2,5 l4,4 M21,-26 l-3,5 l3,5 l-4,6 M-8,3 l3,-5 l5,1 l3,-4" stroke="#ffd34d" strokeWidth={0.9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </>
          ) : (
            <>
              <path d="M8,-41.4 Q18,-43 24,-36 Q27,-31 24.6,-28 Q22,-32 20,-28.6 Q18,-35 14.6,-33 Q12,-38 8,-41.4Z" fill={MOSS} {...ol2} />
              <path d="M13,-39.6 Q18,-40 21.6,-36" stroke={MOSS_HI} strokeWidth={1.5} fill="none" strokeLinecap="round" />
            </>
          )}
          <P n="head" x={-4} y={-38}>
            {boss && <path d="M-19,-26 L-23,-43 L-13,-34 L-6,-50 L2,-34 L12,-46 L13.6,-26Z" fill={p.lt} {...ol} />}
            {boss && <path d="M2,-34 L12,-46 L13.6,-26 H4Z M-13,-34 L-6,-50 L-5,-28 H-11Z" fill={p.dk} opacity={0.4} />}
            <Rock p={p} d="M-21,-28 L-13,-33 L8,-33 L16.6,-27 L18,-10 L13,1.6 L-15,2.6 L-23,-4 L-24,-18Z" top="M-20,-27.4 L-12.8,-32 L8,-32 L15,-27 L6,-24.6 L-14,-24Z" side="M15.4,-26.6 L17,-10 L12.6,1 H2 L9,-9 L6,-24.6Z" />
            {/* eye sockets under one heavy brow */}
            <path d="M-22,-15.6 L-3,-12 L14,-15.6 L13,-7 L2,-5 L-4,-7.6 L-20,-5.6Z" fill="#1d1420" />
            <Faces
              normal={
                <>
                  <path d="M-19,-13 L-6.4,-10 L-7,-6.4 L-18,-7Z" fill={ec} {...ol2} /><path d="M1,-10 L12,-13 L11.6,-7.4 L2,-6Z" fill={ec} {...ol2} />
                  <path d="M-17,-11 L-12,-9.8 L-12.6,-8 L-16.6,-8.4Z M3.4,-9.4 L7.4,-10.4 L7,-8 L3.8,-7.6Z" fill="#fff" opacity={0.85} />
                </>
              }
              hurt={
                <>
                  <path d="M-19,-13 L-6.4,-12 L-7,-6 L-18,-6.4Z M1,-12 L12,-13 L11.6,-6.8 L2,-6Z" fill="#fff" {...ol2} />
                  {hurtEyes(-12.6, -9.4, 6.6, -9.2, 2.5, 1.7)}
                </>
              }
            />
            <path d="M-25.6,-20 L-4,-16 L-2,-11.4 L-5,-10.4 L-24.6,-13.6Z" fill={p.c} {...ol} /><path d="M-1.6,-15.6 L17.6,-20 L18,-13.6 L1.4,-10Z" fill={p.md} {...ol} />
            <path d="M-23.6,-18 L-6,-14.8" stroke={p.hi} strokeWidth={1.4} strokeLinecap="round" opacity={0.8} />
            {/* jaw of square teeth */}
            <path d="M-18.6,-4.6 L12,-4 L11,3.4 L-13,4.4Z" fill="#1d1420" {...ol2} />
            <path d="M-16,-4.4 h5.4 v4 h-4.6Z M-9.6,-4.4 h5.4 v4.4 h-5.4Z M-3.2,-4.2 h5.4 v4.2 h-5.4Z M3.2,-4 h5.6 l-0.4,3.8 h-5.2Z" fill={p.lt} {...ol2} />
            {boss ? (
              <>
                <path d="M-24,-29 L17.4,-29.6 L18,-23.6 L-24.6,-22.6Z" fill={GOLD} {...ol} /><path d="M-22,-27.4 L6,-27.8" stroke="#fff3b8" strokeWidth={1.4} strokeLinecap="round" />
                <path d="M-4,-30 l4,4 l-4,4.6 l-4,-4.6Z" fill="#ff4a2a" {...ol2} />
              </>
            ) : (
              <>
                <path d="M-20,-28 Q-14,-36 -2,-35 Q10,-36 15.6,-28 Q12,-23 9,-27.6 Q5,-22 1,-27 Q-3,-20 -7,-26.6 Q-11,-22 -14,-26.6 Q-17,-24 -20,-28Z" fill={MOSS} {...ol2} />
                <path d="M-14,-30 Q-8,-33 0,-32.4" stroke={MOSS_HI} strokeWidth={1.8} fill="none" strokeLinecap="round" />
                <path d="M6,-33 Q5,-39 9,-42 M6,-34 Q10,-37 13,-36" stroke="#4c7d38" strokeWidth={1.5} fill="none" strokeLinecap="round" />
                <path d="M9,-42h.1M13,-36h.1" stroke="#ff8fb0" strokeWidth={4} strokeLinecap="round" /><path d="M9,-42h.1M13,-36h.1" stroke="#ffe27a" strokeWidth={1.5} strokeLinecap="round" />
              </>
            )}
          </P>
          <Arm side="F" p={p} boss={boss} />
        </P>
      </g>
    </P>
  );
}


export const GOLEM_REST = { rot: { armNU: 8, armNL: 14, armFU: -6, armFL: 12, head: -2 } };
