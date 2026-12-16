/**
 * Gradients the effects fill with. Render once inside the battle SVG (after the app's backdrop is drawn).
 * Radial: gx-g-*  (a glow, solid centre fading to nothing). Vertical: gx-v-* (the potion's light column).
 * Ports to src/components/art/BattleFx.tsx next to the other battle art.
 */
const GLOW: Record<string, string> = {
  white: '#ffffff',
  gold: '#ffd34d',
  hurt: '#ff6b4a',
  blue: '#8fd0ff',
  green: '#7dffa8',
  ether: '#8fb0ff',
  ember: '#ff9b3d',
};

export default function FxDefs() {
  return (
    <defs>
      {Object.entries(GLOW).map(([k, c]) => (
        <radialGradient key={k} id={`gx-g-${k}`}>
          <stop offset="0" stopColor={c} stopOpacity="0.95" />
          <stop offset="0.45" stopColor={c} stopOpacity="0.5" />
          <stop offset="1" stopColor={c} stopOpacity="0" />
        </radialGradient>
      ))}
      {(['green', 'ether'] as const).map((k) => (
        <linearGradient key={k} id={`gx-v-${k}`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor={GLOW[k]} stopOpacity="0.9" />
          <stop offset="0.6" stopColor={GLOW[k]} stopOpacity="0.35" />
          <stop offset="1" stopColor={GLOW[k]} stopOpacity="0" />
        </linearGradient>
      ))}
    </defs>
  );
}
