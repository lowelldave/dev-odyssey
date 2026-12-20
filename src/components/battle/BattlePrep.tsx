import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { foeOf } from '../../data/monsters';
import { armBattle } from '../../lib/battleNav';
import { HINT_COST, HP_REVIVE, ITEMS, neededToPass, partyStats, questKey, safeMisses, weakCountFor } from '../../lib/game';
import { sfx } from '../../lib/sound';
import { useNow } from '../../lib/useNow';
import { useStore } from '../../store';
import type { Island, Quest, QuizCheckpoint } from '../../types';
import { PotionIcon, ShieldIcon } from '../art';
import EtherButton from '../EtherButton';
import TentButton from '../TentButton';
import StatBar from '../ui/StatBar';
import { landmarkOf } from '../Overworld';
import { preloadBackdrop } from './Backdrop';
import MonsterPortrait from './MonsterPortrait';
import { preloadBattleFx } from './useBattleFx';

/** The checkpoint on the quest page: a preview of the fight. "Begin battle" opens the battle page. */
export default function BattlePrep({ island, quest, checkpoint }: { island: Island; quest: Quest; checkpoint: QuizCheckpoint }) {
  const key = questKey(island.id, quest.id);
  const pool = checkpoint.questions;
  const rules = checkpoint.rules;
  const n = Math.min(rules.draw, pool.length);
  const need = neededToPass(n, rules.passPercent);
  const foe = foeOf(island.id, quest);
  const { min: dmgMin, max: dmgMax } = rules.damage;
  const navigate = useNavigate();

  const alreadyDone = useStore((s) => !!s.completed[key]);
  const innOffer = useStore((s) => s.innOffer);
  const hp = useStore((s) => s.hp);
  const hpAt = useStore((s) => s.hpAt);
  const mp = useStore((s) => s.mp);
  const mpAt = useStore((s) => s.mpAt);
  const xp = useStore((s) => s.xp);
  const items = useStore((s) => s.items);
  const weak = useStore((s) => s.weak);
  const weakCount = weakCountFor(weak, key, quest);
  const now = useNow(1000);
  const party = partyStats({ hp, hpAt, mp, mpAt, xp }, now);
  const afford = safeMisses(party.hp.value, dmgMax);
  const ownsAny = items.potion + items.ether + items.shield + items.tent > 0;
  const needsRest = party.hp.value < party.hp.max || party.mp.value < party.mp.max;
  // a long fight needs a full kit: warn when HP is not full or no potion is left
  const underPrepared = rules.long && (party.hp.value < party.hp.max || items.potion === 0);

  // start fetching the effects chunk and the area's picture now, so they are ready before the fight (the map and lessons never load them)
  useEffect(() => {
    void preloadBattleFx();
    preloadBackdrop(landmarkOf(island));
  }, [island]);

  const begin = (mode: 'battle' | 'training' = 'battle') => {
    sfx('confirm');
    navigate(`/island/${island.id}/quest/${quest.id}/battle`, { state: { nonce: armBattle(key), mode } });
  };

  return (
    <div className="battle">
      <div className="battle-intro">
        <MonsterPortrait family={foe.family} color={island.color} boss={foe.boss} label={foe.name} />
        <div>
          <p className="eyebrow">{foe.boss ? `${foe.name} guards this area` : `${foe.name} blocks the way`}</p>
          <p>
            {rules.ownShare < 1
              ? `${n} questions: about half new, half from this area's quests · ${need} correct to win · each miss costs ${dmgMin}–${dmgMax} HP.`
              : `${n} question${n === 1 ? '' : 's'} drawn from a pool of ${pool.length} · ${need} correct to win.`}
            {n < rules.draw && ' This trial is still growing, so it asks fewer questions.'}
            {weakCount > 0 && ` · ${weakCount} weak spot${weakCount === 1 ? '' : 's'}`}
            {alreadyDone && ' You already won this one. Replays cost HP and pay nothing. Training is free and leads with your weak spots.'}
          </p>
        </div>
      </div>
      {underPrepared && (
        <p className="afford is-warn" role="note">
          Boss fights are long. Rest to full HP and bring potions and a shield. A knockout wakes you at {HP_REVIVE} HP.
        </p>
      )}
      <p className="muted small">
        It charges up {rules.charges === 1 ? 'once' : `${rules.charges} times`} per battle. A miss on a charged question hits hardest.
      </p>
      <div className="battle-vitals">
        <StatBar kind="hp" title="HP" value={party.hp.value} max={party.hp.max} wounded={party.hp.state === 'wounded'} ko={party.hp.state === 'ko'} />
        <StatBar kind="mp" title="MP" value={party.mp.value} max={party.mp.max} status={`Hints cost ${HINT_COST} MP`} />
      </div>
      <p className={`afford ${afford <= 1 ? 'is-warn' : ''}`} role={afford <= 1 ? 'alert' : undefined}>
        You can afford {afford} wrong answer{afford === 1 ? '' : 's'}.
        {afford <= 1 && (afford === 0 ? ' Even one miss could knock you out.' : ' One more miss after that could knock you out.')}
      </p>
      <div className="battle-kit">
        {ownsAny ? (
          <>
            <span>
              <PotionIcon size={16} empty={items.potion === 0} /> Potions ×{items.potion}/{ITEMS.potion.max}
            </span>
            <span>
              <ShieldIcon size={16} broken={items.shield === 0} /> {items.shield > 0 ? 'Auto-shield ready (equips automatically)' : 'No auto-shield'}
            </span>
            <span>
              <PotionIcon size={16} tone="ether" empty={items.ether === 0} /> Ethers ×{items.ether}/{ITEMS.ether.max}
            </span>
            {items.ether > 0 && party.mp.value < party.mp.max && <EtherButton compact />}
            {items.tent > 0 && needsRest && <TentButton compact />}
          </>
        ) : (
          <span className="muted small">
            Buy potions, ethers and shields at the shop near Web Village (<Link to="/">world map</Link>).
          </span>
        )}
      </div>
      {innOffer && (
        <p className="muted small">
          A wayside Inn is open on the <Link to={`/island/${innOffer.islandId}`}>quest board</Link>. Starting a battle (not Training) closes it.
        </p>
      )}
      <div className="btn-row">
        <button className="btn btn-primary" onClick={() => begin('battle')} disabled={!pool.length} data-sfx="none">
          ⚔️ {alreadyDone ? 'Replay battle' : 'Begin battle'}
        </button>
        {alreadyDone && (
          <button className="btn" onClick={() => begin('training')} disabled={!pool.length} data-sfx="none">
            🎯 Training <span className="btn-sub">No HP lost, free hints, no rewards</span>
          </button>
        )}
      </div>
    </div>
  );
}
