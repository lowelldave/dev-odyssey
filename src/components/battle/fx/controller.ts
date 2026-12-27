/**
 * The battle's effect controller (becomes useBattleFx). One per battle.
 *
 *  play(id)   starts an effect, first cutting whatever is still running
 *  skip()     jumps the running effect to its end state, silently (Next, a potion, leaving the page)
 *  cut()      skip + remove every prop and floating number
 *  reset()    back to the resting stage (a new battle)
 *
 * "Cut" never leaves a prop behind: props are tracked when created, and the end state is always what the
 * timeline's last frame renders, so bars, sprites and state are right even when nobody watched the effect.
 */
import { gsap } from 'gsap';
import { RING, auraSize, monRig } from './geometry';
import { layoutStage, placePop } from './stageConsts';
import { build, finishRate } from './timelines';
import { HERO_RIG } from '../models/rig';
import { HERO_REST_POS, bindActor, poseTo, restoreActor, type Actor } from './rigs';
import { buildCutIn, buildShout, type Overlay } from './shout';
import type { HeroCondition } from '../../../lib/battle';
import { buildIdle, heroRest } from './idle';
import { HP, full, setFace, travel } from './moves';
import { monGesture } from './enemy';
import { FINISH_WORDS, critWord, prime } from './fxkit';
import type { ParticleLayer, BurstOpts } from './particles';
import type { BarsApi, EffectId, Family, FxContext, PlayOpts, PopOpts, Pt, ShoutOpts, SoundName, SoundOpts, StageRefs, TL } from './types';

const SVGNS = 'http://www.w3.org/2000/svg';

export interface ControllerOpts {
  refs: StageRefs;
  bars: BarsApi;
  particles: ParticleLayer;
  /** plays a synthesised sound; the controller never calls it while skipping */
  sound: (name: SoundName, opts?: SoundOpts) => void;
  assets?: FxContext['assets'];
}

/**
 * The playback speed of the hero's attacks. Their timelines are written in effect time; this is how fast they run on
 * screen (a 2.5 s finishing blow lasts about 3.85 s). Every other effect runs at 1, except the enemy's finishing blow.
 */
const HERO_PACE = 0.65;
const HERO_ATTACKS: ReadonlySet<EffectId> = new Set<EffectId>(['heroNormal', 'heroCrit', 'finish']);
/** the enemy's finishing blow is slower than its other attacks, so it carries more weight */
const ENEMY_FINISH_PACE = 0.8;

export class BattleFx implements FxContext {
  refs: StageRefs;
  bars: BarsApi;
  family: Family = 'slime';
  boss = false;
  tint = '#4fb3bf';
  phone = false;
  /** playback speed asked for (the preview's slow motion) */
  private baseSpeed = 1;
  /** the running effect's own pace */
  private pace = 1;
  /** slow motion inside an effect (1 = none) */
  private slow = 1;
  get speed(): number {
    return this.baseSpeed * this.pace * this.slow;
  }
  skipping = false;
  state = { shield: false, charging: false, heroKo: false, monsterGone: false };
  assets: FxContext['assets'];

  private particles: ParticleLayer;
  private soundFn: (name: SoundName, opts?: SoundOpts) => void;
  private reducedMotion = false;
  private props = new Set<Element>();
  private numbers = new Set<HTMLElement | SVGElement>();
  private tails = new Set<TL>();
  private active: TL | null = null;
  private chargeLoop: TL | null = null;
  private lastCut: 'up' | 'down' = 'up';
  private doneCbs: Array<() => void> = [];
  /** the jointed models: the hero, and the monster currently on stage */
  hero: Actor;
  mon!: Actor;
  private monActors = new Map<string, Actor>();
  /** idle motion (breathing, sway) runs between effects when on */
  idleOn = false;
  private idleTls: TL[] = [];
  /** how battered the hero is: he rests lower and breathes harder (the wear itself is CSS) */
  private condition: HeroCondition = 0;
  /** the hero stands (or may still stand) in a sagging rest pose */
  private sagging = false;
  private onVis = () => {
    this.idleTls.forEach((t) => (document.hidden ? t.pause() : t.play()));
  };

  constructor(o: ControllerOpts) {
    this.refs = o.refs;
    this.bars = o.bars;
    this.particles = o.particles;
    this.soundFn = o.sound;
    this.assets = o.assets ?? {};
    this.hero = bindActor(this.refs.hero, this.refs.heroStand, HERO_RIG, HERO_REST_POS);
    document.addEventListener('visibilitychange', this.onVis);
    this.layout();
    this.layoutAura();
    void this.warmWords();
  }

  /**
   * Play the big words and the close-up once, all but invisible, while the intro covers the stage: letters and art this large are
   * used nowhere else, and drawing them for the first time in the middle of an attack would drop frames.
   */
  private async warmWords(): Promise<void> {
    try {
      await document.fonts?.load('700 30px Quantico', 'CRITICAL FINISHING BLOW');
    } catch {
      /* the fallback font is drawn instead */
    }
    if (!this.refs.numbers.isConnected) return;
    const drafts = [buildShout(this.refs, { ...critWord('monster'), still: this.reducedMotion }), buildShout(this.refs, { ...FINISH_WORDS, still: this.reducedMotion })];
    if (!this.reducedMotion) drafts.push(buildCutIn(this.refs, 0.5));
    // the whole animation runs, not one picture of it: the letters are drawn at many sizes on their way in
    for (const d of drafts) {
      d.els.forEach((e) => (e.style.opacity = '0.01'));
      this.overlay(d);
    }
  }

  /* ---- FxContext ---- */

  sound(name: SoundName, opts?: SoundOpts): void {
    if (this.skipping || this.reducedMotion) return;
    // a swing sound lasts as long as the swing does on screen
    this.soundFn(name, opts?.len ? { ...opts, len: opts.len / this.speed } : opts);
  }

  freeze(ms: number): void {
    if (this.skipping) return;
    this.particles.freeze(ms);
  }

  burst(o: BurstOpts): void {
    if (this.skipping || this.reducedMotion) return;
    this.particles.burst({ ...o, count: Math.round(o.count) });
  }

  svg<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, layer: 'front' | 'back' = 'front', parent?: Element): SVGElementTagNameMap[K] {
    const el = document.createElementNS(SVGNS, tag) as SVGElementTagNameMap[K];
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    if (parent) parent.appendChild(el);
    else {
      this.refs[layer].appendChild(el);
      this.props.add(el);
    }
    return el;
  }

  svgMarkup(markup: string, layer: 'front' | 'back' = 'front'): SVGGElement {
    const g = this.svg('g', { opacity: 0 }, layer);
    g.innerHTML = markup;
    return g;
  }

  /** markup drawn INSIDE an existing element (a model part), tracked like any prop so a cut or reset removes it */
  svgMarkupIn(markup: string, parent: Element): SVGGElement {
    const g = document.createElementNS(SVGNS, 'g');
    g.setAttribute('opacity', '0');
    g.setAttribute('data-svg-origin', '0 0');
    g.innerHTML = markup;
    parent.appendChild(g);
    this.props.add(g);
    return g;
  }

  px(): number {
    const { clientWidth: w, clientHeight: h } = this.refs.stage;
    return Math.min(w / 300, h / 150) || 1;
  }

  pop(text: string, at: Pt, o: PopOpts = {}): void {
    if (this.skipping) return;
    const kind = o.kind ?? 'hit';
    const el = document.createElement('span');
    el.className = `jr-dmg gx-pop gx-pop-${kind}${o.big ? ' is-big' : ''}`;
    el.setAttribute('aria-hidden', 'true');
    el.style.left = `calc(var(--gx-ox, 0px) + var(--gx-s, 1px) * ${at.x})`;
    el.style.top = `calc(var(--gx-oy, 0px) + var(--gx-s, 1px) * ${at.y})`;
    if (o.tag) {
      const t = document.createElement('span');
      t.className = 'gx-pop-tag';
      t.textContent = o.tag;
      el.appendChild(t);
    }
    const n = document.createElement('span');
    n.className = 'gx-pop-num';
    n.textContent = text;
    el.appendChild(n);
    this.refs.numbers.appendChild(el);
    this.numbers.add(el);
    // keep the whole number (and its tag) inside the stage; `rise` is how far it may still float up
    const rise = placePop(this.refs.stage, el, at, !!o.big || kind === 'crit');
    const tl = gsap.timeline();
    const done = () => {
      el.remove();
      this.numbers.delete(el);
      this.tails.delete(tl);
    };
    gsap.set(el, { xPercent: -50, yPercent: -100 });
    if (o.still || this.reducedMotion) {
      tl.set(el, { opacity: 1 }, 0).to({}, { duration: 1 }).call(done);
    } else {
      const life = o.life ?? 0.55;
      tl.fromTo(el, { scale: 0.6, y: Math.min(6, rise), opacity: 0 }, { scale: o.big ? 1.3 : 1.15, y: -Math.min(4, rise), opacity: 1, duration: 0.09, ease: 'back.out(2)' });
      tl.to(el, { scale: 1, duration: 0.08 });
      tl.to(el, { y: -rise, opacity: 0, duration: life, ease: 'power1.in' }, '+=0.12');
      tl.call(done);
    }
    this.tail(tl);
  }

  shout(o: ShoutOpts): void {
    if (this.skipping) return;
    this.overlay(buildShout(this.refs, { ...o, still: o.still || this.reducedMotion }));
  }

  cutIn(life: number): void {
    if (this.skipping || this.reducedMotion) return;
    this.overlay(buildCutIn(this.refs, life));
  }

  /** an overlay lives like a number: it follows the effect's speed, goes when it ends and goes when the effect is cut */
  private overlay({ els, tl }: Overlay): void {
    els.forEach((e) => this.numbers.add(e));
    tl.call(() => {
      els.forEach((e) => {
        e.remove();
        this.numbers.delete(e);
      });
      this.tails.delete(tl);
    });
    this.tail(tl);
  }

  tail(tl: TL): void {
    tl.timeScale(this.speed);
    this.tails.add(tl);
  }

  hold(loop: TL): void {
    this.chargeLoop?.kill();
    this.chargeLoop = loop;
  }

  monsterInFront(on: boolean): void {
    const { hero, monster } = this.refs;
    if (on) {
      if (hero.nextElementSibling !== monster) hero.after(monster);
    } else if (monster.nextElementSibling !== hero) hero.before(monster);
  }

  endCharge(): void {
    this.chargeLoop?.kill();
    this.chargeLoop = null;
    this.state.charging = false;
  }

  /* ---- stage state the battle sets directly ---- */

  setFamily(family: Family, boss: boolean, tint: string): void {
    this.stopIdle();
    this.family = family;
    this.boss = boss;
    this.tint = tint;
    const key = `${family}-${boss ? 'boss' : 'minion'}`;
    let a = this.monActors.get(key);
    if (!a) {
      const g = this.refs.monster.querySelector(`g[data-variant="${key}"]`);
      if (!g) throw new Error(`no monster model for ${key}`);
      a = bindActor(this.refs.monster, g, monRig(family, boss));
      this.monActors.set(key, a);
    }
    this.mon = a;
    this.layoutAura();
    this.startIdle();
  }

  setReduced(on: boolean): void {
    this.reducedMotion = on;
  }

  setPhone(on: boolean): void {
    this.phone = on;
  }

  setSpeed(s: number): void {
    this.baseSpeed = s;
    this.applySpeed();
    this.chargeLoop?.timeScale(s);
  }

  /** the running effect, its numbers and its particles all follow `speed` */
  private applySpeed(): void {
    this.particles.setSpeed(this.speed);
    this.active?.timeScale(this.speed);
    this.tails.forEach((t) => t.timeScale(this.speed));
  }

  /** a shield is equipped: show the ring with no effect */
  setShield(on: boolean): void {
    this.state.shield = on;
    gsap.set(this.refs.shieldRing, { opacity: on ? 1 : 0, scale: 1, svgOrigin: `${RING.x} ${RING.y}` });
  }

  /** the monster is charging: show the aura, still (the pulse starts with the 'charge' effect) */
  setCharging(on: boolean): void {
    if (!on) {
      this.endCharge();
      gsap.set(this.refs.chargeAura, { opacity: 0 });
      return;
    }
    this.state.charging = true;
    gsap.set(this.refs.chargeAura, { opacity: 0.85, scale: 1 });
  }

  /** CSS variables that place the HTML numbers over the SVG, and the canvas size */
  layout(): void {
    layoutStage(this.refs.stage);
    this.particles.resize();
  }

  /** the aura is drawn around the current monster's drawn bounds plus a margin */
  layoutAura(): void {
    const a = this.refs.chargeAura;
    while (a.firstChild) a.removeChild(a.firstChild);
    const mk = (tag: string, attrs: Record<string, string | number>) => {
      const e = document.createElementNS(SVGNS, tag);
      for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
      a.appendChild(e);
    };
    const { cx, cy, rx, ry } = auraSize(this.family, this.boss);
    // glow past the silhouette, then a dark-edged ember ring (reads on the meadow and in the lair), then a dashed gold ring
    mk('ellipse', { cx, cy, rx: Math.min(rx * 1.3, 298 - cx), ry: Math.min(ry * 1.25, cy - 2, 148 - cy), fill: 'url(#gx-g-ember)' });
    mk('ellipse', { cx, cy, rx, ry, fill: 'rgba(255,155,61,0.14)', stroke: '#1a1228', 'stroke-width': 6 });
    mk('ellipse', { cx, cy, rx, ry, fill: 'none', stroke: '#ff9b3d', 'stroke-width': 3.2 });
    mk('ellipse', { cx, cy, rx: rx - 6, ry: ry - 6, fill: 'none', stroke: '#ffe58a', 'stroke-width': 1.6, 'stroke-dasharray': '6 4' });
  }

  /* ---- idle ---- */

  setIdle(on: boolean): void {
    this.idleOn = on;
    if (on && !this.active) this.startIdle();
    if (!on) this.stopIdle();
  }

  /** the intro's entrance beat: the hero lands in guard, the monster makes its threat (both end at rest) */
  introBeats(tl: TL, at: number, len: number): void {
    this.stopIdle();
    prime(this);
    tl.set(this.refs.hero, { y: -9 }, at);
    full(tl, this, HP.guard, at, 0.1, 'power2.out');
    travel(this, tl, { y: 0 }, at, 0.1, 'power2.in');
    tl.call(() => this.burst({ x: 62, y: 128, count: 5, kind: 'dot', color: '#e8dcc4', speed: [20, 55], angle: [-175, -5], life: [0.25, 0.4], size: [1, 2], gravity: 120, drag: 0.4 }), [], at + 0.1);
    full(tl, this, { rot: { ...HP.idle.rot }, pos: { ...HP.idle.pos } }, at + len - 0.14, 0.12, 'power2.inOut');
    monGesture(this, tl, at + 0.06, len - 0.06);
  }

  /** the fighters back at rest after the intro, idle motion resumes */
  introRestore(): void {
    this.stopIdle();
    restoreActor(this.hero);
    if (this.mon) restoreActor(this.mon);
    gsap.set(this.refs.hero, { y: 0 });
    setFace(this, 'normal');
    this.startIdle();
  }

  private startIdle(): void {
    this.stopIdle();
    if (!this.idleOn || !this.mon) return;
    const rest = heroRest(this.hero, this.condition);
    if (this.reducedMotion) {
      // no idle motion, but the stance still shows the condition
      if (!this.state.heroKo && (this.sagging || this.condition > 1)) for (const [n, el] of this.hero.parts) gsap.set(el, { rotation: rest[n] });
      this.sagging = this.condition > 1;
      return;
    }
    // a fallen hero lies still, a charging monster holds its stance, a defeated monster is gone
    this.idleTls = [];
    if (!this.state.heroKo) {
      const hero = gsap.timeline();
      // ease into the stance first, from wherever the last effect or the last condition left him
      const settle = this.sagging || this.condition > 1 ? 0.4 : 0;
      if (settle) poseTo(hero, this.hero, { rot: rest, pos: { pelvis: this.hero.restPos.pelvis ?? [0, 0] } }, 0, settle, 'power2.inOut');
      hero.add(buildIdle(this.hero, 'hero', rest, this.condition), settle);
      this.idleTls.push(hero);
      this.sagging = this.condition > 1;
    }
    if (!this.state.charging && !this.state.monsterGone) this.idleTls.push(buildIdle(this.mon, this.family));
    this.idleTls.forEach((t) => t.timeScale(this.baseSpeed));
    if (document.hidden) this.idleTls.forEach((t) => t.pause());
  }

  /** stop idle and put the parts back at their rest angles. A sagging hero stays as he is: the next effect starts from there. */
  private stopIdle(): void {
    if (!this.idleTls.length) return;
    this.idleTls.forEach((t) => t.kill());
    this.idleTls = [];
    if (!this.sagging) restoreActor(this.hero);
    if (this.mon) restoreActor(this.mon);
  }

  /* ---- playing ---- */

  /** start an effect. Whatever was running is cut first. Returns the timeline (null in tests that only measure). */
  play(id: EffectId, o: PlayOpts = {}): TL {
    this.cut();
    this.stopIdle();
    // the still version under reduced motion keeps its own length
    this.pace = this.reducedMotion ? 1 : HERO_ATTACKS.has(id) ? HERO_PACE : id === 'enemyFinish' ? ENEMY_FINISH_PACE : 1;
    this.slow = 1;
    this.particles.setSpeed(this.speed);
    if ((id === 'shieldBlock' || id === 'shieldBlockCrit') && !this.state.shield) this.setShield(true);
    if ((id === 'enemyCrit' || id === 'enemyFinish') && !this.state.charging) this.setCharging(true);
    if (id === 'charge' && this.state.charging) this.setCharging(false);
    if (id === 'heroNormal' && o.breaksCharge && !this.state.charging) this.setCharging(true);
    const opts = { ...o };
    if ((id === 'heroNormal' || id === 'heroCrit') && !opts.cut) {
      this.lastCut = this.lastCut === 'up' ? 'down' : 'up';
      opts.cut = this.lastCut;
    }
    const tl = build(this, id, opts, this.reducedMotion);
    tl.timeScale(this.speed);
    this.active = tl;
    // the shield ring stays on the hero while it dashes and recoils
    const slowmo = id === 'finish' && !this.reducedMotion;
    tl.eventCallback('onUpdate', () => {
      this.syncRing();
      if (!slowmo) return;
      const rate = finishRate(tl.time());
      if (rate === this.slow) return;
      this.slow = rate;
      this.applySpeed();
    });
    tl.eventCallback('onComplete', () => {
      if (this.active === tl) this.active = null;
      this.sweepProps();
      this.flushDone();
      this.startIdle();
      // a finished timeline keeps its props alive; the end state is already rendered
      gsap.delayedCall(0, () => tl.kill());
    });
    tl.play(0);
    return tl;
  }

  /** call `fn` once when the running effect ends, is skipped or is cut (at once if nothing is running) */
  whenDone(fn: () => void): void {
    if (!this.active) fn();
    else this.doneCbs.push(fn);
  }

  private flushDone(): void {
    const cbs = this.doneCbs.splice(0);
    cbs.forEach((f) => f());
  }

  get running(): boolean {
    return this.active !== null;
  }

  /** jump the running effect to its end state: bars, sprites and state are final; no sound, particle or number is produced */
  skip(): void {
    const tl = this.active;
    if (!tl) return;
    this.skipping = true;
    try {
      tl.progress(1, false);
    } finally {
      this.skipping = false;
    }
    if (this.active === tl) this.active = null;
    this.syncRing();
    this.sweepProps();
    this.flushDone();
    this.startIdle();
  }

  /** the hero's HP crossed a threshold. During an effect the new stance waits for its end. */
  setCondition(cond: HeroCondition): void {
    if (cond === this.condition) return;
    this.condition = cond;
    if (!this.active && this.idleOn) this.startIdle();
  }

  /** the shield ring takes the hero wrapper's offset, so it follows the hero */
  private syncRing(): void {
    const h = this.refs.hero;
    gsap.set(this.refs.shieldRing, { x: Number(gsap.getProperty(h, 'x')) || 0, y: Number(gsap.getProperty(h, 'y')) || 0 });
  }

  /** skip, then remove props and numbers of an effect that was still running */
  cut(): void {
    const wasRunning = this.active !== null;
    this.skip();
    if (wasRunning) this.killTails();
    this.sweepProps();
    if (wasRunning) this.particles.clear();
  }

  private killTails(): void {
    this.tails.forEach((t) => t.kill());
    this.tails.clear();
    this.numbers.forEach((n) => n.remove());
    this.numbers.clear();
  }

  private sweepProps(): void {
    this.monsterInFront(false);
    this.props.forEach((p) => {
      gsap.killTweensOf(p);
      p.remove();
    });
    this.props.clear();
  }

  /** the resting stage: no effect, no shield, no charge, hero standing, monster present */
  reset(): void {
    this.active?.kill();
    this.active = null;
    this.endCharge();
    this.sweepProps();
    this.killTails();
    this.particles.clear();
    const r = this.refs;
    this.stopIdle();
    restoreActor(this.hero);
    setFace(this, 'normal');
    if (this.mon) restoreActor(this.mon);
    const els: Element[] = [r.hero, r.heroKo, r.monster, r.cam, r.shake, r.dim, r.chargeAura, r.shieldRing];
    for (const e of els) {
      gsap.killTweensOf(e);
      gsap.set(e, { clearProps: 'all' });
      e.removeAttribute('transform');
    }
    r.chargeAura.setAttribute('opacity', '0');
    r.shieldRing.setAttribute('opacity', '0');
    r.heroKo.setAttribute('display', 'none');
    r.heroStand.removeAttribute('display');
    this.state = { shield: false, charging: false, heroKo: false, monsterGone: false };
    this.startIdle();
  }

  dispose(): void {
    document.removeEventListener('visibilitychange', this.onVis);
    this.idleOn = false; // reset() below would otherwise start the idle motion again
    this.stopIdle();
    this.reset();
    this.particles.destroy();
  }
}
