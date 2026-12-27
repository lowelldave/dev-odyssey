/**
 * useBattleFx: drives the battle stage's animations (BattleStage) with the GSAP effects engine.
 *
 *  - The engine (GSAP, timelines, particles, intro, rig tables) is a separate chunk, loaded by `preloadBattleFx()` or on
 *    first mount. The map and the lessons never download it.
 *  - If the chunk fails to load, or has not arrived when an effect is asked for, `play` shows the outcome only (bars, number,
 *    sound) and the battle continues. No error is thrown or shown.
 *  - Reduced motion (`useReducedMotion()`): the engine shows its still version (icon and number, about 1 s, no shake, flash,
 *    zoom or particles).
 *  - A hidden tab skips the running effect to its end state; the engine's ticker and particle loop pause with the tab.
 *  - Everything is torn down on unmount (timelines, particles, listeners, the intro). StrictMode's second mount is safe.
 *
 * `play` always leaves the bars, state and sprites in the effect's final state, even when it is skipped, cut or interrupted.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { HeroCondition } from '../../lib/battle';
import { useReducedMotion } from '../../lib/motion';
import { prepareSlashes } from '../../lib/slashsynth';
import { battleSfx } from '../../lib/sound';
import { clearStatic, staticOutcome } from './fx/fallback';
import { layoutStage } from './fx/stageConsts';
import type { BattleFx } from './fx/controller';
import type { IntroHandle } from './fx/intro';
import type { BarsApi, EffectId, Family, PlayOpts } from './fx/types';

export type { BarsApi, EffectId, Family, PlayOpts };

/* ---------------------------------------------------------------- the engine chunk */

type Engine = typeof import('./fx/engine');
let enginePromise: Promise<Engine | null> | null = null;

/** Start loading the effects chunk (safe to call many times). Call it when a battle or the prep panel opens. */
export function preloadBattleFx(): Promise<Engine | null> {
  prepareSlashes();
  if (!enginePromise) {
    enginePromise = import('./fx/engine').catch(() => {
      enginePromise = null; // a later battle may try again
      return null;
    });
  }
  return enginePromise;
}

/* ---------------------------------------------------------------- the hook */

export interface UseBattleFxOptions {
  /** the monster on stage: the same values BattleStage is given */
  family: Family;
  boss: boolean;
  color: string;
  /**
   * The three bars. `value`/`max` read the current numbers; `setText(part, v)` is called when an effect starts (the number
   * the bar will show) and `setBar(part, v, flash?)` on the impact frame (the fill moves and flashes). Keep the object
   * stable or not: the hook always uses the latest one.
   */
  bars: BarsApi;
  /** a shield is equipped: the ring stays up between effects */
  shield?: boolean;
  /** the monster is charging a critical: its aura stays up */
  charging?: boolean;
  /** how battered the hero is (heroCondition): his stance and breathing between effects */
  condition?: HeroCondition;
  /** breathing and sway between effects (default true; never under reduced motion) */
  idle?: boolean;
}

export interface IntroRequest {
  heroName: string;
  enemyName: string;
}

export interface BattleFxApi {
  /** pass to <BattleStage ref={fx.stageRef} /> */
  stageRef: (el: HTMLDivElement | null) => void;
  /** 'loading' until the chunk arrives, 'failed' if it could not load (outcome-only effects) */
  status: 'loading' | 'ready' | 'failed';
  preload: () => void;
  /**
   * Play one effect. Whatever was running is cut first (its end state lands). Resolves when the effect has ended, been
   * skipped or cut. After a knockout or a defeated monster the stage is reset first, so a new effect starts from a standing hero.
   */
  play: (id: EffectId, opts?: PlayOpts) => Promise<void>;
  /** jump the running effect to its end state, silently (Next, a potion, leaving). Bars and sprites are final. */
  finish: () => void;
  /** finish, then remove every prop and number of an unfinished effect */
  cancel: () => void;
  /** back to the resting stage (a new battle on the same stage). Clears shield and charge; set them again after. */
  reset: () => void;
  /**
   * The "Hero VS Enemy" intro, mounted on `host` (the `.battle` block, position: relative). Resolves when it ends however it
   * ends (1500 ms, boss 2200 ms; skipped by any key or tap; still card under reduced motion). Resolves at once if the engine
   * is unavailable.
   */
  intro: (host: HTMLElement, who: IntroRequest) => Promise<void>;
  /** end the intro now */
  skipIntro: () => void;
  /** the monster is charging (aura up, still) or not (aura gone) */
  setCharging: (on: boolean) => void;
  setShield: (on: boolean) => void;
  /** what the stage shows now */
  state: () => { shield: boolean; charging: boolean; heroKo: boolean; monsterGone: boolean };
}

const PHONE = '(max-width: 680px)';

export function useBattleFx(opts: UseBattleFxOptions): BattleFxApi {
  const reduced = useReducedMotion();
  const optsRef = useRef(opts);
  optsRef.current = opts;
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  const [stageEl, setStageEl] = useState<HTMLDivElement | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const fxRef = useRef<BattleFx | null>(null);
  const engineRef = useRef<Engine | null>(null);
  const introRef = useRef<IntroHandle | null>(null);
  const timers = useRef(new Set<number>());
  const pending = useRef(new Set<() => void>());
  const waiting = useRef(new Set<(fx: BattleFx | null) => void>());
  // the engine chunk failed to load: nothing will ever arrive, so callers must not wait for it
  const failed = useRef(false);
  const staticState = useRef({ shield: false, charging: false, heroKo: false, monsterGone: false });
  const stageRef = useCallback((el: HTMLDivElement | null) => setStageEl(el), []);

  // the bars the engine sees always read the latest options
  const barsProxy = useMemo<BarsApi>(
    () => ({
      value: (p) => optsRef.current.bars.value(p),
      max: (p) => optsRef.current.bars.max(p),
      setText: (p, v) => optsRef.current.bars.setText(p, v),
      setBar: (p, v, f) => optsRef.current.bars.setBar(p, v, f),
    }),
    [],
  );

  useEffect(() => {
    if (!stageEl) return;
    let cancelled = false;
    let fx: BattleFx | null = null;
    let ro: ResizeObserver | null = null;
    let mq: MediaQueryList | null = null;
    const onPhone = () => fx?.setPhone(!!mq?.matches);
    const onVisible = () => {
      if (document.hidden) fx?.skip();
    };
    const onResize = () => (fx ? fx.layout() : layoutStage(stageEl));
    setStatus('loading');
    failed.current = false;
    layoutStage(stageEl);
    if (typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(onResize);
      ro.observe(stageEl);
    }
    document.addEventListener('visibilitychange', onVisible);

    void preloadBattleFx().then((engine) => {
      if (cancelled) return;
      if (!engine) {
        failed.current = true;
        setStatus('failed');
        waiting.current.forEach((w) => w(null));
        waiting.current.clear();
        return;
      }
      try {
        const refs = engine.collectRefs(stageEl);
        const particles = engine.createParticleLayer(refs.canvas, stageEl);
        const asset = (name: string) => stageEl.querySelector(`[data-fx="asset-${name}"]`)?.innerHTML ?? '';
        fx = new engine.BattleFx({ refs, bars: barsProxy, particles, sound: battleSfx, assets: { potion: asset('potion'), ether: asset('ether'), shield: asset('shield') } });
        engineRef.current = engine;
        fxRef.current = fx;
        const o = optsRef.current;
        mq = typeof matchMedia === 'function' ? matchMedia(PHONE) : null;
        mq?.addEventListener('change', onPhone);
        fx.setPhone(!!mq?.matches);
        fx.setReduced(reducedRef.current);
        fx.setCondition(o.condition ?? 0);
        fx.setIdle(o.idle ?? true);
        fx.setFamily(o.family, o.boss, o.color);
        fx.setShield(!!o.shield);
        fx.setCharging(!!o.charging);
        fx.layout();
        setStatus('ready');
        waiting.current.forEach((w) => w(fx));
        waiting.current.clear();
      } catch {
        fx = null;
        fxRef.current = null;
        failed.current = true;
        setStatus('failed');
        waiting.current.forEach((w) => w(null));
        waiting.current.clear();
      }
    });

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      mq?.removeEventListener('change', onPhone);
      ro?.disconnect();
      introRef.current?.destroy();
      introRef.current = null;
      try {
        fx?.dispose();
      } catch {
        /* the stage is going away */
      }
      fxRef.current = null;
      timers.current.forEach((t) => window.clearTimeout(t));
      timers.current.clear();
      pending.current.forEach((r) => r());
      pending.current.clear();
      waiting.current.forEach((w) => w(null));
      waiting.current.clear();
    };
    // the stage element is the lifetime of the engine instance
  }, [stageEl, barsProxy]);

  // follow the props the stage depends on
  useEffect(() => {
    fxRef.current?.setReduced(reduced);
  }, [reduced, status]);
  useEffect(() => {
    fxRef.current?.setFamily(opts.family, opts.boss, opts.color);
  }, [opts.family, opts.boss, opts.color, status]);
  useEffect(() => {
    fxRef.current?.setShield(!!opts.shield);
  }, [opts.shield, status]);
  useEffect(() => {
    fxRef.current?.setCharging(!!opts.charging);
  }, [opts.charging, status]);
  useEffect(() => {
    fxRef.current?.setCondition(opts.condition ?? 0);
  }, [opts.condition, status]);
  useEffect(() => {
    fxRef.current?.setIdle(opts.idle ?? true);
  }, [opts.idle, status]);

  return useMemo<BattleFxApi>(() => {
    const whenReady = (): Promise<BattleFx | null> =>
      new Promise((resolve) => {
        if (fxRef.current) return resolve(fxRef.current);
        if (failed.current) return resolve(null);
        const t = window.setTimeout(() => {
          waiting.current.delete(w);
          resolve(null);
        }, 1500);
        const w = (f: BattleFx | null) => {
          window.clearTimeout(t);
          resolve(f);
        };
        waiting.current.add(w);
      });
    return {
      stageRef,
      status,
      preload: () => void preloadBattleFx(),
      play(id, o = {}) {
        const fx = fxRef.current;
        if (!fx) {
          // no engine (yet, or at all): the outcome without the animation
          const st = staticState.current;
          if (id === 'heroKo' || id === 'enemyFinish') st.heroKo = true;
          if (id === 'finish' || id === 'enemyLeave') st.monsterGone = true;
          if (id === 'shieldDeploy') st.shield = true;
          if (id === 'shieldBlock' || id === 'shieldBlockCrit') st.shield = false;
          const stage = stageEl;
          const numbersEl = stage?.querySelector<HTMLElement>('[data-fx="numbers"]') ?? null;
          clearStatic(numbersEl, timers.current); // a new outcome replaces the last one at once
          staticOutcome(stage, numbersEl, barsProxy, id, o, optsRef.current.boss, timers.current);
          return Promise.resolve();
        }
        if (fx.state.monsterGone || fx.state.heroKo) fx.reset();
        fx.play(id, o);
        return new Promise<void>((resolve) => {
          pending.current.add(resolve);
          fx.whenDone(() => {
            pending.current.delete(resolve);
            resolve();
          });
        });
      },
      finish: () => (fxRef.current ? fxRef.current.skip() : clearStatic(stageEl?.querySelector<HTMLElement>('[data-fx="numbers"]') ?? null, timers.current)),
      cancel: () => (fxRef.current ? fxRef.current.cut() : clearStatic(stageEl?.querySelector<HTMLElement>('[data-fx="numbers"]') ?? null, timers.current)),
      reset: () => fxRef.current?.reset(),
      async intro(host, who) {
        const fx = await whenReady();
        const engine = engineRef.current;
        if (!fx || !engine || !stageEl) return;
        introRef.current?.destroy();
        const o = optsRef.current;
        const handle = engine.playIntro(host, {
          heroName: who.heroName,
          enemyName: who.enemyName,
          boss: o.boss,
          art: engine.introArt(stageEl, o.family, o.boss),
          reduced: reducedRef.current,
          actors: { hero: fx.refs.hero, monster: fx.refs.monster },
          sound: battleSfx,
          phone: !!matchMedia(PHONE).matches,
          beats: (tl, at, len) => fx.introBeats(tl, at, len),
          restore: () => fx.introRestore(),
        });
        introRef.current = handle;
        await handle.done;
        if (introRef.current === handle) introRef.current = null;
      },
      skipIntro: () => introRef.current?.skip(false),
      setCharging: (on) => {
        staticState.current.charging = on;
        fxRef.current?.setCharging(on);
      },
      setShield: (on) => {
        staticState.current.shield = on;
        fxRef.current?.setShield(on);
      },
      state: () => fxRef.current?.state ?? staticState.current,
    };
  }, [stageRef, status, stageEl, barsProxy]);
}
