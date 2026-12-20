import { INK } from './util';

/** Knocked-out marker: closed-eye "x x" star ring above a hero. Place in the battle SVG near the hero's head. */
export function KoMarks({ x = 0, y = 0 }: { x?: number; y?: number }) {
  return (
    <g className="jr-ko" transform={`translate(${x} ${y})`} aria-hidden="true">
      {[-8, 0, 8].map((dx, i) => (
        <path key={i} d={`M${dx} -2 l2 4 l4 0.6 l-3 3 l0.8 4 l-3.8 -2 l-3.8 2 l0.8 -4 l-3 -3 l4 -0.6Z`} transform={`scale(0.5) translate(${dx * 1.2} 0)`} fill="#ffd34d" stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
      ))}
    </g>
  );
}

/* ---------------- shield ring (SVG, drop inside the battle SVG at the hero's centre) ---------------- */
/** Faint blue ring around the hero while a shield is equipped. Centre it on the hero (x, y). Gentle pulse via .jr-aura-ring. */
export function ShieldAura({ x = 0, y = 0, r = 26 }: { x?: number; y?: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${y})`} aria-hidden="true">
      <g className="jr-aura-ring">
        <ellipse cx="0" cy="0" rx={r} ry={r * 0.92} fill="rgba(110,190,255,0.10)" stroke="#8fd0ff" strokeOpacity="0.75" strokeWidth="1.6" strokeDasharray="5 3" />
      </g>
    </g>
  );
}
