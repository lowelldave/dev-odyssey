# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

Dev Odyssey is a JRPG-styled, client-only learning roadmap: 38 "areas" (islands) of sequential quests across 4 regions. Each quest ends in a quiz battle, and each area ends in a boss. 32 bosses are projects graded rule-by-rule against a public GitHub repo; the 6 theory areas (web, security, cloud, architecture, ai-fundamentals, llm) end in a 30-question boss quiz battle instead. There is no backend: all progress lives in `localStorage`. The app is deployed to GitHub Pages at https://lowelldave.github.io/dev-odyssey/.

## Commands

```bash
npm install
npm run dev        # Vite dev server on http://localhost:5173 (.claude/launch.json entry "dev-odyssey")
npm run build      # tsc -b && vite build, outputs the static site to dist/
npm run typecheck  # tsc -b --noEmit
npm run preview    # serve the built dist/
```

There is no test runner and no linter. Verify changes with `npm run typecheck` and `npm run build`, plus the dev-mode content check (below) in the browser console. Pushing to `main` deploys to GitHub Pages via `.github/workflows/deploy.yml`.

Stack: Vite 5, React 18, TypeScript 5 (strict), react-router-dom 6 (`HashRouter`, required for Pages), zustand 5 with `persist`, and plain CSS. `vite.config.ts` uses `base: './'`, so assets resolve relative to the page.

## Architecture

### Content is data (`src/data/`)
- `core.ts`, `polyglot.ts`, `stacks.ts`, `ai.ts` export the islands, written with the compact builders in `helpers.ts`:
  - Quests and checkpoints: `quest`, `boss` (repo project), `bossQuiz` (boss quiz battle), `quiz`/`q`, `project`.
  - Rule helpers: `file`, `has`, `dep`, `pyDep`, `dockerfile`, `ciWorkflow`, `portfolio(minCommits)`, etc.
- Island `pos` coordinates are authored on a 2800×1900 plane. `requires` lists prerequisite island ids, which form the unlock graph and the roads on the map.
- The last quest of every island must be a boss (`boss` or `bossQuiz`) with quest id `boss`. Saves are keyed by that id, so never rename it.
- `bossPools/*.ts` holds the 30 own questions of each quiz boss. `withBossPools` in `index.ts` adds the area's other quiz questions, tagged with `home` (`island/quest`) so their weak-spot stats stay under the original quest. A quiz boss's tutorial becomes `sideGuide`, shown under the optional, ungraded side project.
- `tutorials/*.ts` holds step-by-step tutorial content keyed `"islandId/questId"`. `index.ts` merges these into quests (`withTutorials`), and a tutorial's `quiz` is **merged into** the quest's question pool (its wording wins on duplicates). Every quiz quest has one, and it must teach the answer to each of the quest's questions: when you add or change a question, extend the steps too (and never reword a question, weak-spot stats are keyed by its text). The first 5 Heartlands files are keyed by quest id, the others by `islandId/questId`. Step bodies support only paragraphs, `- ` and `1. ` lists and `` `code` ``. Bosses without a tutorial fall back to `lessons`/`practice`.
- `monsters.ts` names each area's minion and boss (one of 8 sprite families). Each normal quest holds back one minion and the boss quest holds back the boss.
- `index.ts` runs **dev-only content validation** that logs to the console:
  - duplicate ids
  - unknown prerequisites
  - bad quiz answer indexes
  - a missing boss
  - tutorials keyed to unknown quests

  Check the console after editing content.

### Game state and rules
- `src/lib/battle.ts` holds the battle rules. Every number of a fight (draw, monster HP, miss damage, pass percent) comes from the `BattleRules` object on its checkpoint: `REGULAR_BATTLE` or `BOSS_BATTLE`. Don't hardcode them or branch on `quest.boss`.
  - **Criticals and charges** (pure functions in `battle.ts`, state in `BattleQuiz`, nothing persisted): a hero crit is every 3rd unaided correct answer in a row (`isHeroCrit`; weak-spot questions are not critical on their own). The third combo dot stays lit until the next question, then the combo restarts. A crit doubles the bar drop but never changes who wins (`monsterHpLeft` keeps the bar above the pass-mark floor and at 1 HP until the finishing blow, which plays on every win). The monster charges on `rules.charges` questions (1 regular, 3 boss; `chargeTurns`, never the first question, none in training); a miss there is an enemy crit (`takeHit(range, true)` = top of the range; the shield still blocks it).
  - **Boss attacks:** the quiz-boss families (drake, golem, specter) have two attacks, a body one and a ranged one; every other monster has one. `fx/attacks.ts` (`attackFor`) alternates them per battle, starting with the first. The counter is a ref in `BattleQuiz`, never persisted, and the choice is visual only.
  - **Battle effects:** `components/battle/BattleStage.tsx` draws the stage with the jointed models in `battle/models/`; `battle/fx/` holds the GSAP timelines, particles and intro, and `useBattleFx` drives them. `fx/engine.ts` is a separate lazy chunk (GSAP): `BattlePrep` calls `preloadBattleFx()`, the map and lessons never load it, and if it fails to load the battle shows outcomes only. Saved state changes the instant an answer is given; the visible bars follow the **BarsApi timing rule**: `setText` at 0 ms, `setBar` on the impact frame. `BattleQuiz` holds each bar at its old fill while an effect plays (`runFx`) and lets go when the effect ends, is skipped or cut, so nothing depends on an animation finishing. Next, potion, ether, flee and leaving call `finish()`/`cancel()`. The clear is recorded by the finishing-blow promise, a 6 s safety timeout, or the unmount flush, exactly once.
  - **Hero swings:** the hero's attacks play at `HERO_PACE` (0.65, `fx/controller.ts`); the times in the timelines and below are effect time, so divide by it for real time (the finishing blow is 2.5 s written, about 4.4 s on screen: `finishRate` also slows its last impact, 1.7-1.9 s). `SWINGS` in `fx/moves.ts` is a wind-up, mid point, cut and follow-through for the `down` and `rise` cuts; criticals and the finishing blow chain `critDown`/`finishDown` into `rise`, and the finishing blow ends on a third, biggest `finishDown`, where the bar and number land. The arm angles all run one way (a pose that wraps past 180° sends the arm through the body). The blade is keyed separately on purpose (`blade` in `armed`): `down` at 0, 100 and 450 ms, `rise` at 150, 350, 450 and 500 ms (the last, `RISE_SETTLE`, only when it is played on its own). The legs take one long `dashStep`, not a run. `crescent` (`fx/fxkit.ts`) draws the huge slash along the swing's own `arc`, in step with the arm (`arcAt`).
  - **Big words and cut-in:** CRITICAL and FINISHING BLOW are `c.shout(...)`, and the hero's close-up before the finishing blow's last slash is `c.cutIn(life)` (both `fx/shout.ts`): SVG in stage units in the numbers layer, kept as tails, so they follow the effect's speed and go when it is cut. `film: true` (finishing blow only) adds the film bars and the dark stage behind the fighters. `warmWords` draws them once behind the intro so the first one doesn't drop frames (the browser still compiles some shaders once per profile, on the very first finishing blow). The words' places (`critWord`, `FINISH_WORDS`, `CRIT_NUM`) are in `fx/fxkit.ts`.
  - **Early finish:** once the pass is certain and the bar is at its last point (`finishReady` in `BattleQuiz`), the stage shows a Finishing Blow button (`.finish-now`, key F) that ends the battle through the same `endFight()` as the last question. Unanswered questions count as not answered right, so ending early gives up the flawless bonus.
  - **Lost on points:** when the questions run out unwon, `loseFight()` in `BattleQuiz` plays one of two endings, then opens the same lose screen as a knockout (`DefeatModal`, its `ending` prop sets the text). At `ENEMY_FINISH_HP` (25) or less the enemy strikes a finishing blow (`enemyFinish`: the family's own critical attack after a wind-up; the store's `knockOut` takes the HP left, the hero wakes at 25). Above it the enemy leaves (`enemyLeave`: `EXIT` in `fx/enemy.ts` says how each family vanishes or flees; HP is kept). Training has neither.
  - **Hero condition:** `heroCondition(hp)` in `lib/battle.ts` gives four looks: 0 fresh, 1 scuffed (75 HP or less), 2 wounded (below 50), 3 spent (`ENEMY_FINISH_HP` or less). All the wear is always drawn in `BattleHero` (`Wear`, `hp-*` classes) and hidden; `data-hp` on an ancestor shows it (`styles/hero-condition.css`), so React never touches the model mid-effect. `BattleQuiz` sets `data-hp` from the bar the player sees, so the look changes on the impact frame. Outside battles wrap the hero in `art/HeroCondition`. In battle, `SAG` and `BREATH` in `fx/idle.ts` add the slumped stance and heavier breathing between effects.
  - **Sword sounds:** `lib/slashsynth.ts` builds three steely swings from the level tables in `lib/slashLevels.ts` (generated, don't edit by hand); `preloadBattleFx` prepares them before the first blow. `swing` is loudest `len` after it starts, on the impact; `cut` adds only the punch of a big blow there; `hit` is a whole blow at once, for places without a swing (fallback, reduced motion, project bosses). Normal hits take the three swings in turn. The weight sets level, pitch and punch: `light` hit (no punch), `heavy` critical, `huge` and `final` finishing blow. Keep the peak under 1 after the 0.5 master gain.
  - **Battle backgrounds:** `battle/Backdrop.tsx` shows one painted picture per landmark kind (`src/assets/backdrops/*.webp`); a boss gets the same picture darkened in CSS. `BattlePrep` preloads it.
  - **Battle layout:** `styles/battle-layout.css` pins `.battle-pin` (the stage) under the top bar so attacks play in view while answering; `--stage-h` is the only place the stage height is set, and `BattlePage` measures `--hud-h`. `scroll-padding-top` keeps questions and focused buttons clear of it. The battle is one panel (`.battle-panel`, parchment without the `<Paper />` sheets): the stage fills its top edge to edge, and `.battle-body` below holds the small quest title with Flee beside it, the question and the results. HP and MP are `.vitals`, laid over the stage's top corners inside `.battle-pin` (so they stay in view); the hero's side fades out on a win, clear of the finishing blow's close-up. Viewports under 481 px tall don't pin.
- `src/lib/items.ts` holds the gold and item rules (prices, carry limits, `rollQuestGold`, `retroGold`). The store keeps `gold` and `items` (persist v4 grants past clears gold once via `consumeRetroGrant`), and the auto-shield flag lives on the persisted `battle`.
- `src/store.ts` is the single zustand store, persisted under the localStorage key `dev-odyssey-save` (`version` + `migrate`; `celebration` is excluded from persistence).
  - `completed` is keyed by `questKey(islandId, questId)` = `"island/quest"`.
  - `completeQuest()` computes XP, area completion, newly unlocked areas and level-ups, and raises the `celebration` modal.
  - `purifiedSeen` records which areas have already played their map purification animation.
  - Adding a new field: add it to `initial`. Persisted state is shallow-merged, so old saves pick up the default.
- `src/lib/game.ts` holds the progression rules:
  - XP values and levels.
  - Quest and island state: `islandState` → `locked | open | active | complete`.
  - Unlocking (`isIslandUnlocked`, `newlyUnlockedBy`) and the streak.
- Persist v5 adds `weak` (miss stats per question, keyed `island/quest#qid` where qid = FNV-1a hash of the normalised question text, `lib/weak.ts`), `merchant` (the 48 h, 25%-off travelling merchant set on purification), `purchases`, `potionAreas` and `ironWill` (the First Purchase and Iron Will badges). Training mode (`BattlePage` state `mode: 'training'`) never creates a `battle` record and records nothing except weak-spot stats and streak activity.
- `src/lib/github.ts` runs boss-project checks against the GitHub REST API: the repo meta, a recursive tree, raw file contents and a commit count from the `Link` header. An optional user token comes from the store. Rule kinds are defined in `types.ts` (`file`, `contains`, `dep`, `readme`, `commits`, `homepage`, `description`, `fileCount`).
- `src/lib/sound.ts` synthesises RPG sound effects with Web Audio (no audio files) and respects `store.sound`. `App.tsx` installs one global click listener that plays a sound for buttons and links. Elements choose a sound with `data-sfx="confirm|back|toggle|none"`.

### The world map (isometric SVG)
- `components/Overworld.tsx`: world space, projection and layout.
  - **Scale and projection:** the world is scaled by `WS` (1.6). The projection is `project(x, y)`: sx = (x−y)·0.72 + OX, sy = (x+y)·0.36 + OY.
  - **Layout:** `layoutPositions` jitters each island deterministically with a seeded `rng`. It then relaxes them apart in **screen space** using an ellipse, clamped to per-region boxes.
  - **Sprites:** landmark sprites (`LandmarkBody`, `GroundTile` in `components/Landmarks.tsx`; keep their outlines, `AreaDamage` cuts follow them), scenery (`scatterDecorations`, each piece tagged with its nearest area) and corrupted scenery variants (`corruptKind`).
- `components/map/MapHud.tsx`: the map's overlay: the hero (portrait, level, HP/MP/EXP) in the top left corner and the Inventory, Quests and Menu icons in the top right one (bare icons, `MapGlyph`; the background shows on hover, focus or press; the zoom buttons in the lower right corner look the same). It is the map page's only header: tents and ethers are used in the Inventory (`ItemsWindow`), and Continue, the quest board and the map/list switch live in `QuestsWindow`. It is a sibling of `.map-wrap`, so presses on it and its sheets never start a drag. In the list view it sits above the cards.
- `lib/gate.ts`: a sealed area can't be opened. `mayEnter(island)` shows a toast naming the areas to clear first and returns false; the map and `AreaLink` (use it for any link to an area that may be sealed) call it, and `IslandPage` sends typed addresses back to the map with the same toast.
- `components/AreaScene.tsx`: one area's plot, rendered from its progress.
  - **Corruption level:** `sceneInfo` → `level` 0 (purified) … 3 (fully corrupted), 4 (sealed). Corruption is an ashen `feColorMatrix` filter (`corrupt-1..3`).
  - **Damage:** `components/AreaDamage.tsx` breaks the landmark and its plot by level (3 and 4 worst): `DAMAGE` holds each landmark kind's cuts, holes, fires and foot line, so a new landmark kind needs an entry there.
  - **Overlays:** cracks, smoke plumes, storm cloud and one `Monster` per uncleared quest. Purified areas get villagers and flowers. Sealed areas get red veins, thorns and thick smoke (`SealedSmoke`). Animate smoke as whole groups, never puff by puff: 38 sealed areas can be on screen at once.
  - **Filters and gradients:** `SceneDefs` must be rendered inside the `<defs>` of any SVG that uses `AreaScene`.
  - **Where it's used:** both on the map and in the `IslandPage` hero.
- **One hero drawing:** `battle/models/BattleHero.tsx` is the hero everywhere: the map (`Hero` in `Overworld.tsx`), the portraits (`art/Portrait.tsx`) and the defeat screen (`art/HeroDefeated.tsx`) draw it small, so change the hero only there. After changing a battle model's shape, regenerate `models/rig.ts` (its header says how). The map's small monsters (`components/MapMonsters.tsx`) are simple separate drawings in the battle models' colours: change both together.
- `pages/WorldMap.tsx`: the map page.
  - **Camera:** works in screen space by changing the SVG `viewBox`. It supports drag-to-pan (pointer capture only after 5px), Ctrl+wheel zoom (a native non-passive listener) and the zoom buttons.
  - **Roads:** `lib/roads.ts` routes every `requires` link over one shared grid (following an existing road is cheap, running beside one is dear), so links merge into trunk roads that split at junctions and stay off other areas' tiles. `components/MapRoads.tsx` draws the network as dirt trails, layer by layer, in ground units (y doubled, inside `scale(1 0.5)`). A stretch is open when any link on it starts from a cleared area; hovering an area lights the shortest way there from the hero (`findRoute`). `roads()` in `WorldMap.tsx` builds it once, on first use.
  - **Blight and scenery:** draws a blight gradient around each unpurified area. Nearby scenery shows dead variants until the area's progress catches up.
  - **Purification:** plays the one-time purification animation for newly completed areas.

### Pages and UI
- Routes are defined in `App.tsx`:
  - `/` is the map.
  - `/island/:id` is the quest board.
  - `/island/:id/quest/:qid` is the quest page.
  - `/dashboard` is the Adventure Log.
  - `/profile` is the Status page and settings.
- **Island page:** `components/QuestBoard.tsx` renders the quests as pinned paper notes.
- **Quest page:**
  - `TutorialView` renders tutorial content, falling back to the briefing and training when a quest has none.
  - The checkpoint uses `QuizRunner` or `ProjectChecker`, and both take a `next` link shown on a pass.
  - The study timer handles a timer that is already running for another quest.
- **Notebook pages:** quest page sections use the `paper` class plus a `<Paper />` child (`components/Paper.tsx`).
  - Only the backing sheet is rotated (`--tilt`), never the content.
  - `.paper` redefines the colour tokens (`--text`, `--muted`, `--gold`, `--line`, `--slot`, …) to ink-on-paper values, so nested components re-theme automatically. `.code-block` inside a paper restores the dark palette.
- **Styling:**
  - All styling is in `src/styles.css`, built on CSS custom properties.
  - "Windows" (`.window` / `.card`) use the blue JRPG menu look in both themes. The page background switches with `prefers-color-scheme`.
  - Fonts are Quantico (`--pixel`, used for UI and headings), Inter (body), JetBrains Mono (code) and Caveat (paper headings), loaded in `index.html`.

## Agent team (`.claude/agents/`)

For feature work, use the project agents in this order:
1. **planner** (Opus, read-only): researches comparable apps and writes the implementation plan.
2. **designer** (Sonnet): gathers references in Canva (mood boards and generated concept images, kept in the Canva folder `Dev Odyssey references`), then creates original SVG and CSS assets. It shows a preview in `design-previews/` (git-ignored) for approval first.
3. **animator** (Sonnet): designs and builds battle animations and effects, with libraries such as three.js or GSAP where they earn their weight. It makes a playable preview in `design-previews/` for approval first.
4. **coder** (Sonnet): implements the plan and the assets.
5. **tester** (Sonnet): tests everything in the plan, plus actions, error paths, input edge cases and refresh/persistence, in the running app. It never edits app code.

Subagents can't call each other, so the main session orchestrates. After the coder finishes, run the **`qa-loop`** skill (`.claude/skills/qa-loop/`). It sends the tester's bug reports to the coder and re-tests, looping until all pass. It stops after 5 rounds, or when a bug repeats, and asks the user.
