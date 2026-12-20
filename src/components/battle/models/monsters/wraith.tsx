/**
 * Wraith (Stale Cache family). Faces LEFT. A hooded reaper in a torn cloak and mantle, carrying a swinging lantern. Minion about 84 tall.
 * Boss adds bone antlers, shoulder spikes, a gold-trimmed mantle and two more cloak strips.
 * Tree: root > body > hood ; armNU > armNL > handN > chain > lantern ; armFU > armFL > handF ; stripA..stripE
 * Hanging parts: positive angle swings FORWARD (left). Strips and chain: positive = forward as well.
 */
import { BONE, Faces, GOLD, OUT, P, ol, ol2, shade, type Pal } from '../util';
import { Limb } from './limb';

function Arm({ side, p, boss }: { side: 'N' | 'F'; p: Pal; boss: boolean }) {
  const far = side === 'F';
  const sl = far ? p.dk : p.md;
  const bone = far ? shade(BONE, -0.25) : BONE;
  return (
    <P n={`arm${side}U`} x={far ? (boss ? 17 : 12) : (boss ? -18 : -13)} y={boss ? -13 : -12}>
      <Limb w0={13} w1={12} len={15} fill={sl} shade={p.dd} hi={far ? undefined : p.lt} first={far} />
      <P n={`arm${side}L`} y={15}>
        <P n={`hand${side}`} y={14}>
          {!far && (
            <P n="chain" y={4}>
              <path d="M0,0 V15" stroke={OUT} strokeWidth={3.8} strokeLinecap="round" />
              <path d="M0,0 V15" stroke="#c9b48a" strokeWidth={2} strokeDasharray="2.6 1.4" strokeLinecap="round" />
              <P n="lantern" y={15}>
                <circle cx={0} cy={10} r={17} fill="#ffb54a" opacity={0.16} /><circle cx={0} cy={10} r={11.6} fill="#ffcf6a" opacity={0.24} />
                <path d="M-2.6,1 a2.6,2.6 0 1 1 5.2,0" fill="none" stroke={OUT} strokeWidth={1.8} />
                <path d="M-5.8,4.4 H5.8 L7,16 H-7Z" fill="#ffb03a" {...ol} />
                <path d="M0,6 Q4.6,10.4 2.8,14 Q0,16.4 -2.8,14 Q-4.6,10.4 0,6Z" fill="#fff6c8" />
                <path d="M-3,4.6 L-3.8,16 M3,4.6 L3.8,16" stroke={OUT} strokeWidth={1.1} />
                <path d="M-8,5 Q-5,0 0,-0.6 Q5,0 8,5Z" fill={boss ? GOLD : '#7a6a58'} {...ol} /><path d="M-8,16 H8 L6.4,19.4 H-6.4Z" fill={boss ? GOLD : '#7a6a58'} {...ol} />
                <path d="M-4.6,3 Q-2.6,1 0,0.8" stroke="#fff3d0" strokeWidth={1.1} fill="none" strokeLinecap="round" opacity={0.9} />
              </P>
            </P>
          )}
          {/* bony hand closed round the chain */}
          <path d="M-4.4,-5 Q-7,1 -6,4 L-3.6,9.6 L-2.4,5 L-0.6,10.4 L1.2,5 L3.4,9.6 L5,3.4 Q5.6,-1 4,-5Z" fill={bone} {...ol2} strokeWidth={1.1} />
          <path d="M-2.8,4.6 L-2.6,0.6 M1,4.8 L0.8,0.8" stroke={OUT} strokeWidth={0.9} strokeLinecap="round" />
        </P>
        <path d="M-6,0 Q-10,7 -10.4,16.6 L-6,13.6 L-3.4,18.6 L0,14 L3.4,19 L6,13.8 L10.4,16 Q9.6,7 6,0Z" fill={sl} /><circle r={5.4} fill={sl} />
        <path d="M0.6,1 Q3,8 1.8,15.6 L3.4,19 L6,13.8 L10.4,16 Q9.6,7 6,0Z" fill={p.dd} opacity={0.6} />
        {!far && <path d="M-5,2 Q-8,7 -8.4,12" stroke={p.lt} strokeWidth={1.5} fill="none" strokeLinecap="round" />}
        <path d="M-6,0 Q-10,7 -10.4,16.6 L-6,13.6 L-3.4,18.6 L0,14 L3.4,19 L6,13.8 L10.4,16 Q9.6,7 6,0" fill="none" {...ol} />
        {boss && !far && <path d="M-9.8,11 L-5.8,8.6 L-3,12.6 L0.2,9 L3.6,13 L6.2,8.8 L9.6,10.6" stroke={GOLD} strokeWidth={1.8} fill="none" strokeLinejoin="round" />}
      </P>
    </P>
  );
}

const Strip = ({ n, x, y, w, len, fill }: { n: string; x: number; y: number; w: number; len: number; fill: string }) => (
  <P n={n} x={x} y={y}>
    <path d={`M${-w},-6 H${w} Q${w + 1.6},${len * 0.4} ${w * 0.7},${len * 0.86} L${w * 0.2},${len * 0.66} L${-w * 0.3},${len} L${-w * 0.6},${len * 0.7} L${-w * 1.1},${len * 0.9} Q${-w - 1.4},${len * 0.4} ${-w},-6Z`} fill={fill} {...ol} />
  </P>
);

export function Wraith({ p, boss, ec }: { p: Pal; boss: boolean; ec: string }) {
  const trim = boss ? GOLD : p.lt;
  return (
    <P n="root">
      <g transform="scale(0.9)">
        {boss && (
          <>
            <Strip n="stripD" x={-17} y={-17} w={5} len={18} fill={p.dd} />
            <Strip n="stripE" x={17} y={-17} w={5} len={18} fill={p.dd} />
          </>
        )}
        <P n="body" y={-44}>
          <Arm side="F" p={p} boss={boss} />
          <Strip n="stripA" x={-9} y={28} w={7} len={18} fill={p.dk} />
          <Strip n="stripC" x={12} y={27} w={6.4} len={14} fill={p.dd} />
          <Strip n="stripB" x={3} y={29} w={7} len={16} fill={p.dk} />
          {/* cloak, with the dark robe showing where it hangs open */}
          <path d="M-13,-18 Q-21,4 -20.4,31 L-14,27.6 L-10,34 L-4,28.6 L1,34.6 L6,28.6 L12,33.6 L15,27.6 L20.4,30 Q20.6,4 13,-18 Q0,-26 -13,-18Z" fill={p.md} {...ol} />
          <path d="M6,-21.6 Q11,-20 13,-18 Q20.6,4 20.4,30 L15,27.6 L12,33.6 L7,29.6 Q11,4 6,-21.6Z" fill={p.dd} opacity={0.65} />
          <path d="M-8,-10 Q-13,10 -11.6,31.6 L-10,34 L-4,28.6 L-2,31 Q0,8 -2,-10Z" fill={p.dd} {...ol2} />
          <path d="M4,-6 Q6,10 4,26 M10,-4 Q13,10 12,25" stroke={p.dd} strokeWidth={1.6} fill="none" strokeLinecap="round" />
          <path d="M-15.6,-4 Q-18.4,10 -18,23" stroke={p.lt} strokeWidth={2} fill="none" strokeLinecap="round" opacity={0.9} />
          {/* a sewn patch and worn threads */}
          <path d="M8,12 L15,11 L16,19 L9,20Z" fill={p.dk} {...ol2} /><path d="M7,14h3M7.4,17.4h3M14.4,13.4h3M15,17h3M11,10v3M12.4,18.4v3" stroke={p.lt} strokeWidth={0.9} strokeLinecap="round" />
          {/* rope belt */}
          <path d="M-17.6,3 Q0,9 17.6,2 L18,6 Q0,13 -18,7Z" fill={boss ? GOLD : '#b08a52'} {...ol2} />
          <path d="M-12,5.4 l2.4,3 M-6,6.6 l2,3.2 M1,7 l1.6,3 M8,6 l1.6,3 M13.6,4.6 l1.6,2.6" stroke={OUT} strokeWidth={1} strokeLinecap="round" opacity={0.7} />
          <path d="M-5,8 q-2,6 -0.4,11 M-3,8.4 q1.6,5 0.6,9" stroke={OUT} strokeWidth={3} fill="none" strokeLinecap="round" /><path d="M-5,8 q-2,6 -0.4,11 M-3,8.4 q1.6,5 0.6,9" stroke={boss ? GOLD : '#b08a52'} strokeWidth={1.4} fill="none" strokeLinecap="round" />
          {boss && <path d="M-20,-14 Q-30,-18 -35,-31 Q-23,-28 -14,-20Z M20,-14 Q30,-18 35,-31 Q23,-28 14,-20Z M-22,-8 Q-32,-7 -39,-13 Q-30,-17 -21,-14Z M22,-8 Q32,-7 39,-13 Q30,-17 21,-14Z" fill={BONE} {...ol} />}
          {/* mantle over the shoulders */}
          <path d={boss ? 'M-13,-21 Q-26,-18 -26,-3 L-20,-6 L-16,0 L-9,-6 L-2,1 L5,-6 L12,0 L17,-6 L25,-3 Q26,-18 13,-21 Q0,-27 -13,-21Z' : 'M-11,-21 Q-20,-17 -20,-5 L-15,-7 L-11,-1 L-5,-7 L1,0 L7,-7 L12,-1.6 L15,-7 L20,-5 Q20,-17 11,-21 Q0,-26 -11,-21Z'} fill={p.dk} {...ol} />
          <path d={boss ? 'M-24,-8 L-20,-10 L-16,-4 L-9,-10 L-2,-3 L5,-10 L12,-4 L17,-10 L24,-8' : 'M-18.4,-9.4 L-15,-11 L-11,-5 L-5,-11 L1,-4 L7,-11 L12,-5.6 L15,-11 L18.4,-9.4'} stroke={trim} strokeWidth={1.7} fill="none" strokeLinejoin="round" strokeLinecap="round" />
          <Arm side="N" p={p} boss={boss} />
          <P n="hood" x={-2} y={-19}>
            {boss && (
              <>
                <path d="M-7,-29 Q-15,-35 -14,-46 M-13.4,-38 L-23,-40 M-11,-34 L-19,-32 M9,-30 Q17,-35 15,-47 M15.4,-39 L25,-42 M13,-35 L21,-33" stroke={OUT} strokeWidth={5.4} fill="none" strokeLinecap="round" />
                <path d="M-7,-29 Q-15,-35 -14,-46 M-13.4,-38 L-23,-40 M-11,-34 L-19,-32 M9,-30 Q17,-35 15,-47 M15.4,-39 L25,-42 M13,-35 L21,-33" stroke={BONE} strokeWidth={3} fill="none" strokeLinecap="round" />
              </>
            )}
            <path d="M-19,4 Q-26,-18 -8,-31 Q2,-37 14,-31 Q22,-32 28,-27 Q21,-24 20.6,-14 Q21,0 12,7 Q-3,11 -19,4Z" fill={p.md} {...ol} />
            <path d="M14,-31 Q22,-32 28,-27 Q21,-24 20.6,-14 Q21,0 12,7 Q7,8.4 2,8.6 Q14,-4 8,-32.6Z" fill={p.dd} opacity={0.6} />
            <path d="M-17.6,-14 Q-15,-25 -5,-30" stroke={p.hi} strokeWidth={2.2} fill="none" strokeLinecap="round" opacity={0.85} />
            {/* the hood's rim and the dark inside */}
            <path d="M-19,3 Q-24,-14 -11,-26 Q-1,-30 5.6,-20 Q9,-6 2,5.6 Q-8,9 -19,3Z" fill={p.dk} {...ol} />
            <path d="M-16.6,1 Q-21,-13 -10.4,-23 Q-2,-26 3,-18 Q6,-6 0,3.6 Q-8,6.4 -16.6,1Z" fill="#0c0710" />
            <Faces
              normal={
                <>
                  <ellipse cx={-12} cy={-11.4} rx={5.6} ry={4.4} fill={ec} opacity={0.26} /><ellipse cx={-2} cy={-11.6} rx={5.4} ry={4.4} fill={ec} opacity={0.26} />
                  <path d="M-17.4,-15 Q-11,-13.6 -8.4,-9 Q-13,-7 -16,-10Z M3,-15.4 Q-3,-13.8 -5.2,-9 Q-1,-7 2,-10.4Z" fill={ec} />
                  <path d="M-14.4,-12.4 L-11,-10 M0.4,-12.6 L-3,-10" stroke="#fff" strokeWidth={1.3} strokeLinecap="round" />
                  <path d="M-13,-2 l2,3 l2,-3.4 l2,3.6 l2,-3.6 l2,3.2 l2,-3" stroke={BONE} strokeWidth={1.5} fill="none" strokeLinejoin="round" strokeLinecap="round" />
                </>
              }
              hurt={
                <>
                  <path d="M-15.6,-14.6 L-9.6,-8.6 M-9.6,-14.6 L-15.6,-8.6 M-5,-14.6 L1,-8.6 M1,-14.6 L-5,-8.6" stroke={ec} strokeWidth={2.3} strokeLinecap="round" />
                  <ellipse cx={-7.4} cy={-0.8} rx={3.4} ry={2.8} fill="none" stroke={BONE} strokeWidth={1.5} />
                </>
              }
            />
          </P>
        </P>
      </g>
    </P>
  );
}


export const WRAITH_REST = { rot: { armNU: 22, armNL: 52, armFU: 10, armFL: 24, chain: -74, hood: -3, stripA: 4, stripB: -3, stripC: -6 } };
