import type { CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { islandState } from '../lib/game';
import { mayEnter } from '../lib/gate';
import { useStore } from '../store';
import type { Island } from '../types';

/** A link to an area's quest board. While the area is sealed it stays put and says what to clear first. */
export default function AreaLink({ island, className, style, children }: { island: Island; className?: string; style?: CSSProperties; children: ReactNode }) {
  const sealed = useStore((s) => islandState(s.completed, island) === 'locked');
  return (
    <Link
      to={`/island/${island.id}`}
      className={className}
      style={style}
      aria-disabled={sealed || undefined}
      data-sfx={sealed ? 'none' : undefined}
      onClick={(e) => {
        if (!mayEnter(island)) e.preventDefault();
      }}
    >
      {children}
    </Link>
  );
}
