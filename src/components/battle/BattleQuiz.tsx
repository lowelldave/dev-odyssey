import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { foeOf } from '../../data/monsters';
import { armBattle } from '../../lib/battleNav';
import {
  type BattleQuestion,
  type GoldAward,
  COMBO_LENGTH,
  HINT_COST,
  chargeTurns,
  drawQuestions,
  hitDamage,
  isHeroCrit,
  monsterHpLeft,
  neededToPass,
  partyStats,
  questKey,
  questionId,
  quizPasses,
  quizScore,
  weakCountFor,
  weakKey,
} from '../../lib/game';
import { useReducedMotion } from '../../lib/motion';
import { sfx } from '../../lib/sound';
import { useNow } from '../../lib/useNow';
import { mpNow, useStore } from '../../store';
import type { Island, Quest, QuizCheckpoint } from '../../types';
import { GoldCoinIcon, HintButtonFace, HintCard, PotionIcon, ShieldIcon } from '../art';
import { InnPrompt } from '../Celebration';
import CommandMenu, { type CommandItem } from '../ui/CommandMenu';
import DefeatModal from './DefeatModal';
import InlineText from '../ui/InlineText';
import StatBar from '../ui/StatBar';
import BattleStage from './BattleStage';
import { attackFor } from './fx/attacks';
import { type BarsApi, type BattleFxApi, type EffectId, type PlayOpts, useBattleFx } from './useBattleFx';

type Phase = 'loading' | 'asking' | 'resolved' | 'defeated' | 'failed' | 'won' | 'trained';

type Part = 'hero' | 'monster' | 'mp';
/** A bar held back while an effect plays: `t` is the figure (right at 0 ms), `b` the bar (moves on the impact frame). */
interface Held {
  t: number;
  b: number;
  id: number;
}

const letters = ['A', 'B', 'C', 'D', 'E', 'F'];

/**
 * A quiz as a battle: n questions are drawn from the quest pool, each wrong answer costs persistent HP,
 * hints cost MP. Pass/fail uses the shared `quizPasses`; the battle never records anything if it is abandoned.
 */
/** scrolls the question into view, below the pinned stage */
function showQuestion() {
  const el = document.querySelector<HTMLElement>('.battle-q');
  if (!el) return;
  el.scrollIntoView({ block: 'nearest' });
  // a question taller than the space left would keep its end in view: show its start instead
  const clear = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
  if (el.getBoundingClientRect().top < clear - 1) el.scrollIntoView({ block: 'start' });
}

/** H works from anywhere on the page: brings the hint it opened into view once it has rendered */
function showHint() {
  requestAnimationFrame(() => document.querySelector('.battle .jr-hint-card')?.scrollIntoView({ block: 'nearest' }));
}

/** one fighter's HP in the slim strip under the pinned stage */
function PinHp({ name, value, text, max, foe }: { name: string; value: number; text?: number; max: number; foe?: boolean }) {
  return (
    <span className={`pin-hp-one ${foe ? 'is-foe' : ''}`}>
      <span className="pin-hp-name">{name}</span>
      <span className="pin-hp-bar">
        <span style={{ transform: `scaleX(${Math.max(0, Math.min(1, value / max))})` }} />
      </span>
      <span className="pin-hp-num">{Math.round(text ?? value)}</span>
    </span>
  );
}

export default function BattleQuiz({
  island,
  quest,
  checkpoint,
  next,
  lessonPath,
  mode = 'battle',
}: {
  island: Island;
  quest: Quest;
  checkpoint: QuizCheckpoint;
  next: { href: string; label: string };
  /** the quest (lesson) page: failing, fleeing and finishing all return here */
  lessonPath: string;
  /** training: free practice on a cleared quest. No HP lost, no rewards, no `battle` record. */
  mode?: 'battle' | 'training';
}) {
  const training = mode === 'training';
  const navigate = useNavigate();
  const location = useLocation();
  const key = questKey(island.id, quest.id);
  const pool = checkpoint.questions;
  const rules = checkpoint.rules;
  const n = Math.min(rules.draw, pool.length);
  const need = neededToPass(n, rules.passPercent);
  const foe = foeOf(island.id, quest);
  const reduced = useReducedMotion();

  const startBattle = useStore((s) => s.startBattle);
  const takeHit = useStore((s) => s.takeHit);
  const endBattle = useStore((s) => s.endBattle);
  const buyHint = useStore((s) => s.buyHint);
  const drinkPotion = useStore((s) => s.drinkPotion);
  const drinkEther = useStore((s) => s.drinkEther);
  const recordAnswer = useStore((s) => s.recordAnswer);
  const noteDraw = useStore((s) => s.noteDraw);
  const finishTraining = useStore((s) => s.finishTraining);
  const weak = useStore((s) => s.weak);
  const potions = useStore((s) => s.items.potion);
  const ethers = useStore((s) => s.items.ether);
  const shieldUp = useStore((s) => !!s.battle?.shield);
  const recordQuiz = useStore((s) => s.recordQuiz);
  const completeQuest = useStore((s) => s.completeQuest);
  const alreadyDone = useStore((s) => !!s.completed[key]);
  const innOffer = useStore((s) => s.innOffer);
  const hp = useStore((s) => s.hp);
  const hpAt = useStore((s) => s.hpAt);
  const mp = useStore((s) => s.mp);
  const mpAtV = useStore((s) => s.mpAt);
  const xp = useStore((s) => s.xp);
  const hintsBought = useStore((s) => s.hintsBought);
  const now = useNow(1000);
  const party = partyStats({ hp, hpAt, mp, mpAt: mpAtV, xp }, now);
  const mpValue = mpNow({ mp, mpAt: mpAtV, xp }, now).value;

  const [phase, setPhase] = useState<Phase>('loading');
  // a passed training run: the monster falls to the finishing blow like in any win
  const [trainedPassed, setTrainedPassed] = useState(false);
  const [drawn, setDrawn] = useState<BattleQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [lastMiss, setLastMiss] = useState(0);
  // the last wrong answer was an enemy critical (a charged question)
  const [lastMissCrit, setLastMissCrit] = useState(false);
  // the last correct answer: hero critical, weak-spot critical, charge broken, damage shown
  const [lastHit, setLastHit] = useState({ crit: false, weakCrit: false, broken: false, shown: 0 });
  const [hitsKey, setHitsKey] = useState(0);
  const [announce, setAnnounce] = useState('');
  const [finishScore, setFinishScore] = useState(0);
  // a practice win (quest already cleared) has no victory screen, so its Inn offer is shown on the win panel
  const [practiceWin, setPracticeWin] = useState(false);
  const [fleeAsk, setFleeAsk] = useState(false);
  // one potion per question: the index of the question a potion was drunk on
  const [potionUsedAt, setPotionUsedAt] = useState<number | null>(null);
  // the auto-shield has deflected a hit in this battle
  const [deflected, setDeflected] = useState(false);
  // gold from a first clear; null until the clear has been recorded
  const [goldWon, setGoldWon] = useState<GoldAward | null>(null);
  // one ether per question, like potions
  const [etherUsedAt, setEtherUsedAt] = useState<number | null>(null);
  // training: hints are free, so they are tracked locally instead of in the store
  const [freeHints, setFreeHints] = useState<ReadonlySet<string>>(new Set());
  // training: positions (in `drawn`) answered wrongly this session
  const [missed, setMissed] = useState<number[]>([]);
  // long fights: right or wrong for each question answered so far (drives the progress strip)
  const [results, setResults] = useState<boolean[]>([]);
  // unaided correct answers in a row (0 to COMBO_LENGTH - 1; it resets when a critical lands)
  const [combo, setCombo] = useState(0);
  // hero criticals landed, which make the monster bar drop double
  const [crits, setCrits] = useState(0);
  // the questions (0-based) the monster charges on; always empty in training, where nothing is at stake
  const [chargedAt, setChargedAt] = useState<number[]>([]);
  const keepRef = useRef<HTMLButtonElement>(null);
  const askedAt = useRef(0);
  const pendingComplete = useRef<number | null>(null);
  const pendingScore = useRef(0);
  const pendingPerfect = useRef(false);
  const focusRef = useRef<HTMLDivElement>(null);
  // answers given in this battle: leaving after at least one counts as a flee, leaving before any does not (StrictMode's simulated unmount)
  const answered = useRef(0);
  const hpMax = party.hp.max;

  const dmgPerHit = hitDamage(rules, n);
  const monsterHp = monsterHpLeft(rules, n, need, correct, crits);
  // after a pass the monster is gone: the finishing blow plays on every win, so the bar is never empty before it
  const monsterShown = phase === 'won' || (phase === 'trained' && trainedPassed) ? 0 : monsterHp;
  const charged = chargedAt.includes(idx);
  const chargeText = `Charging! A miss here hits for ${rules.damage.max}.`;

  /* ---------- effects ----------
     Saved state (HP, the shield, the clear) changes the instant an answer is given. What the player SEES lags behind: while an
     effect plays, a bar is "held" at its old fill and the effect moves it on the impact frame (BarsApi). A hold ends when the
     effect ends, is skipped or is cut, and the bar then follows the saved state again, so nothing depends on an animation finishing. */
  const [held, setHeld] = useState<Partial<Record<Part, Held>>>({});
  const heldRef = useRef(held);
  const holdSeq = useRef(0);
  // the shield ring stays up until the block lands (id of the effect that holds it)
  const [shieldHold, setShieldHold] = useState<number | null>(null);
  // the Firewall has been deployed, so the resting ring may show
  const [deployed, setDeployed] = useState(false);
  // set on the first answer of a question so several clicks in one tick count once
  const resolving = useRef(false);
  // enemy attacks so far in this battle (charged, blocked, knockout and training ones included). It picks which attack a two-attack
  // boss plays. Only touched in event handlers and begin(), never in render, so StrictMode and re-renders can't advance it. Not persisted.
  const enemyTurns = useRef(0);
  const [introing, setIntroing] = useState(true);
  const [introKey, setIntroKey] = useState(0);
  const [introWaited, setIntroWaited] = useState(false);
  const introStarted = useRef(0);
  const mounted = useRef(false);
  const hostRef = useRef<HTMLDivElement>(null);
  const fxApi = useRef<BattleFxApi | null>(null);
  const live = { hero: party.hp.value, monster: monsterShown, mp: party.mp.value };
  const liveRef = useRef(live);
  liveRef.current = live;
  const maxRef = useRef({ hero: hpMax, monster: rules.monsterHp, mp: party.mp.max });
  maxRef.current = { hero: hpMax, monster: rules.monsterHp, mp: party.mp.max };
  /** the fill the player sees right now */
  const shown = (p: Part) => heldRef.current[p]?.b ?? liveRef.current[p];
  const patchHeld = (fn: (h: Partial<Record<Part, Held>>) => Partial<Record<Part, Held>>) => {
    heldRef.current = fn(heldRef.current);
    setHeld(heldRef.current);
  };
  const bars = useMemo<BarsApi>(
    () => ({
      value: (p) => heldRef.current[p]?.b ?? liveRef.current[p],
      max: (p) => maxRef.current[p],
      setText: (p, v) => patchHeld((h) => (h[p] ? { ...h, [p]: { ...h[p], t: v } } : h)),
      setBar: (p, v, flash) => {
        patchHeld((h) => (h[p] ? { ...h, [p]: { ...h[p], b: v } } : h));
        if (flash && p === 'hero') setHitsKey((k) => k + 1);
      },
    }),
    // refs only
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const fx = useBattleFx({
    family: foe.family,
    boss: foe.boss,
    color: island.color,
    bars,
    shield: shieldHold !== null || (shieldUp && deployed && phase !== 'defeated'),
    idle: true,
  });
  fxApi.current = fx;
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  /** Hold the bars at `from` showing `text`, play the effect, and let go when it ends however it ends. */
  const runFx = (id: EffectId, opts: PlayOpts, holds: Partial<Record<Part, { from: number; text: number }>>, holdShield = false): Promise<void> => {
    const seq = ++holdSeq.current;
    patchHeld((h) => {
      const next = { ...h };
      for (const p of Object.keys(holds) as Part[]) {
        const x = holds[p];
        if (x) next[p] = { t: x.text, b: x.from, id: seq };
      }
      return next;
    });
    setShieldHold(holdShield ? seq : null);
    const play = fxApi.current?.play(id, opts) ?? Promise.resolve();
    return play.catch(() => undefined).then(() => {
      if (!mounted.current) return;
      patchHeld((h) => {
        const next = { ...h };
        for (const p of Object.keys(next) as Part[]) if (next[p]?.id === seq) delete next[p];
        return next;
      });
      setShieldHold((v) => (v === seq ? null : v));
    });
  };
  /** the engine is silent under reduced motion, so the old cue plays instead */
  const cue = (name: 'hit' | 'hurt' | 'deflect' | 'potion') => {
    if (reduced && fxApi.current?.status === 'ready') sfx(name);
  };

  // leaving the page mid-battle: close it without recording anything (HP already lost stays lost);
  // a delayed victory is flushed so the clear is never lost
  useEffect(
    () => () => {
      const st = useStore.getState();
      if (pendingComplete.current !== null) {
        window.clearTimeout(pendingComplete.current);
        pendingComplete.current = null;
        completeQuest(island.id, quest.id, { score: pendingScore.current, perfect: pendingPerfect.current });
      }
      if (st.battle?.key === key) {
        if (answered.current > 0 && st.hp > 0) st.fleeBattle();
        else st.endBattle();
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const begin = useCallback(() => {
    if (!pool.length) return;
    const st = useStore.getState();
    if (st.battle) st.endBattle(); // a knocked-out hero from the last attempt wakes up first
    const weakMap = useStore.getState().weak;
    const questions = drawQuestions(pool, n, useStore.getState().lastDraw[key] ?? [], Math.random, {
      // a reused question's weak stats live under its home quest
      weightOf: (q) => weakMap[weakKey(q.home ?? key, questionId(q.question))]?.w ?? 0,
      ownShare: rules.ownShare,
      weakCap: training ? n : undefined,
      forceWeak: training,
    });
    const drawnIdx = questions.map((d) => d.poolIndex);
    if (training) {
      // no battle record: regeneration keeps running, no shield is equipped and the Inn stays open
      noteDraw(key, drawnIdx);
    } else {
      const hadInn = !!useStore.getState().innOffer;
      startBattle(key, drawnIdx);
      if (hadInn) useStore.getState().showToast('The wayside Inn closed as you set off.');
    }
    setDrawn(questions);
    setIdx(0);
    setPicked(null);
    setCorrect(0);
    setLastMiss(0);
    // a fresh battle on a fresh stage (the page is keyed per battle): intro first, then the shield deploys
    resolving.current = false;
    enemyTurns.current = 0;
    setTrainedPassed(false);
    setIntroing(true);
    setIntroKey((k) => k + 1);
    setDeployed(false);
    setPotionUsedAt(null);
    setDeflected(false);
    setGoldWon(null);
    setEtherUsedAt(null);
    setFreeHints(new Set());
    setMissed([]);
    setResults([]);
    setCombo(0);
    setCrits(0);
    setChargedAt(training ? [] : chargeTurns(questions.length, rules.charges, Math.random));
    askedAt.current = Date.now();
    setPhase('asking');
    const shielded = !training && !!useStore.getState().battle?.shield;
    const weakNote = questions[0]?.weak ? ' Weak spot: you missed this one before.' : '';
    setAnnounce(
      training
        ? `Training started. No HP is lost and there are no rewards. Question 1 of ${questions.length}.${weakNote}`
        : `Battle started. ${shielded ? 'Auto-shield equipped. ' : ''}Question 1 of ${questions.length}.${weakNote}`,
    );
    window.scrollTo(0, 0);
  }, [pool, n, key, rules.ownShare, rules.charges, startBattle, noteDraw, training]);

  // the battle starts as soon as the page opens
  useEffect(() => {
    begin();
  }, [begin]);

  // the "Hero VS Enemy" intro covers the battle block. The question can't be answered until it ends, and the key press that
  // skips it is swallowed by the intro itself; askedAt adds the usual 350 ms guard on top.
  useEffect(() => {
    if (!introing) return;
    const id = window.setTimeout(() => setIntroWaited(true), 1200);
    return () => window.clearTimeout(id);
  }, [introing]);
  useEffect(() => {
    const host = hostRef.current;
    if (!introing || !introKey || !host || introStarted.current === introKey) return;
    // wait for the engine chunk, but not for long: the battle must never hang on it
    if (fx.status === 'loading' && !introWaited) return;
    introStarted.current = introKey;
    const f = fxApi.current;
    void (f ? f.intro(host, { heroName: useStore.getState().name, enemyName: foe.name }) : Promise.resolve()).catch(() => undefined).then(() => {
      if (!mounted.current || introStarted.current !== introKey) return;
      setIntroing(false);
      askedAt.current = Date.now();
      // the question takes focus once the intro is gone
      window.setTimeout(() => {
        if (mounted.current) document.querySelector<HTMLElement>('.answers [tabindex="0"]')?.focus({ preventScroll: true });
      }, 0);
      // the auto-shield deploys (Firewall tiles) when the fight begins, usable at once
      if (!training && useStore.getState().battle?.shield) void fxApi.current?.play('shieldDeploy').catch(() => undefined).then(() => mounted.current && setDeployed(true));
      else setDeployed(true);
    });
    // fx.intro is read through the ref; the intro starts once per battle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [introing, introKey, fx.status, introWaited]);

  const backToLesson = useCallback(() => navigate(lessonPath, { state: { focusCheckpoint: true } }), [navigate, lessonPath]);
  const flee = () => {
    // no attempt is recorded and HP already lost stays lost, but the flee is counted
    fxApi.current?.cancel();
    useStore.getState().fleeBattle();
    backToLesson();
  };

  // Escape opens the flee prompt (and closes it again), unless a dialog such as the victory screen is open
  useEffect(() => {
    if (phase !== 'asking' && phase !== 'resolved') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || useStore.getState().celebration) return;
      e.preventDefault();
      // nothing is at stake in training, so Esc leaves without asking
      if (training) backToLesson();
      else setFleeAsk((v) => !v);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [phase, training, backToLesson]);
  // focus "Keep fighting" when the prompt opens; when it closes, put focus back on the active answer
  const fleeWasOpen = useRef(false);
  useEffect(() => {
    if (fleeAsk) {
      keepRef.current?.focus(); // scrolls: the prompt sits above the pinned stage
    } else if (fleeWasOpen.current) {
      const answer = document.querySelector<HTMLElement>('.answers [tabindex="0"]') ?? document.querySelector<HTMLElement>('.answers button:not([disabled])');
      answer?.focus({ preventScroll: true });
      showQuestion();
    }
    fleeWasOpen.current = fleeAsk;
  }, [fleeAsk]);

  // after an answer, focus moves to the Next / Wake up button (once per phase change, not on every tick)
  useEffect(() => {
    if (phase === 'resolved' || phase === 'failed') focusRef.current?.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
  }, [phase]);

  const q = drawn[idx];
  const hintKey = q ? `${key}#${q.poolIndex}` : '';
  const hintBought = training ? freeHints.has(hintKey) : !!hintsBought[hintKey];
  const hintState: 'ready' | 'bought' | 'no-hint' | 'no-mp' = !q?.hint ? 'no-hint' : hintBought ? 'bought' : !training && mpValue < HINT_COST ? 'no-mp' : 'ready';
  const hintReason = hintState === 'no-hint' ? 'No hint for this question' : hintState === 'no-mp' ? `Needs ${HINT_COST} MP` : undefined;

  const useHint = useCallback(() => {
    if (!q || phase !== 'asking') return;
    if (!q.hint) return;
    if (training) {
      if (freeHints.has(hintKey)) return;
      setFreeHints((s) => new Set(s).add(hintKey));
      useStore.getState().noteFreeHint(island.id);
      sfx('hint');
      setAnnounce(`Hint: ${q.hint}`);
      showHint();
      return;
    }
    if (buyHint(hintKey) === 'ok') {
      sfx('hint');
      setAnnounce(`Hint: ${q.hint}`);
      showHint();
    }
  }, [q, phase, hintKey, buyHint, training, freeHints, island.id]);

  // H opens the hint from anywhere on the page while a question is open
  useEffect(() => {
    if (phase !== 'asking') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'h' || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      e.preventDefault();
      useHint();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [phase, useHint]);

  const potionState: 'ready' | 'none' | 'used' | 'full' = potions === 0 ? 'none' : potionUsedAt === idx ? 'used' : party.hp.value >= hpMax ? 'full' : 'ready';
  const potionReason =
    potionState === 'none' ? 'No potions. Buy them at the shop' : potionState === 'used' ? 'One potion per question' : potionState === 'full' ? 'HP is already full' : undefined;

  // drinking never answers or scores a question and never moves focus
  const drink = useCallback(() => {
    if ((phase !== 'asking' && phase !== 'resolved') || fleeAsk || introing) return;
    if (potionUsedAt === idx) {
      sfx('error');
      return;
    }
    // whatever is still playing lands first, so the bar the player sees is the true one
    fxApi.current?.cancel();
    const from = shown('hero');
    const res = drinkPotion();
    if (res.result !== 'ok') {
      sfx('error');
      return;
    }
    cue('potion');
    setPotionUsedAt(idx);
    void runFx('potion', { amount: res.healed }, { hero: { from, text: res.hp } });
    setAnnounce(`You drank a potion: +${res.healed} HP. HP ${Math.round(res.hp)} of ${hpMax}. Potions left: ${useStore.getState().items.potion}.`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, fleeAsk, introing, potionUsedAt, idx, drinkPotion, hpMax]);

  // P drinks a potion while a question is open or just answered
  useEffect(() => {
    if (phase !== 'asking' && phase !== 'resolved') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'p' || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (useStore.getState().celebration) return;
      e.preventDefault();
      drink();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [phase, drink]);

  const mpMax = party.mp.max;
  const etherState: 'ready' | 'none' | 'used' | 'full' = ethers === 0 ? 'none' : etherUsedAt === idx ? 'used' : party.mp.value >= mpMax ? 'full' : 'ready';
  const etherReason =
    etherState === 'none' ? 'No ethers. Buy them at the shop' : etherState === 'used' ? 'One ether per question' : etherState === 'full' ? 'MP is already full' : undefined;

  const drinkMp = useCallback(() => {
    if (training || (phase !== 'asking' && phase !== 'resolved') || fleeAsk || introing) return;
    if (etherUsedAt === idx) {
      sfx('error');
      return;
    }
    fxApi.current?.cancel();
    const from = shown('mp');
    const res = drinkEther();
    if (res.result !== 'ok') {
      sfx('error');
      return;
    }
    cue('potion');
    setEtherUsedAt(idx);
    void runFx('ether', { amount: res.restored }, { mp: { from, text: res.mp } });
    setAnnounce(`You drank an Ether: +${res.restored} MP. MP ${Math.round(res.mp)} of ${mpMax}. Ethers left: ${useStore.getState().items.ether}.`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [training, phase, fleeAsk, introing, etherUsedAt, idx, drinkEther, mpMax]);

  // E drinks an ether while a question is open or just answered
  useEffect(() => {
    if (training || (phase !== 'asking' && phase !== 'resolved')) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'e' || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
      if (useStore.getState().celebration) return;
      e.preventDefault();
      drinkMp();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [phase, training, drinkMp]);

  const resolve = (choice: number) => {
    // a double Enter or a click right after "Next" must not answer the new question
    if (phase !== 'asking' || picked !== null || !q || fleeAsk || introing || resolving.current || Date.now() - askedAt.current < 350) return;
    resolving.current = true;
    // the previous effect (a potion, say) lands first, so the bars start from what the player sees
    fxApi.current?.cancel();
    const from = { hero: shown('hero'), monster: shown('monster') };
    setPicked(choice);
    answered.current += 1;
    const right = choice === q.answer;
    const total = idx + 1;
    setResults((rs) => [...rs, right]);
    // every answer feeds the weak-spot stats, in battle and in training; a hint means it was not recalled unaided
    recordAnswer(q.home ?? key, q.qid, right, hintBought);
    // a hint neither advances nor resets the combo; any miss resets it (below)
    const aided = hintBought;
    if (right) {
      const comboNow = aided ? combo : combo + 1;
      const crit = isHeroCrit(comboNow, !!q.weak, aided);
      const weakCrit = crit && !!q.weak;
      const critsNow = crits + (crit ? 1 : 0);
      const broken = charged;
      const hpBefore = monsterHp;
      const hpAfter = monsterHpLeft(rules, n, need, correct + 1, critsNow);
      // below the pass mark the bar shows what it really lost; from the pass mark on, the hit's full strength (overkill)
      const dealt = correct + 1 >= need ? dmgPerHit * (crit ? 2 : 1) : hpBefore - hpAfter;
      if (!aided) setCombo(crit && comboNow >= COMBO_LENGTH ? 0 : comboNow);
      setCrits(critsNow);
      setCorrect((c) => c + 1);
      setLastHit({ crit, weakCrit, broken, shown: dealt });
      cue('hit');
      void runFx(crit ? 'heroCrit' : 'heroNormal', { amount: dealt, monsterTo: hpAfter, weak: weakCrit, breaksCharge: broken }, { monster: { from: from.monster, text: hpAfter } });
      setAnnounce(
        `Question ${total} of ${n}. ${crit ? (weakCrit ? 'Critical hit! Weak spot conquered. ' : `Critical hit! The ${foe.name} takes ${dealt} damage. `) : 'Correct! '}${broken ? 'You broke its charge. ' : ''}${foe.name} HP ${hpAfter} of ${rules.monsterHp}.${!aided && !crit && comboNow > 0 ? ` Combo ${comboNow} of ${COMBO_LENGTH}.` : ''}`,
      );
      setPhase('resolved');
      return;
    }
    setCombo(0);
    // every enemy attack counts once; the n-th one of the battle picks the boss's attack (visual only)
    const attack = attackFor(foe.family, foe.boss, enemyTurns.current++);
    if (training) {
      // the monster still strikes, but nothing is lost and nothing is recorded as an attempt
      cue('hurt');
      setLastMiss(0);
      setMissed((m) => [...m, idx]);
      // the monster's normal attack plays and says "No damage"; the bar is untouched
      void runFx('enemyNormal', { noDamage: true, attack }, {});
      setAnnounce(`Question ${total} of ${n}. Wrong. Training: no damage.`);
      setPhase('resolved');
      return;
    }
    // a miss on a charged question is an enemy critical: the top of the damage range
    const res = takeHit(rules.damage, charged);
    setLastMissCrit(res.critical);
    if (res.deflected) {
      // the auto-shield absorbs the hit (a critical too): no damage and no HP flash, but the answer still counts as wrong
      cue('deflect');
      setLastMiss(0);
      setDeflected(true);
      // the ring stays up until the block lands
      void runFx(res.critical ? 'shieldBlockCrit' : 'shieldBlock', { attack }, {}, true);
      setAnnounce(
        `Question ${total} of ${n}. Wrong. ${res.critical ? 'Your auto-shield deflects the critical! 0 damage.' : 'Your auto-shield deflected the attack: no damage.'} HP ${Math.round(res.hp)} of ${hpMax}.`,
      );
      setPhase('resolved');
      return;
    }
    cue('hurt');
    setLastMiss(res.damage);
    // a knockout is its own effect (the hero falls); the bar and figure come from the effect either way
    void runFx(res.defeated ? 'heroKo' : res.critical ? 'enemyCrit' : 'enemyNormal', { amount: res.damage, big: res.critical, attack }, { hero: { from: from.hero, text: Math.max(0, res.hp) } });
    if (res.defeated) {
      // unanswered questions count as wrong; recorded once
      recordQuiz({ key, score: quizScore(correct, drawn.length), passed: false });
      setAnnounce(`Wrong. ${res.critical ? 'Critical! ' : ''}The ${foe.name} strikes for ${res.damage} HP. You were knocked out.`);
      setPhase('defeated');
      return;
    }
    setAnnounce(`Question ${total} of ${n}. Wrong. ${res.critical ? 'Critical! ' : ''}The ${foe.name} strikes for ${res.damage} HP. HP ${res.hp} of ${hpMax}.`);
    setPhase('resolved');
  };

  const nextQuestion = () => {
    // Next ends whatever is playing in its final state: no stray sprite, number or late sound
    fxApi.current?.cancel();
    if (idx + 1 < drawn.length) {
      // the monster telegraphs a charge before the question can be answered
      if (chargedAt.includes(idx + 1)) void fxApi.current?.play('charge').catch(() => undefined);
      resolving.current = false;
      setIdx(idx + 1);
      setPicked(null);
      askedAt.current = Date.now();
      setPhase('asking');
      setAnnounce(
        `Question ${idx + 2} of ${drawn.length}.${chargedAt.includes(idx + 1) ? ` ${chargeText}` : ''}${drawn[idx + 1]?.weak ? ' Weak spot: you missed this one before.' : ''}`,
      );
      return;
    }
    // all answered and still standing
    const score = quizScore(correct, drawn.length);
    const passed = quizPasses(correct, drawn.length, rules.passPercent);
    if (training) {
      // practice only: no attempt, XP or gold is recorded, but it counts as study for the streak
      finishTraining();
      sfx('confirm');
      if (passed) {
        setTrainedPassed(true);
        void runFx('finish', { amount: dmgPerHit, monsterTo: 0 }, { monster: { from: shown('monster'), text: 0 } });
      }
      setFinishScore(score);
      setPhase('trained');
      setAnnounce(`Training complete. ${correct} of ${drawn.length} correct.`);
      return;
    }
    endBattle();
    recordQuiz({ key, score, passed });
    setFinishScore(score);
    if (!passed) {
      sfx('error');
      setPhase('failed');
      setAnnounce(`The ${foe.name} still stands. ${correct} of ${drawn.length} correct.`);
      return;
    }
    // monsterHpLeft never reaches 0 before a win, so the finishing blow plays on every win, flawless ones too
    const monsterFrom = shown('monster');
    setPhase('won');
    setPracticeWin(alreadyDone);
    setAnnounce(`Finishing blow! ${foe.name} defeated. ${correct} of ${drawn.length} correct.`);
    // first clear: the victory screen plays the fanfare; practice runs get a chime
    if (alreadyDone) sfx('confirm');
    pendingScore.current = score;
    pendingPerfect.current = correct === drawn.length;
    // the clear is recorded exactly once: when the finishing blow ends, is skipped, a safety timeout fires or the page is left
    const finishWin = () => {
      if (pendingComplete.current === null) return;
      window.clearTimeout(pendingComplete.current);
      pendingComplete.current = null;
      setGoldWon(completeQuest(island.id, quest.id, { score, perfect: pendingPerfect.current }));
    };
    pendingComplete.current = window.setTimeout(finishWin, 6000);
    const blow = runFx('finish', { amount: dmgPerHit, monsterTo: 0 }, { monster: { from: monsterFrom, text: 0 } });
    // under reduced motion nothing waits: the still version of the blow shows while the victory panel opens
    if (reduced) finishWin();
    else void blow.then(finishWin);
  };

  const closeDefeat = () => {
    endBattle(); // wakes the hero at 25 HP; regeneration continues from there
    backToLesson();
  };

  // open the defeat modal once the knockout has played on the stage (straight away under reduced motion)
  const [defeatOpen, setDefeatOpen] = useState(false);
  useEffect(() => {
    if (phase !== 'defeated') {
      setDefeatOpen(false);
      return;
    }
    // a timer of its own, so a broken effect can't hold the modal back; an enemy critical gets a little longer
    const id = window.setTimeout(
      () => {
        sfx('defeat');
        setDefeatOpen(true);
      },
      reduced ? 0 : lastMissCrit ? 1400 : 1100,
    );
    return () => window.clearTimeout(id);
  }, [phase, reduced, lastMissCrit]);

  // a tap or key press during the finishing blow opens the victory screen at once (not on a key repeat, not in the first 350 ms)
  useEffect(() => {
    if (phase !== 'won' && !(phase === 'trained' && trainedPassed)) return;
    const since = Date.now();
    const skip = (e: Event) => {
      if (Date.now() - since < 350 || (e instanceof KeyboardEvent && e.repeat)) return;
      fxApi.current?.finish();
    };
    document.addEventListener('pointerdown', skip);
    document.addEventListener('keydown', skip);
    return () => {
      document.removeEventListener('pointerdown', skip);
      document.removeEventListener('keydown', skip);
    };
  }, [phase, trainedPassed]);
  // a long fight that has started warns before a refresh or a closed tab (the battle would be abandoned)
  const inProgress = rules.long && !training && results.length > 0 && (phase === 'asking' || phase === 'resolved');
  useEffect(() => {
    if (!inProgress) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [inProgress]);
  // keep each new question in view after "Next question", below the pinned stage (scroll-padding in battle-layout.css);
  // the answers take focus without scrolling
  useEffect(() => {
    if (idx === 0) return;
    showQuestion();
  }, [idx]);
  // are the HP bars on screen, or hidden above or behind the pinned stage?
  const platesRef = useRef<HTMLDivElement>(null);
  const [platesSeen, setPlatesSeen] = useState(true);
  const loaded = phase !== 'loading';
  useEffect(() => {
    const plates = platesRef.current;
    if (!plates) return;
    const check = () => {
      const pin = document.querySelector('.battle-pin')?.getBoundingClientRect().bottom ?? 0;
      setPlatesSeen(plates.getBoundingClientRect().bottom > pin + 60);
    };
    check();
    window.addEventListener('scroll', check, { passive: true });
    window.addEventListener('resize', check);
    return () => {
      window.removeEventListener('scroll', check);
      window.removeEventListener('resize', check);
    };
  }, [loaded]);
  const backdrop = foe.boss ? 'lair' : island.region;

  const menuItems: CommandItem[] = useMemo(() => {
    if (!q) return [];
    return q.options.map((opt, i) => {
      const resolved = picked !== null;
      const cls = resolved ? (i === q.answer ? 'correct' : i === picked ? 'wrong' : '') : '';
      return { id: String(i), label: <InlineText text={opt} />, icon: <span className="opt-letter" aria-hidden="true">{letters[i]}</span>, disabled: resolved, className: cls };
    });
  }, [q, picked]);

  /* ---------- battle ---------- */
  if (phase === 'loading') return <p className="sr-only" role="status">Preparing the battle…</p>;
  const total = drawn.length;
  const last = idx + 1 >= total;
  const fighting = phase === 'asking' || phase === 'resolved';
  const weakLeft = training ? weakCountFor(weak, key, quest) : 0;
  return (
    <div ref={hostRef} className={`battle ${training ? 'is-training' : ''} ${rules.long ? 'is-long' : ''}`}>
      <p className="sr-only" role="status" aria-live="polite">
        {announce}
      </p>
      {training && <p className="training-banner">TRAINING · no HP lost · no rewards</p>}
      {fighting && (
        <div className="flee-row">
          {training ? (
            <button className="btn btn-ghost btn-sm" onClick={backToLesson} aria-keyshortcuts="Escape" data-sfx="back">
              Leave training <kbd className="kbd">Esc</kbd>
            </button>
          ) : fleeAsk ? (
            <div className="flee-confirm" role="group" aria-label="Flee the battle?">
              <p>
                <strong>Flee the battle?</strong> HP you lost stays lost and this attempt isn&apos;t recorded.
              </p>
              <div className="btn-row">
                <button className="btn btn-primary btn-sm" onClick={() => setFleeAsk(false)} ref={keepRef} data-sfx="back">
                  Keep fighting
                </button>
                <button className="btn btn-danger btn-sm" onClick={flee} data-sfx="back">
                  Flee
                </button>
              </div>
            </div>
          ) : (
            <button className="btn btn-ghost btn-sm" onClick={() => setFleeAsk(true)} aria-keyshortcuts="Escape" data-sfx="back">
              🏃 Flee <kbd className="kbd">Esc</kbd>
            </button>
          )}
        </div>
      )}
      <div className="battle-pin">
        <BattleStage ref={fx.stageRef} backdrop={backdrop} family={foe.family} boss={foe.boss} color={island.color} />
        {/* the HP plates have scrolled away under the stage: keep both fighters' HP in view (the plates stay the accessible version) */}
        {fighting && !platesSeen && (
          <div className="pin-hp" aria-hidden="true">
            <PinHp name="Hero" value={held.hero?.b ?? party.hp.value} text={held.hero?.t} max={hpMax} />
            <PinHp name={foe.name} value={held.monster?.b ?? monsterShown} text={held.monster?.t} max={rules.monsterHp} foe />
          </div>
        )}
      </div>

      {/* hero on the left and the enemy on the right, matching where each stands on the stage */}
      <div className="battle-plates" ref={platesRef}>
        <div className="plate">
          <strong>Hero</strong>
          <StatBar kind="hp" title="HP" value={held.hero?.b ?? party.hp.value} textValue={held.hero?.t} max={hpMax} wounded={!held.hero && party.hp.state === 'wounded'} ko={held.hero ? held.hero.b <= 0 : party.hp.state === 'ko'} paused={party.hp.paused} flash={hitsKey > 0} flashKey={hitsKey} status={training ? 'Safe in training' : undefined} />
          <StatBar kind="mp" title="MP" value={held.mp?.b ?? party.mp.value} textValue={held.mp?.t} max={party.mp.max} />
          {fighting && (
            <p className="combo" aria-hidden="true">
              <span className="combo-pips">
                {Array.from({ length: COMBO_LENGTH }, (_, i) => (
                  <span key={i} className={`combo-pip ${i < combo ? 'is-on' : ''}`} />
                ))}
              </span>
              Combo {combo}/{COMBO_LENGTH}
            </p>
          )}
          {!training && (shieldUp || deflected || potions > 0 || ethers > 0) && (
            <p className="plate-status small">
              {(shieldUp || deflected) && (
                <span>
                  <ShieldIcon size={14} broken={!shieldUp} /> {shieldUp ? 'Shield ready' : 'Shield used'}
                </span>
              )}
              {potions > 0 && (
                <span>
                  <PotionIcon size={14} /> ×{potions}
                </span>
              )}
              {ethers > 0 && (
                <span>
                  <PotionIcon size={14} tone="ether" /> ×{ethers}
                </span>
              )}
            </p>
          )}
        </div>
        <div className="plate">
          <strong>{foe.name}</strong>
          <StatBar kind="monster" title="HP" value={held.monster?.b ?? monsterShown} textValue={held.monster?.t} max={rules.monsterHp} showValue />
        </div>
      </div>

      {(phase === 'asking' || phase === 'resolved') && q && (
        <section className="battle-q" aria-label={`Question ${idx + 1} of ${total}`}>
          {rules.long && (
            <div className="boss-strip" aria-hidden="true">
              {Array.from({ length: total }, (_, i) => (
                <span key={i} className={`seg ${i < results.length ? (results[i] ? 'is-right' : 'is-wrong') : i === idx ? 'is-now' : ''}`} />
              ))}
            </div>
          )}
          <p className="eyebrow">
            {rules.long
              ? `Question ${idx + 1} of ${total} · ${correct} correct · ${need} to win`
              : `Question ${idx + 1} of ${total} · ${need} correct to win`}
            {q.weak && <span className="tag tag-weak">Weak spot</span>}
          </p>
          {/* announced through the status line when the question opens, so the tag itself is not a live region */}
          {charged && phase === 'asking' && <p className="charge-tag">{chargeText}</p>}
          {rules.long && correct + (total - results.length) < need && (
            <p className="boss-warn" role="status">
              You can&apos;t reach {need} any more. Fight on for practice, or flee.
            </p>
          )}
          <h3 className="battle-question"><InlineText text={q.question} /></h3>
          <CommandMenu
            key={`${idx}-${q.poolIndex}`}
            items={menuItems}
            onSelect={(id) => resolve(Number(id))}
            label="Answers"
            role="group"
            numberKeys
            autoFocus={phase === 'asking'}
            className="answers"
          />
          <div className="battle-tools">
          <div className="hint-row">
            <button
              type="button"
              className={`jr-hint-btn ${hintState === 'bought' ? 'is-bought' : ''}`}
              aria-disabled={hintState === 'no-hint' || hintState === 'no-mp' || picked !== null ? true : undefined}
              aria-describedby={hintReason ? 'hint-why' : undefined}
              aria-keyshortcuts="H"
              data-sfx="none"
              onClick={() => hintState === 'ready' && picked === null && useHint()}
            >
              <HintButtonFace state={hintState} cost={HINT_COST} free={training} />
              <kbd className="kbd">H</kbd>
            </button>
            {hintReason && (
              <span id="hint-why" className="jr-hint-reason">
                {hintReason}
              </span>
            )}
          </div>
          {!training && (
          <div className="hint-row">
            <button
              type="button"
              className="jr-potion-btn"
              aria-disabled={potionState === 'ready' ? undefined : true}
              aria-describedby={potionReason ? 'potion-why' : undefined}
              aria-keyshortcuts="P"
              data-sfx="none"
              onClick={drink}
            >
              <PotionIcon size={18} empty={potions === 0} /> Potion ×{potions} <kbd className="kbd">P</kbd>
            </button>
            {potionReason && (
              <span id="potion-why" className="jr-hint-reason">
                {potionReason}
              </span>
            )}
          </div>
          )}
          {!training && (
          <div className="hint-row">
            <button
              type="button"
              className="jr-potion-btn jr-ether-btn"
              aria-disabled={etherState === 'ready' ? undefined : true}
              aria-describedby={etherReason ? 'ether-why' : undefined}
              aria-keyshortcuts="E"
              data-sfx="none"
              onClick={drinkMp}
            >
              <PotionIcon size={18} tone="ether" empty={ethers === 0} /> Ether ×{ethers} <kbd className="kbd">E</kbd>
            </button>
            {etherReason && (
              <span id="ether-why" className="jr-hint-reason">
                {etherReason}
              </span>
            )}
          </div>
          )}
          </div>
          {hintBought && q.hint && <HintCard><InlineText text={q.hint} /></HintCard>}

          {phase === 'resolved' && picked !== null && (
            <div ref={focusRef} className={`resolve ${picked === q.answer ? 'is-right' : 'is-wrong'}`}>
              {picked === q.answer ? (
                <p>
                  {lastHit.crit ? (
                    <strong>{lastHit.weakCrit ? 'Critical hit! Weak spot conquered.' : `Critical hit! The ${foe.name} takes ${lastHit.shown} damage.`}</strong>
                  ) : lastHit.broken ? (
                    <strong>Correct! You broke its charge.</strong>
                  ) : (
                    <>
                      <strong>Correct!</strong> The {foe.name} takes {lastHit.shown} damage.
                    </>
                  )}
                  {lastHit.crit && lastHit.broken && <> You broke its charge.</>}
                </p>
              ) : training ? (
                <p>
                  <strong>The {foe.name} strikes! Training: no damage.</strong> The answer was: {q.options[q.answer]}
                </p>
              ) : deflected && lastMiss === 0 ? (
                <p>
                  <strong>{lastMissCrit ? 'Your auto-shield deflects the critical! 0 damage.' : `The ${foe.name} strikes, but your auto-shield deflects it! 0 damage.`}</strong> The answer was:{' '}
                  {q.options[q.answer]}
                </p>
              ) : (
                <p>
                  <strong>{lastMissCrit ? `Critical! The ${foe.name} strikes for ${lastMiss} HP.` : `The ${foe.name} strikes for ${lastMiss} HP.`}</strong>{' '}
                  The answer was: {q.options[q.answer]}
                </p>
              )}
              {q.explain && <p className="explain">💡 <InlineText text={q.explain} /></p>}
              <button className="btn btn-primary" onClick={nextQuestion} data-sfx="confirm">
                {last ? (training ? 'Finish training ▶' : 'Finish battle ▶') : 'Next question ▶'}
              </button>
            </div>
          )}
        </section>
      )}

      {/* the knockout plays on the stage first, then the defeat modal opens */}
      {phase === 'defeated' && !defeatOpen && (
        <p className="result fail" role="status">
          <strong>You were knocked out…</strong>
        </p>
      )}
      {phase === 'defeated' && defeatOpen && (
        <DefeatModal monsterName={foe.name} boss={foe.boss} maxDamage={rules.damage.max} correct={correct} answered={idx + 1} total={drawn.length} innIslandId={innOffer?.islandId} onWake={closeDefeat} />
      )}

      {phase === 'failed' && (
        <div ref={focusRef} className="result fail" role="status">
          <strong>
            The {foe.name} still stands. {correct}/{total} correct ({finishScore}%), you needed {need}
            {foe.boss && '.'}
          </strong>
          <p>{foe.boss ? 'Review your weak spots, then return for a fresh draw.' : 'Review the lesson, then begin again with a fresh set of questions.'}</p>
          <div className="btn-row">
            <button className="btn btn-primary" onClick={backToLesson} data-sfx="back">
              Return to the lesson
            </button>
          </div>
        </div>
      )}

      {phase === 'trained' && (
        <div ref={focusRef} className="result training" role="status">
          <strong>
            🎯 Training complete: {correct}/{total} ({finishScore}%).
          </strong>
          <p className="muted small">
            That would {quizPasses(correct, total, rules.passPercent) ? (foe.boss ? 'beat' : 'pass') : foe.boss ? 'not yet beat' : 'not yet pass'} the {foe.boss ? 'boss' : 'trial'} ({need} needed).
          </p>
          <p>Weak spots left in this quest: {weakLeft}</p>
          {missed.length > 0 && (
            <>
              <p>You missed:</p>
              <ul>
                {missed.map((i) => (
                  <li key={drawn[i].poolIndex}>
                    <InlineText text={drawn[i].question} /> <strong>{drawn[i].options[drawn[i].answer]}</strong>
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="btn-row">
            <button
              className="btn btn-primary"
              onClick={() => navigate(location.pathname, { replace: true, state: { nonce: armBattle(key), mode: 'training' } })}
              data-sfx="confirm"
            >
              Train again
            </button>
            <button className="btn" onClick={backToLesson} data-sfx="back">
              Back to the lesson
            </button>
            <Link className="btn btn-ghost" to="/dashboard" data-sfx="confirm">
              Weak spots in the Adventure Log
            </Link>
          </div>
        </div>
      )}

      {phase === 'won' && (
        <div className="result pass" role="status">
          <strong>
            {foe.boss ? `🐉 ${foe.name} defeated!` : '⚔️ Trial won!'} {correct}/{total} correct ({finishScore}%)
          </strong>
          <div className="btn-row">
            <Link className="btn btn-primary" to={next.href} data-sfx="confirm">
              ▶ {next.label}
            </Link>
            <button className="btn" onClick={backToLesson} data-sfx="back">
              Back to the lesson
            </button>
          </div>
          {practiceWin ? (
            <p className="muted small">Replay: no gold, bonuses or EXP.</p>
          ) : (
            goldWon !== null && (
              <>
                <p className="gold-gain">
                  <GoldCoinIcon size={16} /> +{goldWon.base} gold
                </p>
                {goldWon.perfect > 0 && (
                  <p className="gold-gain gold-bonus">
                    <GoldCoinIcon size={16} /> Flawless victory: +{goldWon.perfect} bonus gold
                  </p>
                )}
                {goldWon.streak > 0 && (
                  <p className="gold-gain gold-bonus">
                    <GoldCoinIcon size={16} /> {goldWon.streakDays}-day streak bonus: +{goldWon.streak} gold
                  </p>
                )}
              </>
            )
          )}
          {practiceWin && innOffer && <InnPrompt />}
        </div>
      )}
    </div>
  );
}
