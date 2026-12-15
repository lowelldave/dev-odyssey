import { useEffect, useRef, useState } from 'react';
import PartyPanel from '../components/PartyPanel';
import { downloadSave, guarded } from '../lib/save';
import { sfx } from '../lib/sound';
import { deleteSnapshot, useSnapshots, type SnapshotMeta } from '../lib/snapshots';
import { TEXT_SPEEDS, TEXT_SPEED_LABEL } from '../lib/textSpeed';
import { useReducedMotion } from '../lib/motion';
import { useTextSpeed } from '../lib/useTextSpeed';
import { useTypewriter } from '../lib/useTypewriter';
import { computeBadges } from '../lib/badges';
import { levelInfo, titleFor } from '../lib/game';
import { useStore } from '../store';

const AVATARS = ['🧑‍💻', '👩‍💻', '👨‍💻', '🧙', '🏴‍☠️', '🦊', '🐙', '🦉', '🐉', '🤖', '🧜', '🦸'];

export default function Profile() {
  const s = useStore();
  const lv = levelInfo(s.xp);
  const badges = computeBadges(s);
  const earned = badges.filter((b) => b.earned).length;
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState('');
  const [tokenDraft, setTokenDraft] = useState(s.githubToken);
  const snapshots = useSnapshots();
  const reduced = useReducedMotion();
  const speed = useTextSpeed();

  // achievements shown as new here stop being new when you leave the page
  const unseen = badges.filter((b) => b.earned && !s.badgesSeen[b.id]).map((b) => b.id);
  const unseenRef = useRef(unseen);
  unseenRef.current = unseen;
  useEffect(
    () => () => {
      if (unseenRef.current.length) useStore.getState().markBadgesSeen(unseenRef.current);
    },
    [],
  );

  const importFile = async (f: File) => {
    try {
      const text = await f.text();
      setMsg(guarded((force) => s.importData(text, { force }), 'Import') ? '✅ Save imported.' : CANCELLED);
    } catch (e) {
      setMsg(`⚠️ ${e instanceof Error ? e.message : 'Import failed.'}`);
    }
  };

  const restore = (m: SnapshotMeta) => {
    if (!confirm('Restore this snapshot? Your current save is snapshotted first.')) return;
    try {
      if (guarded((force) => s.restoreSnapshot(m.id, { force }), 'Restore')) {
        setMsg('Snapshot restored.');
        sfx('save');
      } else setMsg(CANCELLED);
    } catch (e) {
      setMsg(`⚠️ ${e instanceof Error ? e.message : 'Restore failed.'}`);
    }
  };

  return (
    <div className="profile">
      <section className="player-card window">
        <div className="player-avatar">{s.avatar}</div>
        <div className="player-info">
          <input className="name-input" value={s.name} onChange={(e) => s.setProfile({ name: e.target.value })} aria-label="Your name" maxLength={30} />
          <p className="title-line">
            LV {lv.level} · {titleFor(lv.level)}
          </p>
          <div className="avatar-pick">
            {AVATARS.map((a) => (
              <button key={a} className={a === s.avatar ? 'on' : ''} onClick={() => s.setProfile({ avatar: a })} aria-label={`Use avatar ${a}`}>
                {a}
              </button>
            ))}
          </div>
        </div>
      </section>

      <PartyPanel />

      <section>
        <h2 className="badges-title">
          🎖️ Achievements ({earned}/{badges.length})
        </h2>
        <div className="badges">
          {badges.map((b) => (
            <div key={b.id} className={`badge window ${b.earned ? 'earned' : ''}`} title={b.desc}>
              <span className="badge-emoji">{b.earned ? b.emoji : '❔'}</span>
              <strong>
                {b.name}
                {b.earned && !s.badgesSeen[b.id] && <span className="badge-new">New!</span>}
              </strong>
              <span className="muted small">{b.desc}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="card settings">
        <h2>⚙️ Settings</h2>

        <h3>GitHub token (optional)</h3>
        <p className="muted small">
          Without a token, GitHub allows 60 API requests per hour, which covers a few project checks. A fine-grained personal access token with
          read-only access to public repositories raises the limit to 5,000. It is stored only in this browser and sent only to api.github.com.
        </p>
        <div className="repo-row">
          <input type="password" value={tokenDraft} onChange={(e) => setTokenDraft(e.target.value)} placeholder="github_pat_…" autoComplete="off" />
          <button className="btn" onClick={() => (s.setToken(tokenDraft), setMsg(tokenDraft ? '✅ Token saved.' : 'Token cleared.'))}>
            Save
          </button>
        </div>

        <h3>Window style</h3>
        <p className="muted small">The pixel skin gives menus hard stepped corners. Notebook pages stay as they are.</p>
        <div className="seg" role="group" aria-label="Window style">
          <button className={s.uiSkin === 'classic' ? 'on' : ''} aria-pressed={s.uiSkin === 'classic'} onClick={() => s.setUiSkin('classic')} data-sfx="toggle">
            Classic
          </button>
          <button className={s.uiSkin === 'pixel' ? 'on' : ''} aria-pressed={s.uiSkin === 'pixel'} onClick={() => s.setUiSkin('pixel')} data-sfx="toggle">
            Pixel
          </button>
        </div>

        <h3>Text speed</h3>
        <p className="muted small">How fast the Sage speaks and boss-project reports are revealed.</p>
        <div className="seg seg-wrap" role="group" aria-label="Text speed">
          {TEXT_SPEEDS.map((t) => (
            <button key={t} className={s.textSpeed === t ? 'on' : ''} aria-pressed={s.textSpeed === t} onClick={() => s.setTextSpeed(t)} data-sfx="toggle">
              {TEXT_SPEED_LABEL[t]}
            </button>
          ))}
        </div>
        {reduced && <p className="muted small">Your device asks for reduced motion, so text always appears instantly.</p>}
        <TextSpeedPreview key={speed} />
        <div className="btn-row">
          <button className="btn btn-sm" onClick={() => (s.forgetDialogue('intro'), setMsg("The Sage will greet you again."))}>
            Replay the Sage's intro
          </button>
        </div>

        <h3>Backup</h3>
        <p className="muted small">Progress is saved in this browser. Export a backup to move it to another device.</p>
        <div className="btn-row">
          <button className="btn" onClick={downloadSave}>
            ⬇ Export save
          </button>
          <button className="btn" onClick={() => fileRef.current?.click()}>
            ⬆ Import save
          </button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => {
              const f = e.target.files?.[0];
              // clear so choosing the same file again still fires onChange
              e.target.value = '';
              if (f) void importFile(f);
            }} />
          <button
            className="btn btn-danger"
            onClick={() => {
              if (confirm('Reset ALL progress? A snapshot is kept, but export a backup first if you might want it.')) {
                try {
                  setMsg(guarded((force) => s.reset({ force }), 'Reset') ? 'Progress reset.' : CANCELLED);
                } catch (e) {
                  setMsg(`⚠️ ${e instanceof Error ? e.message : 'Reset failed.'}`);
                }
              }
            }}
          >
            Reset progress
          </button>
        </div>
        <h3>Snapshots</h3>
        {snapshots.length ? (
          <ul className="snapshot-list">
            {snapshots.map((m) => {
              const when = new Date(m.at).toLocaleString();
              return (
                <li key={m.id} className="snapshot">
                  <div>
                    <strong>Before {m.reason}</strong> <span className="muted small">{when}</span>
                    <div className="muted small">
                      LV {m.summary.level} · {m.summary.quests} quest{m.summary.quests === 1 ? '' : 's'} · {m.summary.gold.toLocaleString()} gold
                      {m.summary.name !== s.name && ` · ${m.summary.name}`}
                    </div>
                  </div>
                  <div className="snapshot-actions">
                    <button className="btn btn-sm" onClick={() => restore(m)} aria-label={`Restore the snapshot from ${when}`}>
                      Restore
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={() => {
                        if (confirm('Delete this snapshot?')) {
                          deleteSnapshot(m.id);
                          setMsg('Snapshot deleted.');
                        }
                      }}
                      aria-label={`Delete the snapshot from ${when}`}
                    >
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="muted small">No snapshots yet. The last 3 saves are kept here automatically before an import or a reset.</p>
        )}
        {msg && <p role="status">{msg}</p>}
      </section>
    </div>
  );
}

const CANCELLED = 'Cancelled: nothing changed.';
const PREVIEW = 'The Sage clears her throat… This is how fast I speak.';

/** Types a sample line at the chosen speed; the parent keys it by speed so it replays on each change. */
function TextSpeedPreview() {
  const { shown } = useTypewriter(PREVIEW, false);
  return (
    <p className="text-preview">
      <span aria-hidden="true">{PREVIEW.slice(0, shown)}</span>
      <span className="sr-only">{PREVIEW}</span>
    </p>
  );
}
