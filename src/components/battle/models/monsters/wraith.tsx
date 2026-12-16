/**
 * Wraith (Stale Cache family). Faces LEFT. A tall hooded reaper in near-black cloth with a swinging lantern. Minion about 84 tall.
 * Boss adds bone antlers, shoulder spikes, a larger lantern and two more cloak strips.
 * Tree: root > body > hood ; armNU > armNL > handN > chain > lantern ; armFU > armFL > handF ; stripA..stripE
 * Hanging parts: positive angle swings FORWARD (left). Strips and chain: positive = forward as well.
 */
import { BONE, Faces, GOLD, OUT, P, ol, ol2, rimStroke, shade, type Pal } from '../util';

function Hand({ fill }: { fill: string }) {
  return (
    <>
      <path d="M-4,-2 Q-5,4 -3.4,8 L-1.6,5 L-0.4,9 L1,5 L3,8 Q5,3 4,-2Z" fill={fill} {...ol2} />
      <circle cx={0} cy={-1} r={3.4} fill={fill} {...ol2} />
    </>
  );
}

function Arm({ side, p, boss }: { side: 'N' | 'F'; p: Pal; boss: boolean }) {
  const far = side === 'F';
  const sl = far ? p.dd : p.dk;
  const bone = far ? shade(BONE, -0.25) : BONE;
  return (
    <P n={`arm${side}U`} x={far ? (boss ? 17 : 12) : (boss ? -18 : -13)} y={boss ? -13 : -12}>
      <path d="M-6,-4 Q-9,8 -6,16 L6,16 Q9,6 6,-4Z" fill={sl} {...ol} />
      <path d="M-5,-3 Q-7,6 -5,13" stroke={p.lt} strokeWidth={1.2} fill="none" opacity={0.5} />
      <P n={`arm${side}L`} y={15}>
        <path d="M-6,-3 Q-9,8 -7,18 L-2,14 L1,19 L4,14 L8,17 Q9,6 6,-3Z" fill={sl} {...ol} />
        <P n={`hand${side}`} y={14}>
          {!far && (
            <P n="chain" y={4}>
              <path d="M0,0 V15" stroke={OUT} strokeWidth={3} strokeLinecap="round" />
              <path d="M0,0 V15" stroke="#9a8e80" strokeWidth={1.4} strokeDasharray="2.2 1.4" />
              <P n="lantern" y={15}>
                <path d="M0,0 v3" stroke={OUT} strokeWidth={1.4} />
                <path d="M-6,3 h12 l-1.6,-3 h-8.8Z" fill="#4a3a2c" {...ol2} />
                <rect x={-5.4} y={3} width={10.8} height={13} rx={1.5} fill="#ffb54a" {...ol} />
                <ellipse cx={0} cy={10} rx={2.8} ry={4.4} fill="#fff2b0" />
                <path d="M-1.8,3 V16 M1.8,3 V16" stroke={OUT} strokeWidth={0.9} />
                <rect x={-6.4} y={15.4} width={12.8} height={2.6} rx={1} fill="#4a3a2c" {...ol2} />
                <circle cx={0} cy={9.5} r={11} fill="#ff9b3d" opacity={0.2} />
              </P>
            </P>
          )}
          <Hand fill={bone} />
        </P>
      </P>
    </P>
  );
}

const Strip = ({ n, x, y, w, len, fill }: { n: string; x: number; y: number; w: number; len: number; fill: string }) => (
  <P n={n} x={x} y={y}>
    <path d={`M${-w},-3 L${w},-3 Q${w + 1},${len * 0.5} ${w * 0.3},${len} L${-w * 0.2},${len * 0.7} L${-w * 0.9},${len - 1} Q${-w - 1},${len * 0.4} ${-w},-3Z`} fill={fill} {...ol} />
  </P>
);

export function Wraith({ p, boss, ec }: { p: Pal; boss: boolean; ec: string }) {
  return (
    <P n="root">
      <g transform="scale(0.9)">
        {boss && (
          <>
            <Strip n="stripD" x={-17} y={-17} w={4.5} len={18} fill={p.dd} />
            <Strip n="stripE" x={17} y={-17} w={4.5} len={18} fill={p.dd} />
          </>
        )}
        <P n="body" y={-44}>
          <Arm side="F" p={p} boss={boss} />
          <Strip n="stripA" x={-9} y={28} w={6.5} len={18} fill={p.dd} />
          <Strip n="stripB" x={3} y={29} w={6.5} len={16} fill={p.dd} />
          <Strip n="stripC" x={12} y={27} w={5.5} len={14} fill={p.dd} />
          <path d="M-14,-18 Q-20,6 -18,30 L18,30 Q19,6 14,-18 Q0,-26 -14,-18Z" fill={p.dk} {...ol} />
          <path d="M7,-20 Q19,6 18,30 L5,30 Q8,4 7,-20Z" fill={p.dd} opacity={0.7} />
          <path d="M-12,-10 Q-15,8 -14,24" stroke={p.lt} strokeWidth={1.4} fill="none" opacity={0.6} strokeLinecap="round" />
          <path d="M-4,-12 V26 M3,-12 V26" stroke={p.dd} strokeWidth={1.2} opacity={0.7} />
          <rect x={-8} y={-2} width={16} height={4} fill={GOLD} stroke={OUT} strokeWidth={0.8} opacity={0.85} />
          {boss && <path d="M-12,-19 Q-26,-20 -25,-8 L-13,-6Z M12,-19 Q26,-20 25,-8 L13,-6Z" fill={p.dk} {...ol} />}
          {boss && rimStroke('M12,-19 Q26,-20 25,-8', p.hi, 1.6)}
          {boss && <path d="M-22,-18 L-33,-30 L-19,-24 M22,-18 L33,-30 L19,-24 M-24,-8 L-38,-11 L-25,-14 M24,-8 L38,-11 L25,-14" fill={BONE} stroke={OUT} strokeWidth={1.2} strokeLinejoin="round" />}
          <P n="hood" x={-2} y={-19}>
            {boss && <path d="M-6,-32 Q-12,-38 -10,-42 M-10,-37 L-17,-38 M8,-33 Q13,-39 9,-43 M10,-38 L17,-40" stroke={BONE} strokeWidth={3} fill="none" strokeLinecap="round" />}
            <path d="M-16,5 Q-22,-18 -4,-31 Q15,-36 18,-14 Q19,1 11,6 Q-2,9 -16,5Z" fill={p.dk} {...ol} />
            <path d="M-13,-17 Q-9,-28 0,-29" stroke={p.lt} strokeWidth={1.8} fill="none" strokeLinecap="round" opacity={0.65} />
            {boss && rimStroke('M6,-32 Q17,-29 18,-14 Q19,1 11,6', p.hi, 1.6)}
            <ellipse cx={-6} cy={-12} rx={11} ry={13} fill="#0b070a" />
            <Faces
              normal={
                <>
                  <path d="M-15,-17 L-8,-14 L-9,-11 L-16,-13Z M-1,-15 L5,-18 L5,-14 L0,-12Z" fill={ec} />
                  <path d="M-11,0 L-9,-3 L-7,0 L-5,-3 L-3,0" stroke={BONE} strokeWidth={1.2} fill="none" strokeLinejoin="round" />
                </>
              }
              hurt={
                <>
                  
                  <path d="M-14,-16 L-8,-10 M-8,-16 L-14,-10 M-1,-17 L5,-11 M5,-17 L-1,-11" stroke={ec} strokeWidth={1.8} strokeLinecap="round" />
                  <path d="M-12,2 Q-8,-4 -3,2" stroke={BONE} strokeWidth={1.3} fill="none" strokeLinecap="round" />
                </>
              }
            />
          </P>
          <Arm side="N" p={p} boss={boss} />
        </P>
      </g>
    </P>
  );
}

export const WRAITH_REST = { rot: { armNU: 22, armNL: 52, armFU: 10, armFL: 24, chain: -74, hood: -3, stripA: 4, stripB: -3, stripC: -6 } };
