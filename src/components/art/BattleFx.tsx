import { INK, shade } from './util';

/* ---------------- backdrops ---------------- */
export type BackdropKind = 'core' | 'polyglot' | 'stacks' | 'ai' | 'lair';
const SKY: Record<BackdropKind, [string, string, string]> = {
  core: ['#7fc8ff', '#d7f0ff', '#8fd06f'],
  polyglot: ['#8ad6c4', '#e0f6df', '#6fbf62'],
  stacks: ['#ffcf8a', '#fff0cf', '#e7cf8e'],
  ai: ['#9fb4ff', '#e4e8ff', '#b8acdc'],
  lair: ['#2b1c1c', '#4a2a22', '#3a2a28'],
};

/**
 * 300x150 battle stage backdrop (sky, distant hills, ground band). Scales to its container; keep preserveAspectRatio slice.
 * Region backdrops are bright; `lair` is the boss backdrop (ashen with ember glow).
 */
export function BattleBackdrop({ kind = 'core', className }: { kind?: BackdropKind; className?: string }) {
  const [top, mid, ground] = SKY[kind];
  const lair = kind === 'lair';
  return (
    <svg className={className ?? 'jr-backdrop'} viewBox="0 0 300 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <rect width="300" height="150" fill={top} />
      <rect y="40" width="300" height="60" fill={mid} opacity={lair ? 0.35 : 0.7} />
      {lair ? (
        <>
          <circle cx="232" cy="38" r="22" fill="#ff5a2a" opacity="0.35" />
          <circle cx="232" cy="38" r="12" fill="#ff8a3a" opacity="0.55" />
        </>
      ) : (
        <>
          <ellipse cx="60" cy="30" rx="30" ry="8" fill="#fff" opacity="0.85" />
          <ellipse cx="82" cy="26" rx="20" ry="7" fill="#fff" opacity="0.85" />
          <ellipse cx="238" cy="42" rx="26" ry="7" fill="#fff" opacity="0.7" />
        </>
      )}
      <path d="M0 96 Q40 62 84 90 Q120 66 170 92 Q220 60 300 94 V150 H0Z" fill={lair ? '#2e2220' : shade(ground, -0.18)} />
      <path d="M0 104 Q60 88 130 104 Q200 90 300 106 V150 H0Z" fill={ground} />
      <path d="M0 122 Q90 112 190 124 Q250 116 300 126 V150 H0Z" fill={lair ? '#241a1a' : shade(ground, -0.1)} />
      {!lair && <path d="M20 118 q4 -8 8 0 M60 130 q4 -8 8 0 M240 120 q4 -8 8 0" stroke={shade(ground, -0.35)} strokeWidth="1.4" fill="none" strokeLinecap="round" />}
      {lair && <path d="M30 120 l8 -4 M200 126 l10 -3 M120 134 l9 -4" stroke="#ff5a2a" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />}
    </svg>
  );
}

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
