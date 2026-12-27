/**
 * Shared types for the battle effects. Nothing here imports GSAP at runtime.
 */
import type { gsap } from 'gsap';
import type { BattleSound, BattleSoundOpts } from '../../../lib/sound';
import type { AttackIndex } from './attacks';

export type TL = ReturnType<typeof gsap.timeline>;

export type Family = 'slime' | 'specter' | 'golem' | 'hydra' | 'mimic' | 'drake' | 'imp' | 'wraith';
export const FAMILIES: readonly Family[] = ['slime', 'specter', 'golem', 'hydra', 'mimic', 'drake', 'imp', 'wraith'];

export interface Pt {
  x: number;
  y: number;
}

/** Everything the effects touch. Found with data-fx attributes (see refs.ts). */
export interface StageRefs {
  /** .jr-battle-stage: sizing and CSS variables */
  stage: HTMLElement;
  /** scales for the finishing push; canvas and numbers live inside it so they stay aligned */
  cam: HTMLElement;
  /** shakes backdrop and sprites, not the numbers */
  shake: HTMLElement;
  /** dimming layer between the backdrop and the sprites */
  dim: HTMLElement;
  svg: SVGSVGElement;
  /** actor wrappers sit OUTSIDE the positioned groups and animate in stage units, origin at the feet */
  hero: SVGGElement;
  heroKo: SVGGElement;
  /** the standing hero's positioned group: hidden when the knocked-out sprite takes over */
  heroStand: SVGGElement;
  monster: SVGGElement;
  /** the shield ring (the real ShieldAura), shown while a shield is equipped */
  shieldRing: SVGGElement;
  /** the charge aura, shown while the monster is charging */
  chargeAura: SVGGElement;
  /** props behind the sprites / in front of them */
  back: SVGGElement;
  front: SVGGElement;
  numbers: HTMLElement;
  canvas: HTMLCanvasElement | null;
}

export type SoundName = BattleSound;

export type SoundOpts = BattleSoundOpts;

/** The three bars. `setText` is called at 0 ms, `setBar` on the impact frame. */
export interface BarsApi {
  value(part: 'hero' | 'monster' | 'mp'): number;
  max(part: 'hero' | 'monster' | 'mp'): number;
  setText(part: 'hero' | 'monster' | 'mp', v: number): void;
  setBar(part: 'hero' | 'monster' | 'mp', v: number, flash?: boolean): void;
}

export type EffectId =
  | 'heroNormal'
  | 'heroCrit'
  | 'enemyNormal'
  | 'enemyCrit'
  | 'charge'
  | 'shieldDeploy'
  | 'shieldBlock'
  | 'shieldBlockCrit'
  | 'potion'
  | 'ether'
  | 'finish'
  | 'heroKo'
  | 'enemyFinish'
  | 'enemyLeave'
  | 'victory'
  | 'monHit'
  | 'heroHit';

export interface PlayOpts {
  /** hero normal and critical: which way the blade cuts. Defaults to alternating. */
  cut?: 'up' | 'down';
  /** hero normal: the answer breaks the monster's charge */
  breaksCharge?: boolean;
  /** the number shown, and the bar movement */
  amount?: number;
  /** override where the monster bar ends (the pass-mark floor), else value - amount */
  monsterTo?: number;
  /** a weak spot conquered: the label under CRITICAL */
  weak?: boolean;
  /** knockout: the blow is an enemy critical (a miss on a charged question) */
  big?: boolean;
  /** enemyNormal: the attack plays but costs nothing (training); shows "No damage" */
  noDamage?: boolean;
  /** which normal attack an enemy turn plays (see attacks.ts: attackFor); 0 or missing is the family's original */
  attack?: AttackIndex;
}

/** What a timeline builder may use. Implemented by the controller. */
export interface FxContext {
  refs: StageRefs;
  bars: BarsApi;
  family: Family;
  boss: boolean;
  /** the jointed models: the hero, and the monster on stage */
  hero: import('./rigs').Actor;
  mon: import('./rigs').Actor;
  /** the monster's body colour, for droplets and motes */
  tint: string;
  phone: boolean;
  speed: number;
  /** true while an effect is being jumped to its end: no sounds, particles or numbers are produced */
  skipping: boolean;
  state: { shield: boolean; charging: boolean; heroKo: boolean; monsterGone: boolean };
  sound(name: SoundName, opts?: SoundOpts): void;
  /** a hit-stop: freezes the particles for `ms` of effect time */
  freeze(ms: number): void;
  burst(o: import('./particles').BurstOpts): void;
  /** create a tracked SVG prop. Removed when the effect ends or is cut. */
  svg<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, layer?: 'front' | 'back', parent?: Element): SVGElementTagNameMap[K];
  /** parse an SVG snippet into a tracked prop */
  svgMarkup(markup: string, layer?: 'front' | 'back'): SVGGElement;
  svgMarkupIn(markup: string, parent: Element): SVGGElement;
  /** a floating number or label over the stage, in stage units. Self-removing. */
  pop(text: string, at: Pt, o?: PopOpts): void;
  /** the big words (CRITICAL, FINISHING BLOW) over the stage; they follow the effect's speed and go when it is cut */
  shout(o: ShoutOpts): void;
  /** the hero's close-up tears across the stage for `life` seconds */
  cutIn(life: number): void;
  /** register a timeline that outlives the main one (a number fading out) */
  tail(tl: TL): void;
  /** the stage's CSS pixel scale (px per stage unit) */
  px(): number;
  /** draw the monster in front of (true) or behind (false) the hero. Always put back when an effect ends, is skipped or cut. */
  monsterInFront(on: boolean): void;
  /** end the charge loop and hide its aura (the charge was broken or released) */
  endCharge(): void;
  /** the charge loop belongs to the battle, not to one effect: it survives cuts until endCharge() */
  hold(loop: TL): void;
  /** static SVG markup of the app's icons, so the effects need not import React art */
  assets: Partial<Record<'potion' | 'ether' | 'shield', string>>;
}

export interface ShoutOpts {
  /** centre x, baseline y and letter size in stage units */
  lines: { text: string; x: number; y: number; size: number }[];
  tone?: 'gold' | 'red';
  /** close film bars over the stage and darken it behind the fighters (the finishing blow) */
  film?: boolean;
  /** seconds until the words are gone */
  life?: number;
  /** reduced motion: simply there for a second */
  still?: boolean;
}

export interface PopOpts {
  kind?: 'hit' | 'hurt' | 'heal' | 'mana' | 'block' | 'crit' | 'label';
  big?: boolean;
  /** a second, smaller line above (CRITICAL, Weak spot) */
  tag?: string;
  /** seconds the number floats before it is gone */
  life?: number;
  /** reduced motion: no pop, no float */
  still?: boolean;
}

