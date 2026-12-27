import type { ReactNode } from 'react';
import { HP_MAX, heroCondition, regenNow } from '../../lib/game';
import { useNow } from '../../lib/useNow';
import { useStore } from '../../store';

/** Draws the hero inside it in the condition his HP puts him in (styles/hero-condition.css), healing as HP comes back. */
export function HeroCondition({ children }: { children: ReactNode }) {
  const hp = useStore((s) => s.hp);
  const hpAt = useStore((s) => s.hpAt);
  const now = useNow();
  return <g data-hp={heroCondition(regenNow(hp, hpAt, HP_MAX, now).value)}>{children}</g>;
}
