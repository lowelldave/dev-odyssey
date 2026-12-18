import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ISLAND_MAP } from '../../data';
import { bestiaryEntries } from '../../lib/bestiary';
import { formatLeaves, nextQuests } from '../../lib/game';
import { isTypingTarget, plainKey } from '../../lib/hotkeys';
import { sfx } from '../../lib/sound';
import { useMerchant } from '../../lib/useMerchant';
import { useStore } from '../../store';
import { BagIcon, CampfireIcon, InnIcon, QuestScrollIcon, SaveIcon, ShopIcon } from '../art';
import MapGlyph from '../map/MapGlyph';
import BottomSheet from '../ui/BottomSheet';
import type { CommandItem } from '../ui/CommandMenu';
import CommandMenu from '../ui/CommandMenu';
import CampfireWindow from './CampfireWindow';
import SaveDialog from './SaveDialog';

type View = 'menu' | 'campfire' | 'save' | 'inn';
const TITLES: Record<View, string> = { menu: 'Menu', campfire: 'Campfire', save: 'Save', inn: 'Wayside Inn' };

/** The map command menu: Continue, Quests, Inventory, Shop, Campfire, Save and (only while an offer exists) Inn. */
export default function MapMenu({ onShop, onMerchant, onItems, onQuests }: Record<'onShop' | 'onMerchant' | 'onItems' | 'onQuests', () => void>) {
  const merchant = useMerchant();
  const [view, setView] = useState<View | null>(null);
  const completed = useStore((s) => s.completed);
  const innOffer = useStore((s) => s.innOffer);
  const redeemInn = useStore((s) => s.redeemInn);
  const showToast = useStore((s) => s.showToast);
  const gold = useStore((s) => s.gold);
  const defeatsMap = useStore((s) => s.defeats);
  const menuRequest = useStore((s) => s.menuRequest);
  const clearMenuRequest = useStore((s) => s.clearMenuRequest);
  const navigate = useNavigate();
  const next = nextQuests(completed, 1)[0];
  const close = () => setView(null);
  const entries = bestiaryEntries(completed, defeatsMap);
  const defeatedCount = entries.filter((e) => e.state === 'defeated').length;

  // M (from App) asks for the menu; this also fires on mount after the hotkey navigated to the map
  useEffect(() => {
    if (!menuRequest) return;
    setView('menu');
    clearMenuRequest();
  }, [menuRequest, clearMenuRequest]);

  // while the menu is open, M closes it again (the global handler stands down for any open dialog)
  const open = view !== null;
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (!plainKey(e, 'm') || isTypingTarget(e.target)) return;
      e.preventDefault();
      setView(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  const items: CommandItem[] = [
    { id: 'continue', label: 'Continue', detail: next ? next.quest.title : 'Nothing left to do', icon: <span aria-hidden="true">▶</span>, disabled: !next, reason: 'Every quest is cleared' },
    { id: 'quests', label: 'Quests', detail: 'Your current quest and every open area', icon: <QuestScrollIcon size={20} /> },
    { id: 'items', label: 'Inventory', detail: 'Potions, ethers, shields, tents, rest tokens and Tomes', icon: <BagIcon size={20} /> },
    { id: 'shop', label: 'Shop', detail: `${gold.toLocaleString()} gold · potions, ethers, shields, tents`, icon: <ShopIcon size={20} /> },
    ...(merchant
      ? [
          {
            id: 'merchant',
            label: 'Merchant',
            detail: `25% off at ${ISLAND_MAP[merchant.islandId]?.name} · leaves in ${formatLeaves(merchant.leftMs)}`,
            badge: '%',
            icon: <ShopIcon size={20} />,
          },
        ]
      : []),
    { id: 'bestiary', label: 'Bestiary', detail: `${defeatedCount}/${entries.length} defeated`, icon: <span aria-hidden="true">📖</span> },
    { id: 'campfire', label: 'Campfire', detail: 'Protects your streak', icon: <CampfireIcon size={20} /> },
    { id: 'save', label: 'Save', detail: 'Write or load a Save Scroll', icon: <SaveIcon size={20} /> },
    ...(innOffer ? [{ id: 'inn', label: 'Inn', detail: 'Rest: +50 HP, +30 MP', badge: '!', icon: <InnIcon size={20} /> }] : []),
  ];

  const pick = (id: string) => {
    if (id === 'continue' && next) {
      close();
      navigate(`/island/${next.island.id}/quest/${next.quest.id}`);
    } else if (id === 'quests') {
      close();
      onQuests();
    } else if (id === 'items') {
      close();
      onItems();
    } else if (id === 'shop') {
      close();
      onShop();
    } else if (id === 'merchant') {
      close();
      onMerchant();
    } else if (id === 'bestiary') {
      close();
      navigate('/bestiary');
    } else if (id === 'campfire' || id === 'save' || id === 'inn') {
      sfx('confirm');
      setView(id);
    }
  };

  const innIsland = innOffer ? ISLAND_MAP[innOffer.islandId] : undefined;

  return (
    <>
      <button type="button" className="map-icon" onClick={() => setView('menu')} aria-haspopup="dialog" aria-keyshortcuts="M" aria-label={innOffer ? 'Menu, a wayside Inn is open' : 'Menu'} title="Menu (M)" data-sfx="confirm">
        <MapGlyph name="menu" size={26} />
        {innOffer && (
          <span className="map-icon-badge" aria-hidden="true">
            !
          </span>
        )}
      </button>
      <BottomSheet open={view !== null} onClose={close} title={view ? TITLES[view] : 'Menu'} focusKey={view ?? ''}>
        {view === 'menu' && <CommandMenu items={items} onSelect={pick} onCancel={close} label="Map menu" memoryKey="map" autoFocus numberKeys />}
        {view === 'menu' && (
          <p className="muted small menu-hint">
            Press <kbd className="kbd">M</kbd> on any page to open this menu · <kbd className="kbd">Esc</kbd> closes it
          </p>
        )}
        {view && view !== 'menu' && (
          <button className="btn btn-ghost btn-sm" onClick={() => setView('menu')} data-sfx="back" data-autofocus={view !== 'inn' ? '' : undefined}>
            ◀ Menu
          </button>
        )}
        {view === 'campfire' && <CampfireWindow />}
        {view === 'save' && <SaveDialog />}
        {view === 'inn' && (
          <div>
            {innOffer ? (
              <>
                <p>
                  A wayside Inn is open near {innIsland?.name ?? 'the road'}. Rest here for <strong>+50 HP and +30 MP</strong> (up to your maximum). It
                  closes when your next battle starts.
                </p>
                <div className="btn-row">
                  <button
                    className="btn btn-primary"
                    data-sfx="none"
                    data-autofocus
                    onClick={() => {
                      if (redeemInn()) {
                        sfx('inn');
                        showToast('You rested at the wayside inn. HP and MP restored.');
                        close();
                      }
                    }}
                  >
                    🛏️ Rest
                  </button>
                  <button className="btn" onClick={() => setView('menu')} data-sfx="back">
                    Not now
                  </button>
                </div>
              </>
            ) : (
              <p className="muted">The wayside Inn has closed.</p>
            )}
          </div>
        )}
      </BottomSheet>
    </>
  );
}
