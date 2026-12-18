import type { ReactNode } from 'react';
import { Portrait } from './Portrait';

/** Hint card shown after a hint is bought: mini Sage portrait + text. Style: .jr-hint-card (works on paper and on blue windows). */
export function HintCard({ children }: { children: ReactNode }) {
  return (
    <div className="jr-hint-card" role="note">
      <Portrait who="sage" size={32} />
      <p>{children}</p>
    </div>
  );
}
