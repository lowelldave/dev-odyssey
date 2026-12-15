import { useStore } from '../store';
import { useReducedMotion } from './motion';
import type { TextSpeed } from './textSpeed';

/** The speed to use right now: reduced motion always means instant. Kept apart from textSpeed.ts so the store can import that without a cycle. */
export function useTextSpeed(): TextSpeed {
  const reduced = useReducedMotion();
  const speed = useStore((s) => s.textSpeed);
  return reduced ? 'instant' : speed;
}
