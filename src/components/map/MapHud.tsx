import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CHEST_CLOSED, useStore } from '../../store';
import { BagIcon, Bar, Portrait, QuestScrollIcon } from '../art';
import { useParty } from '../PartyPanel';
import ItemsWindow from '../menu/ItemsWindow';
import MapMenu from '../menu/MapMenu';
import BottomSheet from '../ui/BottomSheet';
import QuestsWindow from './QuestsWindow';

export type MapViewMode = 'map' | 'list';

/**
 * The hero's corner of the map: portrait, level and three slim bars, with the inventory, quests and menu buttons
 * underneath. It floats over the map, and sits above the cards in the list view.
 */
export default function MapHud({ view, onView, onShop, onMerchant }: { view: MapViewMode; onView: (v: MapViewMode) => void; onShop: () => void; onMerchant: () => void }) {
  const p = useParty(1000);
  const name = useStore((s) => s.name);
  const chestWaiting = useStore((s) => Object.values(s.chests).includes(CHEST_CLOSED));
  const [open, setOpen] = useState<null | 'inventory' | 'quests'>(null);
  const close = () => setOpen(null);
  const questsRef = useRef<HTMLButtonElement>(null);
  const state = p.hp.state;

  const rows = [
    { kind: 'hp' as const, title: 'HP', value: Math.round(p.hp.value), max: p.hp.max },
    { kind: 'mp' as const, title: 'MP', value: Math.round(p.mp.value), max: p.mp.max },
    { kind: 'exp' as const, title: 'EXP', value: Math.round(p.exp.value), max: p.exp.max },
  ];

  return (
    <div className="map-hud">
      <Link
        to="/profile"
        className={`map-hero is-${state}`}
        aria-label={`${name}, level ${p.exp.level}. ${rows.map((r) => `${r.title} ${r.value} of ${r.max}`).join(', ')}. Open Status.`}
        title="Open Status"
      >
        <Portrait who="hero" size={44} ko={state === 'ko'} />
        <span className="map-hero-body" aria-hidden="true">
          <span className="map-hero-head">
            <strong>{name}</strong>
            <em>LV {p.exp.level}</em>
          </span>
          {rows.map((r) => (
            <span key={r.kind} className="map-hero-row">
              <span>{r.title}</span>
              <Bar kind={r.kind} value={r.value} max={r.max} wounded={r.kind === 'hp' && state === 'wounded'} ko={r.kind === 'hp' && state === 'ko'} notches={false} />
              <span>
                {r.value}/{r.max}
              </span>
            </span>
          ))}
        </span>
      </Link>
      <div className="map-hud-actions">
        <button type="button" className="map-icon" onClick={() => setOpen('inventory')} aria-haspopup="dialog" data-sfx="confirm">
          <BagIcon size={24} />
          <span>Inventory</span>
          {chestWaiting && (
            <span className="map-icon-badge" role="img" aria-label="a chest is waiting">
              !
            </span>
          )}
        </button>
        <button ref={questsRef} type="button" className="map-icon" onClick={() => setOpen('quests')} aria-haspopup="dialog" data-sfx="confirm">
          <QuestScrollIcon size={24} />
          <span>Quests</span>
        </button>
        <MapMenu onShop={onShop} onMerchant={onMerchant} onItems={() => setOpen('inventory')} onQuests={() => setOpen('quests')} />
        {view === 'list' && (
          <button
            type="button"
            className="map-icon"
            onClick={() => {
              // this button goes away with the list: keep the keyboard focus in the overlay
              questsRef.current?.focus();
              onView('map');
            }}
          >
            <span className="map-icon-glyph" aria-hidden="true">
              🗺️
            </span>
            <span>Map</span>
          </button>
        )}
      </div>

      <BottomSheet open={open === 'inventory'} onClose={close} title="Inventory">
        <ItemsWindow
          onShop={() => {
            close();
            onShop();
          }}
        />
      </BottomSheet>
      <BottomSheet open={open === 'quests'} onClose={close} title="Quests">
        <QuestsWindow
          view={view}
          onView={(v) => {
            close();
            onView(v);
          }}
        />
      </BottomSheet>
    </div>
  );
}
