import { useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Monster } from '../components/AreaScene';
import { shade } from '../components/art/util';
import { ISLANDS, ISLAND_MAP, REGIONS } from '../data';
import { FAMILY_LABEL, type BestiaryEntry, bestiaryEntries } from '../lib/bestiary';
import { isIslandUnlocked } from '../lib/game';
import { useStore } from '../store';
import type { Region } from '../types';

const REGION_IDS = Object.keys(REGIONS) as Region[];
const isRegion = (v: string | null): v is Region => !!v && (REGION_IDS as string[]).includes(v);

export default function Bestiary() {
  const completed = useStore((s) => s.completed);
  const defeatsMap = useStore((s) => s.defeats);
  const [params, setParams] = useSearchParams();
  const regionParam = params.get('region');
  const region = isRegion(regionParam) ? regionParam : null;

  const entries = useMemo(() => bestiaryEntries(completed, defeatsMap), [completed, defeatsMap]);
  const byIsland = useMemo(() => {
    const m = new Map<string, BestiaryEntry[]>();
    for (const e of entries) m.set(e.island.id, [...(m.get(e.island.id) ?? []), e]);
    return m;
  }, [entries]);
  const seen = entries.filter((e) => e.state !== 'unseen').length;
  const defeated = entries.filter((e) => e.state === 'defeated').length;
  const islands = ISLANDS.filter((i) => !region || i.region === region);

  const pick = (r: Region | null) => {
    // replace, so Back leaves the page instead of stepping through filter changes
    setParams(r ? { region: r } : {}, { replace: true });
  };

  return (
    <div className="bestiary-page">
      <header className="page-title window">
        <h1>Bestiary</h1>
        <p className="muted">
          Seen {seen}/{entries.length} · Defeated {defeated}/{entries.length}
        </p>
      </header>

      <div className="seg seg-wrap bestiary-filter" role="group" aria-label="Region">
        <button className={region === null ? 'on' : ''} aria-pressed={region === null} onClick={() => pick(null)} data-sfx="toggle">
          All
        </button>
        {REGION_IDS.map((r) => (
          <button key={r} className={region === r ? 'on' : ''} aria-pressed={region === r} onClick={() => pick(r)} data-sfx="toggle">
            {REGIONS[r].name}
          </button>
        ))}
      </div>

      <ul className="bestiary">
        {islands.map((island) => (
          <li key={island.id} className="window bestiary-area">
            <h2>
              <span aria-hidden="true">{island.emoji}</span> {island.name}
              {!isIslandUnlocked(completed, island) && <span className="tag">Sealed</span>}
            </h2>
            {(byIsland.get(island.id) ?? []).map((e) => (
              <Beast key={e.rank} entry={e} />
            ))}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Beast({ entry }: { entry: BestiaryEntry }) {
  const { island, rank, state } = entry;
  const unseen = state === 'unseen';
  const boss = rank === 'boss';
  const requires = island.requires.map((id) => ISLAND_MAP[id]?.name).filter(Boolean);
  return (
    <article className={`beast is-${state}`} aria-label={unseen ? `Unknown ${boss ? 'boss' : 'monster'}` : `${entry.name}${boss ? ', boss' : ''}`}>
      <svg viewBox="0 0 120 80" className="monster-preview" aria-hidden="true" focusable="false">
        <g transform={`translate(60 70) scale(${boss ? 1 : 1.7})`}>
          <Monster family={entry.family} c={shade(island.color, boss ? -0.5 : -0.2)} boss={boss} name={unseen ? '???' : entry.name} x={0} y={0} />
        </g>
      </svg>
      <div className="beast-text">
        <p className="eyebrow">{boss ? 'Boss' : 'Minion'}</p>
        <h3>{unseen ? '???' : entry.name}</h3>
        {unseen ? (
          <>
            <p className="muted small">Family ???</p>
            <p className="muted small">Sealed beyond {requires.join(' and ') || 'the road'}. Clear those roads to see what lurks here.</p>
          </>
        ) : (
          <>
            <p className="muted small">
              {FAMILY_LABEL[entry.family]} · {state === 'defeated' ? `Defeated ×${entry.defeats}` : 'Not yet defeated'}
              {state === 'defeated' && <span className="tag beast-tag">Defeated</span>}
            </p>
            <p className="small">{entry.lore}</p>
            {state === 'defeated' && entry.firstAt && <p className="muted small">First defeated {new Date(entry.firstAt).toLocaleDateString()}</p>}
          </>
        )}
      </div>
    </article>
  );
}
