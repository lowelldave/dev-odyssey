import { useEffect, useRef } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import Celebration from './components/Celebration';
import Hud from './components/Hud';
import Onboarding from './components/Onboarding';
import ToastHost from './components/ui/Toast';
import BattlePage from './pages/BattlePage';
import Bestiary from './pages/Bestiary';
import Dashboard from './pages/Dashboard';
import IslandPage from './pages/IslandPage';
import Profile from './pages/Profile';
import QuestPage from './pages/QuestPage';
import WorldMap from './pages/WorldMap';
import { isTypingTarget, modalOpen, plainKey } from './lib/hotkeys';
import { type Sfx, sfx } from './lib/sound';
import { consumeRetroGrant, useStore } from './store';

export default function App() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  // the M hotkey is registered once, so it reads the current page through a ref
  const pathRef = useRef(pathname);
  pathRef.current = pathname;

  // RPG menu sounds: any button/link/option click blips; elements can pick a
  // different sound with data-sfx="confirm|back|toggle|none".
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      // clicking a <label> also fires a synthetic click on its <input>: count it once
      if ((e.target as Element | null)?.tagName === 'INPUT') return;
      const el = (e.target as Element | null)?.closest<HTMLElement>('[data-sfx], button, a, label.option, [role="link"], summary');
      if (!el || (el as HTMLButtonElement).disabled) return;
      const name = el.dataset.sfx ?? 'click';
      if (name !== 'none') sfx(name as Sfx);
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);
  // M opens the map menu from any page. Session-only flag: a refresh never reopens it.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!plainKey(e, 'm') || isTypingTarget(e.target)) return;
      // H, P, E and the digits stay the battle's
      if (pathRef.current.endsWith('/battle') || useStore.getState().battle) return;
      // sheets, the victory screen, the intro, the defeat modal and the phone drawer own the keyboard
      if (modalOpen() || document.querySelector('.hud.is-open')) return;
      e.preventDefault();
      if (pathRef.current !== '/') navigate('/');
      useStore.getState().requestMenu();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [navigate]);
  // another tab saved: pick up its state. Rehydrate merges over the current state, so session fields survive,
  // and it does not write back, so the two tabs cannot ping-pong.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'dev-odyssey-save' && e.newValue) void useStore.persist.rehydrate();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  // a battle still open on load was abandoned by a refresh: close it without recording anything
  // (HP already lost stays lost; a knockout revives), and never leave regeneration paused
  useEffect(() => {
    useStore.getState().endBattle();
    useStore.getState().expireMerchant();
  }, []);
  // a v3 save that just upgraded: say once what its past victories paid (the Campfire toast may replace it)
  useEffect(() => {
    const g = consumeRetroGrant();
    if (g > 0) {
      useStore.getState().showToast(`Your past victories earned ${g.toLocaleString()} gold. Visit the Item Shop near Web Village!`);
      sfx('coin');
    }
  }, []);
  // Campfire: on load and whenever the tab comes back, bridge a short gap in the streak with rest tokens
  useEffect(() => {
    const rest = () => {
      useStore.getState().expireMerchant();
      const days = useStore.getState().applyCampfire();
      if (days.length) {
        useStore.getState().showToast('You rested by the campfire. Your streak is safe.');
        sfx('campfire');
      }
    };
    rest();
    const onVisible = () => {
      if (document.visibilityState === 'visible') rest();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);
  // the opt-in pixel window skin
  const uiSkin = useStore((s) => s.uiSkin);
  useEffect(() => {
    document.documentElement.classList.toggle('skin-pixel', uiSkin === 'pixel');
    return () => document.documentElement.classList.remove('skin-pixel');
  }, [uiSkin]);
  useEffect(() => {
    window.scrollTo(0, 0);
    useStore.getState().dismissCelebration();
  }, [pathname]);

  return (
    <div className="app">
      <Hud />
      <main className="page">
        <Routes>
          <Route path="/" element={<WorldMap />} />
          <Route path="/island/:islandId" element={<IslandPage />} />
          <Route path="/island/:islandId/quest/:questId" element={<QuestPage />} />
          <Route path="/island/:islandId/quest/:questId/battle" element={<BattlePage />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/bestiary" element={<Bestiary />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Celebration />
      <Onboarding />
      <ToastHost />
    </div>
  );
}
