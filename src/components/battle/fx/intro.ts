/**
 * Battle intro: "Hero VS Lag Slime".
 *
 * Two diagonal panels slide in from opposite edges, each with its fighter and name. VS lands with an impact and a
 * clash, the panels sweep away and the fighters take their places on the stage underneath. 1500 ms for a normal
 * battle, 2200 ms for a boss (ember colours, a BOSS tag, a heavier hit).
 *
 * Mount it on the battle block (stage, plates and question), so the question is hidden until it ends.
 *
 * Rules it keeps
 *  - any key, click or tap skips it at once. The input that skips is swallowed, and so is the click or key release
 *    that follows it for 400 ms, so a skip never answers the first question.
 *  - the end state is the same whether it plays out, is skipped or the tab is hidden: the overlay is gone, the
 *    fighters are at rest, nothing is left behind.
 *  - reduced motion: a still card, no movement, shown briefly (900 ms, boss 1200 ms) and skippable.
 *  - the artwork comes in through `IntroArt` (an SVG string), so new fighter models drop in without changing this file.
 *  - the overlay is decorative (aria-hidden children) with one visually hidden status line for screen readers.
 */
import { gsap } from 'gsap';
import type { SoundName, SoundOpts, TL } from './types';

/** one fighter's artwork: a complete `<svg viewBox="...">` string. The viewBox is the crop (feet at the bottom edge).
 *  Heroes face right and enemies face left; set `flip` when the artwork faces the other way. */
export interface IntroArt {
  svg: string;
  flip?: boolean;
}

export interface IntroOpts {
  heroName: string;
  enemyName: string;
  boss: boolean;
  art: { hero: IntroArt; enemy: IntroArt };
  reduced: boolean;
  /** the stage actors, so they can slide into place as the panels sweep away. Optional. */
  actors?: { hero: Element | null; monster: Element | null };
  sound?: (name: SoundName, opts?: SoundOpts) => void;
  /** playback speed multiplier (the preview's 1x / 0.5x / 0.25x) */
  speed?: number;
  /** phones shake less */
  phone?: boolean;
  /** the entrance beat: add the fighters' landing and threat to the timeline between `at` and `at + len` (seconds, 1x). Skipped under reduced motion. */
  beats?: (tl: TL, at: number, len: number) => void;
  /** put the fighters back at their rest poses (called when the intro ends, is skipped or is destroyed) */
  restore?: () => void;
}

export interface IntroHandle {
  /** resolves when the intro has ended, however it ended */
  done: Promise<void>;
  /** how it ended, or 'playing' */
  state: () => 'playing' | 'done' | 'skipped';
  /** end it now. `fromInput` swallows the click or key release that follows. */
  skip(fromInput?: boolean): void;
  /** remove everything (the end state is applied first) */
  destroy(): void;
  /** the animation, for tests and the preview scrubber */
  tl: TL | null;
  root: HTMLElement;
}

export const INTRO_MS = { regular: 1500, boss: 2200 } as const;
export const INTRO_REDUCED_MS = { regular: 900, boss: 1200 } as const;
const GUARD_MS = 400;

const SWALLOW_AFTER_SKIP = ['pointerup', 'mouseup', 'touchend', 'click', 'keyup', 'keypress', 'dblclick', 'contextmenu'] as const;
const SKIP_ON = ['pointerdown', 'mousedown', 'touchstart', 'keydown'] as const;

/**
 * The battle panel is usually taller than the window, so a card that covered all of it would put the fighters below the fold.
 * Keep the card inside the part of the panel the player can see (under the sticky top bar), and no taller than its fighters
 * need: they grow with the card's width, so extra height would only be empty space above them.
 */
function fitToScreen(root: HTMLElement, host: HTMLElement): void {
  const box = host.getBoundingClientRect();
  if (!box.height) return;
  const bar = document.querySelector('header')?.getBoundingClientRect().bottom ?? 0;
  const top = Math.max(0, Math.min(bar + 8 - box.top, box.height - MIN_CARD));
  const seen = window.innerHeight - 8 - (box.top + top);
  root.style.top = `${top}px`;
  root.style.bottom = 'auto';
  const wanted = box.width * (window.matchMedia('(max-width: 680px)').matches ? 1 : 0.5);
  root.style.height = `${Math.min(box.height - top, Math.max(MIN_CARD, Math.min(seen, wanted)))}px`;
}
/** px */
const MIN_CARD = 240;

export function playIntro(host: HTMLElement, o: IntroOpts): IntroHandle {
  const boss = o.boss;
  const heroName = o.heroName.trim() || 'Hero';
  const enemyName = o.enemyName.trim() || 'Enemy';
  const root = document.createElement('div');
  root.className = `gx-intro${boss ? ' is-boss' : ''}${o.reduced ? ' is-still' : ''}`;
  root.setAttribute('role', 'status');
  root.innerHTML = `
    <span class="gx-sr"></span>
    <div class="gx-intro-in" aria-hidden="true">
      <div class="gx-seam"></div>
      <div class="gx-ip gx-ip-l"><div class="gx-ip-art"></div><div class="gx-ip-name"><span></span></div></div>
      <div class="gx-ip gx-ip-r"><div class="gx-ip-art"></div><div class="gx-ip-name">${boss ? '<b class="gx-boss-tag">BOSS</b>' : ''}<span></span></div></div>
      <div class="gx-clash"></div>
      <div class="gx-vs"><span>VS</span></div>
      <div class="gx-sparks"></div>
    </div>`;
  const q = <T extends HTMLElement>(sel: string) => root.querySelector<T>(sel)!;
  q('.gx-sr').textContent = `${heroName} versus ${enemyName}.${boss ? ' Boss battle.' : ''}`;
  const left = q('.gx-ip-l');
  const right = q('.gx-ip-r');
  left.querySelector('.gx-ip-name span')!.textContent = heroName;
  right.querySelector('.gx-ip-name span')!.textContent = enemyName;
  const artL = left.querySelector<HTMLElement>('.gx-ip-art')!;
  const artR = right.querySelector<HTMLElement>('.gx-ip-art')!;
  artL.innerHTML = o.art.hero.svg;
  artR.innerHTML = o.art.enemy.svg;
  if (o.art.hero.flip) artL.classList.add('is-flip');
  if (o.art.enemy.flip) artR.classList.add('is-flip');
  fitToScreen(root, host);
  host.appendChild(root);
  // the card is shorter than the battle block: battle-fx.css hides what is below the stage until the panels sweep away
  host.dataset.intro = '';
  const uncover = () => delete host.dataset.intro;

  const inner = q('.gx-intro-in');
  const seam = q('.gx-seam');
  const vs = q('.gx-vs');
  const clash = q('.gx-clash');
  const sparksHost = q('.gx-sparks');
  const nameL = left.querySelector<HTMLElement>('.gx-ip-name')!;
  const nameR = right.querySelector<HTMLElement>('.gx-ip-name')!;
  const tag = right.querySelector<HTMLElement>('.gx-boss-tag');
  const actors = [o.actors?.hero, o.actors?.monster].filter((a): a is Element => !!a);

  let state: 'playing' | 'done' | 'skipped' = 'playing';
  let skipping = false;
  let guardUntil = 0;
  let tl: TL | null = null;
  let timer = 0;
  let resolveDone!: () => void;
  const done = new Promise<void>((res) => (resolveDone = res));
  const sound = (n: SoundName, opts?: SoundOpts) => {
    if (!skipping && !o.reduced) o.sound?.(n, opts);
  };

  /* ---- listeners: skip on any input, swallow what follows ---- */
  const swallow = (e: Event) => {
    e.stopImmediatePropagation();
    if (e.cancelable) e.preventDefault();
  };
  const onSkipInput = (e: Event) => {
    swallow(e);
    skip(true);
  };
  const onGuard = (e: Event) => {
    if (performance.now() < guardUntil) swallow(e);
  };
  const opts: AddEventListenerOptions = { capture: true, passive: false };
  for (const t of SKIP_ON) window.addEventListener(t, onSkipInput, opts);
  let guarding = false;
  let guardTimer = 0;
  const startGuard = () => {
    guardUntil = performance.now() + GUARD_MS;
    window.clearTimeout(guardTimer);
    guardTimer = window.setTimeout(stopGuard, GUARD_MS + 20);
    if (guarding) return;
    guarding = true;
    for (const t of [...SWALLOW_AFTER_SKIP, ...SKIP_ON]) window.addEventListener(t, onGuard, opts);
  };
  const stopGuard = () => {
    if (!guarding) return;
    guarding = false;
    for (const t of [...SWALLOW_AFTER_SKIP, ...SKIP_ON]) window.removeEventListener(t, onGuard, opts);
  };
  const onHidden = () => {
    if (document.hidden) skip(false);
  };
  document.addEventListener('visibilitychange', onHidden);

  function rest() {
    // the final state: panels gone, fighters at rest
    for (const a of actors) gsap.set(a, { x: 0, opacity: 1 });
  }

  function finish(how: 'done' | 'skipped') {
    if (state !== 'playing') return;
    state = how;
    window.clearTimeout(timer);
    for (const t of SKIP_ON) window.removeEventListener(t, onSkipInput, opts);
    document.removeEventListener('visibilitychange', onHidden);
    if (tl) {
      tl.kill();
      tl = null;
    }
    gsap.killTweensOf([root, inner, seam, vs, clash, left, right, artL, artR, nameL, nameR, tag, ...sparksHost.children, ...actors].filter(Boolean));
    rest();
    o.restore?.();
    uncover();
    root.remove();
    resolveDone();
  }

  function skip(fromInput = false) {
    if (state !== 'playing') return;
    skipping = true;
    if (fromInput) startGuard();
    // run the timeline to its end so everything it touches (the actors) lands on its final value
    tl?.progress(1, true);
    finish('skipped');
    // the window counts from when the work is done, not from the press, so a slow device still swallows the follow-up click
    if (fromInput) startGuard();
  }

  function destroy() {
    if (state === 'playing') skip(false);
    stopGuard();
    root.remove();
  }

  /* ---- reduced motion: a still card ---- */
  if (o.reduced) {
    for (const a of actors) gsap.set(a, { x: 0, opacity: 0 });
    gsap.set(vs, { opacity: 1 });
    tl = null;
    const ms = (boss ? INTRO_REDUCED_MS.boss : INTRO_REDUCED_MS.regular) / (o.speed ?? 1);
    timer = window.setTimeout(() => finish('done'), ms);
    return { done, state: () => state, skip, destroy, tl: null, root };
  }

  /* ---- the animation ---- */
  const T = boss
    ? { slide: 0.4, vsAt: 0.5, impact: 0.66, hold: 1.65, sweep: 0.42, end: 2.2 }
    : { slide: 0.28, vsAt: 0.3, impact: 0.4, hold: 1.0, sweep: 0.34, end: 1.5 };
  const shakePx = o.phone ? 3 : boss ? 5 : 3;
  const slideEase = boss ? 'power4.out' : 'power3.out';

  tl = gsap.timeline({ paused: false, defaults: { overwrite: false }, onComplete: () => finish('done') });
  tl.timeScale(o.speed ?? 1);
  // starting positions
  gsap.set(left, { xPercent: -108 });
  gsap.set(right, { xPercent: 108 });
  gsap.set(artL, { x: -70, opacity: 0 });
  gsap.set(artR, { x: 70, opacity: 0 });
  gsap.set([nameL, nameR], { opacity: 0 });
  gsap.set(nameL, { x: -26 });
  gsap.set(nameR, { x: 26 });
  gsap.set(vs, { opacity: 0, scale: boss ? 4.2 : 3.2 });
  gsap.set(seam, { opacity: 0 });
  gsap.set(clash, { opacity: 0, scaleX: 0.1 });
  if (tag) gsap.set(tag, { y: -22, opacity: 0, scale: 1.4 });
  for (const a of actors) {
    gsap.set(a, { x: a === actors[0] ? -26 : 26, opacity: 0 });
  }

  // 1. the panels come in
  tl.call(() => sound('swish', { dir: 'down', len: T.slide }), [], 0);
  tl.to(left, { xPercent: 0, duration: T.slide, ease: slideEase }, 0);
  tl.to(right, { xPercent: 0, duration: T.slide, ease: slideEase }, 0);
  tl.to(seam, { opacity: 1, duration: 0.1 }, T.slide * 0.6);
  tl.to(artL, { x: 0, opacity: 1, duration: T.slide + 0.08, ease: slideEase }, 0.04);
  tl.to(artR, { x: 0, opacity: 1, duration: T.slide + 0.08, ease: slideEase }, 0.04);
  tl.to([nameL, nameR], { x: 0, opacity: 1, duration: 0.2, ease: 'power2.out' }, T.slide * 0.45);

  // 2. VS lands
  tl.set(vs, { opacity: 1 }, T.vsAt);
  tl.to(vs, { scale: 1, duration: T.impact - T.vsAt, ease: 'power4.in' }, T.vsAt);
  tl.call(
    () => {
      sound(boss ? 'introStingBoss' : 'introSting');
      for (const s of Array.from(sparksHost.children)) s.remove();
      const n = boss ? 16 : 9;
      for (let i = 0; i < n; i++) {
        const s = document.createElement('i');
        s.className = 'gx-spark';
        sparksHost.appendChild(s);
        const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
        const d = (boss ? 90 : 62) * (0.6 + Math.random() * 0.7);
        gsap.fromTo(s, { x: 0, y: 0, opacity: 1, scale: 1 }, { x: Math.cos(a) * d, y: Math.sin(a) * d * 0.8, opacity: 0, scale: 0.3, duration: 0.34 + Math.random() * 0.14, ease: 'power2.out' });
      }
    },
    [],
    T.impact,
  );
  // the clash along the seam: a thin streak, never a full-screen flash
  tl.fromTo(clash, { opacity: 0.95, scaleX: 0.1 }, { scaleX: 1, duration: 0.1, ease: 'power3.out', immediateRender: false }, T.impact);
  tl.to(clash, { opacity: 0, duration: 0.2, ease: 'power1.in' }, T.impact + 0.08);
  tl.fromTo(seam, { filter: 'brightness(2.2)' }, { filter: 'brightness(1)', duration: 0.3, ease: 'power2.out', immediateRender: false }, T.impact);
  // a 60 ms freeze on the impact, then a short damped shake of the whole card
  const f = T.impact + 0.06;
  for (let i = 0; i < 5; i++) {
    const k = 1 - i / 5;
    tl.to(inner, { x: (i % 2 ? -1 : 1) * shakePx * k, y: (i % 2 ? 1 : -1) * shakePx * 0.5 * k, duration: 0.035, ease: 'none' }, f + i * 0.035);
  }
  tl.to(inner, { x: 0, y: 0, duration: 0.03 }, f + 0.18);
  tl.fromTo(vs, { scale: 1 }, { scale: 1.12, duration: 0.09, yoyo: true, repeat: 1, ease: 'sine.inOut', immediateRender: false }, f);
  if (tag) tl.to(tag, { y: 0, opacity: 1, scale: 1, duration: 0.18, ease: 'back.out(2.4)' }, boss ? T.vsAt - 0.12 : 0);
  // 3. a slow push while the names are read
  tl.to([artL, artR], { scale: 1.05, duration: T.hold - f - 0.2, ease: 'sine.out' }, f + 0.2);
  if (boss) {
    // a second, softer beat for the boss
    tl.fromTo(vs, { scale: 1 }, { scale: 1.08, duration: 0.12, yoyo: true, repeat: 1, ease: 'sine.inOut', immediateRender: false }, 1.2);
    tl.fromTo(seam, { filter: 'brightness(1.6)' }, { filter: 'brightness(1)', duration: 0.25, immediateRender: false }, 1.2);
  }

  // 4. the panels sweep away and the fighters take their places
  tl.call(uncover, [], T.hold);
  tl.call(() => sound('swish', { dir: 'up', len: T.sweep }), [], T.hold);
  tl.to(vs, { opacity: 0, scale: 1.5, duration: 0.14, ease: 'power2.in' }, T.hold);
  tl.to([nameL, nameR], { opacity: 0, duration: 0.12 }, T.hold);
  tl.to(left, { xPercent: -112, duration: T.sweep, ease: 'power3.in' }, T.hold + 0.04);
  tl.to(right, { xPercent: 112, duration: T.sweep, ease: 'power3.in' }, T.hold + 0.04);
  tl.to(seam, { opacity: 0, duration: 0.14 }, T.hold + 0.04);
  const enter = T.hold + 0.1;
  const enterLen = T.end - enter;
  actors.forEach((a, i) => tl!.to(a, { x: 0, opacity: 1, duration: Math.min(0.4, enterLen - 0.03), ease: 'power2.out' }, enter + i * 0.03));
  // the entrance beat: the hero lands in guard and the monster makes its threat while the panels clear
  o.beats?.(tl, enter + 0.1, T.end - 0.04 - (enter + 0.1));
  tl.to(root, { opacity: 0, duration: 0.05 }, T.end - 0.05);
  tl.call(() => finish('done'), [], T.end);
  // never leave the timeline shorter than its budget
  tl.set({}, {}, T.end);

  return { done, state: () => state, skip, destroy, tl, root };
}
