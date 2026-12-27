import { useRef } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { HP_REVIVE } from '../../lib/game';
import { useFocusTrap } from '../../lib/focus';
import { HeroDefeatedArt } from '../art';

/**
 * The lose screen: the hero's HP hit 0 in battle, or the questions ran out and the enemy struck its finishing blow or left.
 * The only way on is back to the lesson (a knocked-out hero wakes at 25 HP), so Escape does the same. Rendered into <body> so a pixel-skinned window's clip-path can't cut it off.
 */
export default function DefeatModal({
  ending,
  hp,
  need,
  monsterName,
  boss = false,
  maxDamage,
  correct,
  answered,
  total,
  innIslandId,
  onWake,
}: {
  /** knocked out mid-battle, by the finishing blow after the last question, or the enemy got away */
  ending: 'ko' | 'blow' | 'left';
  hp: number;
  /** correct answers a win takes */
  need: number;
  monsterName: string;
  /** a boss fight: the copy says quest, and warns how hard a boss hits */
  boss?: boolean;
  maxDamage: number;
  correct: number;
  answered: number;
  total: number;
  innIslandId?: string;
  onWake: () => void;
}) {
  const left = ending === 'left';
  const place = boss ? 'quest' : 'lesson';
  const ref = useRef<HTMLDivElement>(null);
  useFocusTrap(ref, true, onWake, 'checkpoint');

  return createPortal(
    <div className="modal-backdrop defeat-backdrop">
      <div ref={ref} className="modal window defeat-modal" role="alertdialog" aria-modal="true" aria-labelledby="defeat-title" aria-describedby="defeat-text">
        <div className="defeat-art" aria-hidden="true">
          <HeroDefeatedArt size={168} standing={left} />
        </div>
        <p className="defeat-title" id="defeat-title">
          DEFEATED…
        </p>
        <div className="battle-log" id="defeat-text">
          <p>{left ? `The ${monsterName} got away.` : ending === 'blow' ? `The ${monsterName} struck a finishing blow.` : `The ${monsterName} knocked you out.`}</p>
          <p>
            {ending === 'ko'
              ? `You answered ${correct} of ${answered} correctly before falling, with ${total - answered} ${total - answered === 1 ? 'question' : 'questions'} left.`
              : `You answered ${correct} of ${total} correctly and needed ${need}.`}{' '}
            No EXP this time.
          </p>
          <p>{left ? `You still have ${Math.round(hp)} HP.` : `You will wake with ${HP_REVIVE} HP, and it keeps refilling at 1 per minute.`}</p>
        </div>
        <div className="next-choices">
          <button className="btn btn-primary" onClick={onWake} data-autofocus data-sfx="back">
            {left ? `Return to the ${place}` : `Wake up and return to the ${place}`}
          </button>
          {innIslandId && (
            <Link className="btn" to={`/island/${innIslandId}`} data-sfx="confirm">
              🛏️ Rest at the wayside Inn
            </Link>
          )}
        </div>
        <p className="muted small">
          {boss ? `Rest before you return: a boss hit can take up to ${maxDamage} HP.` : 'Review the lesson, then begin again with new questions.'}
        </p>
      </div>
    </div>,
    document.body,
  );
}
