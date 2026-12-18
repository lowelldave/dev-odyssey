import { Link } from 'react-router-dom';
import { ISLANDS } from '../../data';
import { TOTAL_QUESTS, countCompleted, isIslandComplete, islandDoneCount, nextQuests } from '../../lib/game';
import { useStore } from '../../store';
import { Bar } from '../art';
import type { MapViewMode } from './MapHud';

/** The quest the hero is on, the other areas open to them, and overall progress. */
export default function QuestsWindow({ view, onView }: { view: MapViewMode; onView: (v: MapViewMode) => void }) {
  const completed = useStore((s) => s.completed);
  const [current, ...others] = nextQuests(completed, ISLANDS.length);
  const done = countCompleted(completed);
  const areasDone = ISLANDS.filter((i) => isIslandComplete(completed, i)).length;

  return (
    <div className="quests-window">
      {current ? (
        <section className="quest-now" aria-label="Current quest">
          <p className="quest-now-area">
            <span>
              {current.island.emoji} {current.island.name}
            </span>
            <span>
              {islandDoneCount(completed, current.island)}/{current.island.quests.length} quests
            </span>
          </p>
          <Bar kind="exp" value={islandDoneCount(completed, current.island)} max={current.island.quests.length} label={`${current.island.name} progress`} />
          <h3>{current.quest.title}</h3>
          <div className="btn-row">
            <Link className="btn btn-primary" to={`/island/${current.island.id}/quest/${current.quest.id}`} data-autofocus>
              ▶ Continue
            </Link>
            <Link className="btn" to={`/island/${current.island.id}`}>
              Quest board
            </Link>
          </div>
        </section>
      ) : (
        <p>Every quest is cleared. The realm is at peace.</p>
      )}

      {others.length > 0 && (
        <section>
          <h3>Other open areas</h3>
          <ul className="quest-others">
            {others.map(({ island, quest }) => (
              <li key={island.id}>
                <Link to={`/island/${island.id}`}>
                  <strong>
                    {island.emoji} {island.name}
                  </strong>
                  <span className="quest-others-count">
                    {islandDoneCount(completed, island)}/{island.quests.length}
                  </span>
                  <span className="muted small">Next: {quest.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="quests-foot">
        <span className="muted small">
          {done}/{TOTAL_QUESTS} quests · {areasDone}/{ISLANDS.length} areas cleared
        </span>
        <button type="button" className="btn btn-sm" onClick={() => onView(view === 'map' ? 'list' : 'map')}>
          {view === 'map' ? '📋 All areas as a list' : '🗺️ Back to the map'}
        </button>
      </div>
    </div>
  );
}
