/**
 * The battle stage's fixed numbers, in stage units (the 300 x 150 viewBox). Kept apart from geometry.ts so the React stage
 * can use them without pulling the models' rig tables into the main bundle.
 */
export const VIEW = { w: 300, h: 150 } as const;
export const HERO = { x: 62, feetY: 130 } as const;
export const MON = { x: 236, feetY: 138 } as const;
export const GROUND_Y = 128;
/** the shield wall: six tiles around the hero's body */
export const RING = { x: HERO.x + 4, y: 78, r: 50 } as const;

/**
 * CSS variables that place the HTML numbers over the SVG (px per stage unit and the stage's offsets). Safe to call at any time;
 * the engine calls it on every resize too.
 */
export function layoutStage(st: HTMLElement): void {
  const w = st.clientWidth;
  const h = st.clientHeight;
  const s = Math.min(w / VIEW.w, h / VIEW.h) || 1;
  st.style.setProperty('--gx-s', `${s}px`);
  st.style.setProperty('--gx-ox', `${(w - VIEW.w * s) / 2}px`);
  st.style.setProperty('--gx-oy', `${h - VIEW.h * s}px`);
}

/**
 * Place a floating number (an absolutely positioned HTML element already inside the numbers layer, anchored by its bottom
 * centre) at stage point `at`, then keep the WHOLE element inside the stage, including its pop overshoot and the rise.
 * On the 104 px phone boss stage the plain anchor would put the "CRITICAL!" tag above the top edge.
 * Returns how far (px) it may float up and still stay inside.
 */
export function placePop(stage: HTMLElement, el: HTMLElement, at: { x: number; y: number }, big: boolean, maxRise = 26): number {
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  if (!w || !h) return maxRise;
  const s = Math.min(w / VIEW.w, h / VIEW.h) || 1;
  const ox = (w - VIEW.w * s) / 2;
  const oy = h - VIEW.h * s;
  const eh = el.offsetHeight;
  const ew = el.offsetWidth;
  // the pop scales up to about 1.3 around its centre, so it grows by a fraction of its size on every side
  const gx = ew * (big ? 0.17 : 0.1);
  const gy = eh * (big ? 0.17 : 0.1);
  const minBottom = eh + gy + 3;
  const bottom = Math.min(h - 2, Math.max(minBottom, oy + s * at.y));
  const half = ew / 2 + gx;
  const left = Math.min(w - half - 2, Math.max(half + 2, ox + s * at.x));
  el.style.left = `${left}px`;
  el.style.top = `${bottom}px`;
  return Math.max(0, Math.min(maxRise, bottom - minBottom));
}
