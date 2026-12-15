import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { GoldCoinIcon } from '../components/art';
import ItemIcon from '../components/ItemIcon';
import InlineText from '../components/ui/InlineText';
import { armBattle } from '../lib/battleNav';
import { ISLANDS, ISLAND_MAP, REGIONS } from '../data';
import { ITEMS, TOTAL_QUESTS, countCompleted, isIslandComplete, islandDoneCount, levelInfo, nextQuests, questKey, streak, titleFor, toDay, weakSpots } from '../lib/game';
import { goldEarnedTotal, totalStats } from '../lib/stats';
import { useStore } from '../store';
import type { Region } from '../types';

const WEEKS = 26;

export default function Dashboard() {
  const { xp, completed, quizAttempts, submissions, activity, restDays, weak, battleStats, trackedSince, goldStats, gold, purchaseLog, purchases } = useStore();
  const [showAllPurchases, setShowAllPurchases] = useState(false);
  const battleTotals = useMemo(() => totalStats(battleStats), [battleStats]);
  const battleRows = useMemo(
    () =>
      Object.entries(battleStats)
        .filter(([, a]) => a.hints + a.freeHints + a.kos + a.flees > 0)
        .sort(([, a], [, b]) => b.kos + b.flees - (a.kos + a.flees)),
    [battleStats],
  );
  const earned = goldEarnedTotal(goldStats);
  const earnedRows = [
    { label: 'Quests', value: goldStats.quests },
    { label: 'Bonuses', value: goldStats.bonus },
    { label: 'Retro grant', value: goldStats.retro },
    { label: '≈ Before tracking (estimate)', value: goldStats.estimate },
  ].filter((r) => r.value > 0);
  const purchasesNewest = useMemo(() => [...purchaseLog].reverse(), [purchaseLog]);
  const shownPurchases = showAllPurchases ? purchasesNewest : purchasesNewest.slice(0, 10);
  const earlier = purchases - purchaseLog.length;
  const sinceText = trackedSince ? `Tracked since ${new Date(trackedSince).toLocaleDateString()}` : '';
  const navigate = useNavigate();
  const weakAreas = useMemo(() => weakSpots(weak), [weak]);
  const weakTotal = weakAreas.reduce((n, a) => n + a.count, 0);
  const lv = levelInfo(xp);
  const st = streak(activity, restDays);
  const totalMinutes = Object.values(activity).reduce((a, b) => a + b, 0);
  const islandsDone = ISLANDS.filter((i) => isIslandComplete(completed, i)).length;
  const questsDone = countCompleted(completed);

  const weekMinutes = (() => {
    let m = 0;
    const d = new Date();
    for (let i = 0; i < 7; i++) {
      m += activity[toDay(d)] ?? 0;
      d.setDate(d.getDate() - 1);
    }
    return m;
  })();

  // weakest islands by average quiz score
  const byIsland = new Map<string, number[]>();
  for (const a of quizAttempts) {
    const id = a.key.split('/')[0];
    byIsland.set(id, [...(byIsland.get(id) ?? []), a.score]);
  }
  const weakest = [...byIsland.entries()]
    .map(([id, scores]) => ({ island: ISLAND_MAP[id], avg: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length), n: scores.length }))
    .filter((x) => x.island)
    .sort((a, b) => a.avg - b.avg)
    .slice(0, 5);

  const recentQuizzes = [...quizAttempts].reverse().slice(0, 8);
  const recentProjects = [...submissions].reverse().slice(0, 8);
  const next = nextQuests(completed, 4);

  return (
    <div className="dashboard">
      <header className="page-title window">
        <h1>Adventure Log</h1>
        <p className="muted">Your progress, study habits and what to tackle next.</p>
      </header>

      <section className="tiles">
        <Tile icon="⭐" label="Level" value={`${lv.level}`} sub={titleFor(lv.level)} />
        <Tile icon="✨" label="Total EXP" value={xp.toLocaleString()} sub={`${lv.next - xp} EXP to LV ${lv.level + 1}`} />
        <Tile icon="📜" label="Quests" value={`${questsDone}/${TOTAL_QUESTS}`} sub={`${Math.round((questsDone / TOTAL_QUESTS) * 100)}% of the realm`} />
        <Tile icon="🗺️" label="Areas" value={`${islandsDone}/${ISLANDS.length}`} sub="cleared" />
        <Tile icon="🔥" label="Streak" value={`${st.current}d`} sub={`best ${st.best} days`} />
        <Tile icon="⏱️" label="Study time" value={fmtHours(totalMinutes)} sub={`${fmtHours(weekMinutes)} this week`} />
      </section>

      <div className="dash-grid">
        <section className="card">
          <h2>🧭 Continue your adventure</h2>
          {next.length ? (
            <ul className="next-list">
              {next.map(({ island, quest, index }) => (
                <li key={island.id}>
                  <Link to={`/island/${island.id}/quest/${quest.id}`}>
                    <span className="next-emoji">{island.emoji}</span>
                    <span>
                      <strong>{quest.title}</strong>
                      <span className="muted small block">
                        {island.name} · quest {index + 1}/{island.quests.length}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p>Every area is cleared. You are a Living Legend. 👑</p>
          )}
        </section>

        <section className="card">
          <h2>🗺️ Lands</h2>
          {(Object.keys(REGIONS) as Region[]).map((r) => {
            const islands = ISLANDS.filter((i) => i.region === r);
            const total = islands.reduce((n, i) => n + i.quests.length, 0);
            const done = islands.reduce((n, i) => n + islandDoneCount(completed, i), 0);
            return (
              <div key={r} className="region-progress">
                <div className="row-between">
                  <span>{REGIONS[r].name}</span>
                  <span className="muted small">
                    {done}/{total}
                  </span>
                </div>
                <span className="bar" style={{ ['--c' as string]: REGIONS[r].color }}>
                  <span style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
                </span>
              </div>
            );
          })}
        </section>

        <section className="card span-2">
          <h2>📅 Activity (last {WEEKS} weeks)</h2>
          <Heatmap activity={activity} restDays={restDays} />
        </section>

        <section className="card">
          <h2>🎯 Topics to review</h2>
          {weakest.length ? (
            <ul className="plain">
              {weakest.map((w) => (
                <li key={w.island.id} className="row-between">
                  <Link to={`/island/${w.island.id}`}>
                    {w.island.emoji} {w.island.name}
                  </Link>
                  <span className={w.avg < 75 ? 'bad-text' : 'muted'}>
                    avg {w.avg}% · {w.n} tries
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted">Take a few quizzes and your weakest topics will show up here.</p>
          )}
        </section>

        <section className="card">
          <h2>🩹 Weak spots</h2>
          {weakAreas.length ? (
            <>
              <p className="muted small">
                {weakTotal} question{weakTotal === 1 ? '' : 's'} to master, areas with the most weak spots first.
              </p>
              <ul className="weak-list">
                {weakAreas.map(({ island, quests, count }) => (
                  <li key={island.id}>
                    <details>
                      <summary>
                        {island.emoji} {island.name} · {count} weak spot{count === 1 ? '' : 's'}
                      </summary>
                      {quests.map(({ quest, items }) => {
                        const qk = questKey(island.id, quest.id);
                        const cleared = !!completed[qk];
                        return (
                          <div key={quest.id} className="weak-quest">
                            <strong>
                              {quest.title} <span className="muted small">({items.length})</span>
                            </strong>
                            <ul>
                              {items.map((it) => (
                                <li key={it.qid}>
                                  <InlineText text={it.question} />
                                </li>
                              ))}
                            </ul>
                            {cleared ? (
                              <button
                                className="btn btn-sm"
                                data-sfx="confirm"
                                onClick={() =>
                                  navigate(`/island/${island.id}/quest/${quest.id}/battle`, { state: { nonce: armBattle(qk), mode: 'training' } })
                                }
                              >
                                🎯 Train
                              </button>
                            ) : (
                              <Link className="btn btn-sm" to={`/island/${island.id}/quest/${quest.id}`} state={{ focusCheckpoint: true }}>
                                Return to the quest
                              </Link>
                            )}
                          </div>
                        );
                      })}
                    </details>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="muted">No weak spots yet. Questions you miss in battle land here so you can train them.</p>
          )}
        </section>

        <section className="card">
          <h2>⚔️ Battle record</h2>
          {battleRows.length ? (
            <>
              <div className="mini-tiles">
                <MiniTile label="Hints bought" value={battleTotals.hints} sub={`${battleTotals.hintMp} MP spent`} />
                <MiniTile label="Training hints" value={battleTotals.freeHints} sub="free" />
                <MiniTile label="Knockouts" value={battleTotals.kos} sub="HP ran out" />
                <MiniTile label="Flees" value={battleTotals.flees} sub="left a battle" />
              </div>
              <details className="by-area">
                <summary>By area</summary>
                <div className="table-wrap">
                  <table className="stat-table">
                    <caption className="sr-only">Hints, knockouts and flees per area</caption>
                    <thead>
                      <tr>
                        <th scope="col">Area</th>
                        <th scope="col">Hints</th>
                        <th scope="col">Free hints</th>
                        <th scope="col">KOs</th>
                        <th scope="col">Flees</th>
                      </tr>
                    </thead>
                    <tbody>
                      {battleRows.map(([id, a]) => (
                        <tr key={id}>
                          <th scope="row">
                            {ISLAND_MAP[id]?.emoji} {ISLAND_MAP[id]?.name}
                          </th>
                          <td>{a.hints}</td>
                          <td>{a.freeHints}</td>
                          <td>{a.kos}</td>
                          <td>{a.flees}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            </>
          ) : (
            <p className="muted">No battle stats yet. Hints, knockouts and flees are counted from now on.</p>
          )}
          {sinceText && <p className="muted small">{sinceText}</p>}
        </section>

        <section className="card">
          <h2>🪙 Gold</h2>
          <p className="gold-total">
            <GoldCoinIcon size={18} /> Earned: <strong>{earned.toLocaleString()}</strong>
          </p>
          <ul className="plain gold-rows">
            {earnedRows.map((r) => (
              <li key={r.label}>
                <div className="row-between">
                  <span>{r.label}</span>
                  <span>{r.label.startsWith('≈') ? '≈ ' : ''}{r.value.toLocaleString()}</span>
                </div>
                <span className="bar" aria-hidden="true">
                  <span style={{ width: `${earned ? (r.value / earned) * 100 : 0}%` }} />
                </span>
              </li>
            ))}
          </ul>
          {goldStats.estimate > 0 && <p className="muted small">Estimated from the quests you had cleared when tracking began.</p>}
          <p className="row-between">
            <span>Spent (tracked)</span>
            <strong>{goldStats.spent.toLocaleString()}</strong>
          </p>
          <p className="row-between">
            <span>In your purse</span>
            <strong>{gold.toLocaleString()}</strong>
          </p>
        </section>

        <section className="card span-2">
          <h2>🧾 Purchases</h2>
          {purchaseLog.length ? (
            <>
              <ul className="plain purchase-list">
                {shownPurchases.map((p, i) => (
                  <li key={`${p.at}-${i}`} className="row-between">
                    <span className="purchase-name">
                      <ItemIcon id={p.item} size={20} /> {ITEMS[p.item].name}
                      <span className="muted small"> · {p.seller === 'merchant' ? 'Merchant · 25% off' : 'Item Shop'}</span>
                    </span>
                    <span>
                      {p.price.toLocaleString()} gold <span className="muted small">· {new Date(p.at).toLocaleDateString()}</span>
                    </span>
                  </li>
                ))}
              </ul>
              {purchasesNewest.length > 10 && (
                <button className="btn btn-sm" aria-expanded={showAllPurchases} onClick={() => setShowAllPurchases((v) => !v)} data-sfx="toggle">
                  {showAllPurchases ? 'Show fewer' : `Show all (${purchasesNewest.length})`}
                </button>
              )}
              {earlier > 0 && (
                <p className="muted small">
                  {earlier} earlier purchase{earlier === 1 ? ' was' : 's were'} made before history was kept.
                </p>
              )}
            </>
          ) : (
            <p className="muted">Nothing bought yet. Visit the Item Shop near Web Village.</p>
          )}
        </section>

        <section className="card">
          <h2>⚔️ Recent trials</h2>
          {recentQuizzes.length ? (
            <ul className="plain">
              {recentQuizzes.map((a, i) => {
                const [iid, qid] = a.key.split('/');
                const quest = ISLAND_MAP[iid]?.quests.find((q) => q.id === qid);
                return (
                  <li key={i} className="row-between">
                    <span>
                      {ISLAND_MAP[iid]?.emoji} {quest?.title ?? a.key}
                    </span>
                    <span className={a.passed ? 'ok-text' : 'bad-text'}>{a.score}%</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="muted">No quizzes yet.</p>
          )}
        </section>

        <section className="card span-2">
          <h2>💼 Portfolio projects</h2>
          {recentProjects.length ? (
            <ul className="plain">
              {recentProjects.map((s, i) => {
                const iid = s.key.split('/')[0];
                return (
                  <li key={i} className="row-between">
                    <span>
                      {ISLAND_MAP[iid]?.emoji}{' '}
                      <a href={`https://github.com/${s.repo}`} target="_blank" rel="noreferrer noopener">
                        {s.repo}
                      </a>{' '}
                      <span className="muted small">· {new Date(s.at).toLocaleDateString()}</span>
                    </span>
                    <span className={s.passed ? 'ok-text' : 'bad-text'}>
                      {s.passed ? 'Approved' : 'Needs work'} · {s.score}%
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="muted">Most bosses ask for a GitHub repo. Approved projects are listed here, ready for your resume.</p>
          )}
        </section>
      </div>
    </div>
  );
}

function MiniTile({ label, value, sub }: { label: string; value: number; sub: string }) {
  return (
    <div className="mini-tile">
      <span className="tile-label">{label}</span>
      <strong className="mini-value">{value.toLocaleString()}</strong>
      <span className="muted small">{sub}</span>
    </div>
  );
}

function Tile({ icon, label, value, sub }: { icon: string; label: string; value: string; sub: string }) {
  return (
    <div className="tile window">
      <span className="tile-icon">{icon}</span>
      <span className="tile-label">{label}</span>
      <strong className="tile-value">{value}</strong>
      <span className="muted small">{sub}</span>
    </div>
  );
}

function Heatmap({ activity, restDays }: { activity: Record<string, number>; restDays: Record<string, true> }) {
  const end = new Date();
  const start = new Date();
  start.setDate(end.getDate() - (WEEKS * 7 - 1) - end.getDay());
  const days: { day: string; v: number | undefined }[] = [];
  for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const k = toDay(d);
    days.push({ day: k, v: activity[k] });
  }
  const level = (v: number | undefined) => (v === undefined ? 0 : v === 0 ? 1 : v < 30 ? 2 : v < 90 ? 3 : 4);
  return (
    <div className="heatmap-wrap">
      <div className="heatmap">
        {days.map((d) => (
          <i
            key={d.day}
            className={d.v === undefined && restDays[d.day] ? 'h0 heat-rest' : `h${level(d.v)}`}
            title={`${d.day}: ${d.v === undefined ? (restDays[d.day] ? 'zzz: rested by the campfire' : 'no activity') : `${d.v} min studied`}`}
          />
        ))}
      </div>
      <div className="heat-legend muted small">
        Less <i className="h0" />
        <i className="h1" />
        <i className="h2" />
        <i className="h3" />
        <i className="h4" /> More
      </div>
    </div>
  );
}

const fmtHours = (m: number) => (m < 60 ? `${m}m` : `${(m / 60).toFixed(1)}h`);
