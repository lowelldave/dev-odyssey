/**
 * What a battle shows when the effects engine is not available (the chunk failed to load, or has not arrived yet): the
 * outcome only. Bars land at once, the number sits where it would float, the sound plays. No GSAP, no animation, never throws.
 * The state it leaves (bars, numbers) is the same as the animated effect's end state.
 */
import { battleSfx } from '../../../lib/sound';
import { layoutStage, placePop } from './stageConsts';
import type { BarsApi, EffectId, PlayOpts } from './types';

const HERO_NUM = { x: 112, y: 34 };
const MON_NUM = { x: 236, y: 40 };
const SHOW_MS = 1000;

export function staticOutcome(stage: HTMLElement | null, numbers: HTMLElement | null, bars: BarsApi, id: EffectId, o: PlayOpts, boss: boolean, timers: Set<number>): void {
  const num = (text: string, at: { x: number; y: number }, kind: string, tag?: string) => {
    if (!stage || !numbers) return;
    layoutStage(stage);
    const el = document.createElement('span');
    el.className = `jr-dmg gx-pop gx-pop-${kind}${tag ? ' is-big' : ''}`;
    el.setAttribute('aria-hidden', 'true');
    el.style.opacity = '1';
    el.style.transform = 'translate(-50%, -100%)';
    if (tag) {
      const t = document.createElement('span');
      t.className = 'gx-pop-tag';
      t.textContent = tag;
      el.appendChild(t);
    }
    const n = document.createElement('span');
    n.className = 'gx-pop-num';
    n.textContent = text;
    el.appendChild(n);
    numbers.appendChild(el);
    placePop(stage, el, at, !!tag);
    const t = window.setTimeout(() => {
      el.remove();
      timers.delete(t);
    }, SHOW_MS);
    timers.add(t);
  };
  const land = (part: 'hero' | 'monster' | 'mp', to: number) => {
    bars.setText(part, to);
    bars.setBar(part, to, part !== 'mp');
  };
  switch (id) {
    case 'heroNormal':
    case 'heroCrit': {
      const amount = o.amount ?? (id === 'heroCrit' ? 20 : 10);
      land('monster', o.monsterTo ?? Math.max(0, bars.value('monster') - amount));
      battleSfx('hit', { dir: 'down', weight: id === 'heroCrit' ? 'heavy' : 'light' });
      num(String(amount), MON_NUM, id === 'heroCrit' ? 'crit' : 'hit', id === 'heroCrit' ? 'CRITICAL' : undefined);
      break;
    }
    case 'enemyNormal':
    case 'enemyCrit': {
      const dmg = o.amount ?? (id === 'enemyCrit' ? (boss ? 25 : 20) : 14);
      battleSfx(id === 'enemyCrit' ? 'enemyCrit' : 'hurt');
      if (o.noDamage) {
        num('No damage', HERO_NUM, 'block');
        break;
      }
      land('hero', Math.max(0, bars.value('hero') - dmg));
      num(`-${dmg}`, HERO_NUM, 'hurt', id === 'enemyCrit' || o.big ? 'CRITICAL' : undefined);
      break;
    }
    case 'shieldBlock':
    case 'shieldBlockCrit':
      battleSfx('deflect');
      num('Deflected!', HERO_NUM, 'block');
      break;
    case 'potion':
    case 'ether': {
      const part = id === 'ether' ? 'mp' : 'hero';
      const to = Math.min(bars.max(part), bars.value(part) + (o.amount ?? (id === 'ether' ? 20 : 30)));
      const gain = to - bars.value(part);
      land(part, to);
      battleSfx('potion');
      num(`+${gain}`, HERO_NUM, id === 'ether' ? 'mana' : 'heal');
      break;
    }
    case 'finish':
      land('monster', o.monsterTo ?? 0);
      battleSfx('hit', { weight: 'final' });
      battleSfx('finish');
      num(String(o.amount ?? 10), MON_NUM, 'crit');
      break;
    case 'enemyFinish':
    case 'heroKo': {
      const big = o.big || id === 'enemyFinish';
      const dmg = o.amount ?? bars.value('hero');
      land('hero', 0);
      battleSfx(big ? 'enemyCrit' : 'hurt');
      num(`-${dmg}`, HERO_NUM, 'hurt', id === 'enemyFinish' ? 'FINISHING BLOW' : big ? 'CRITICAL' : undefined);
      break;
    }
    case 'shieldDeploy':
      battleSfx('shieldUp');
      break;
    case 'charge':
      battleSfx('charge');
      break;
    default:
      break;
  }
}

/** remove every number the outcome-only presentation still shows (Next, a drink, fleeing, leaving) */
export function clearStatic(numbers: HTMLElement | null, timers: Set<number>): void {
  timers.forEach((t) => window.clearTimeout(t));
  timers.clear();
  numbers?.replaceChildren();
}
