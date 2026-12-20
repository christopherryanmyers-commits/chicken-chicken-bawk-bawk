# Chicken Chicken Bawk Bawk — Handoff to Claude Code

> **Update, Dec 19 2026 (v1.0):** the rebuild in section 6 is done for Chapter 1. Sections 4 and 5 describe the old prototype and are history. Start with README.md and PLAN.md.
> Layout: `src/match/engine.ts` is the pure rules (returns phases), `src/scenes/match.ts` plays them back; menus and dialogue are HTML in `src/ui/`. All content is in `src/data/`.
> Loop: puzzle gives a star, stars buy farm jobs, jobs unlock story. Coins come from puzzles, gifts, eggs and Piper. Levels are tuned with `tools/tune.ts`.
> Still open: not tested on a real iPhone; the kitchen mini-game is phase 2; dog sounds are still synthesised.

Written Dec 19 2026 (v0.2). Read this first, then PLAN.md. The builder (Chris) is new to games/apps: explain decisions briefly, teach as you go, and post short milestone notes.

## 1. What this is
A personal-use, family-only mobile/web game for Chris's wife (she plays *Farmscapes* daily). Chicken-themed; their baby daughter Lana is nicknamed "chicken" and was a chicken for Halloween. Not for sale, no ads, no purchases, no accounts, no tracking. Gift target: Chapter 1 by Dec 25 2026, then a new chapter about weekly. Whole game should eventually be ~2 weeks at 10 min/day.

- Name: **Chicken Chicken Bawk Bawk** (alt "Little Chicken's Coop")
- Delivery: home-screen PWA (iPhone 14/15, **landscape only**), offline OK, progress stored on-device only, free GitHub Pages hosting, password-gated (password is in Chris's discovery doc; code stores only a SHA-256 hash — never write the plaintext anywhere)
- Repo: github.com/christopherryanmyers-commits/chicken-chicken-bawk-bawk (old hyphenated URL redirects)
- Tone: giggly, sentimental, cutesy, slightly chaotic; puns and dry wit; challenge is real and ramps up; daily reward, not daily task. **She plays muted → every sound needs a text bubble.**
- Safety rules: no real photos in game files (cartoon renditions only); upload only cropped single-subject photos to image tools; the repo is public so nothing private goes in it.

## 2. Design decisions (from Chris's discovery doc)
Priorities: (1) match-3 with move limits + lives/hearts, (2) farm-building with a fixed layout that fills in, (3) hidden-object "lost chicks" (celebration = Lana smiling in chicken costume).
- Wandering chickens: tap → audible "bawk bawk" + text bubble. After 3 taps **Sam** appears and chases them.
- Mini-game: Overcooked-style, Claude's choice. No replaying missions. Hints come from Ryan or Ace (barks / points the way).
- Collectibles: eggs, coins, recipe cards (Chris supplies her favorites later), golden eggs, matching mom-daughter outfits. Collection book = memory album. Achievements. Surprise gifts from Chris inside the game. Unlocks: buildings, decorations, story chapters, new tasks (e.g. sell recipes at market).
- Story: fixed family adventure with a real ending and an **unlockable final letter** (Chris writes it later; hint at it along the way). Villain **Piper** (mischievous, fence-jumping, always comes back; opening problem and ending built around her). Seasons change with progress. Scenes = mix of comic panels, dialogue, postcards, kept short. Claude chooses setting, colors, chicken names/personalities, extra animals. Chris gave no real memory to include, so invent one.
- Art: storybook illustration, 2D, chunky friendly UI, "cutesy, comical, not full Pixar". Hidden-object detail comparable to Farmscapes. Few-frame animations.
- Audio: text + music, no voice acting. Code-synthesised SFX for now. **Dog sounds are placeholders** (`SFX.woof`). Chris will record: bawk call, Lana giggle/babble, family jingle, Ace bark, Sam woof, Piper bark/howl, Ryan one-liners; whatever he skips, synthesise.
- Chapter 1 scope: winter look; hub with 4 repairable buildings; ~12 match-3 levels; intros of all 6 characters + Piper; one hidden-chick scene; daily reward; first recipe card; collection book; golden egg.

## 3. Characters (guide = "Ryan", the user)
| Who | Look / role | Art files |
|---|---|---|
| Ryan | backwards snapback (main), cowboy hat variant; always cooking/farming | art/cut/ryan_0-4, ryancow_0-4 |
| Vanessa | overalls + floral bandana; jokes, problem-solving, runs everything; chicken-costume variant | vanessa_0-4, vanchick_0-4 |
| Lana | baby, chicken costume (main), farmer-girl, pink outfit; smiley, babbling, waves; app icon = chicken Lana | lana_0-5, lanaout_0-5 |
| Ace | loyal cream lab, tennis ball in mouth | ace_0-5 |
| Sam | docile German shorthaired pointer (black/white spotted, green collar), chases animals | sam_0-5 |
| Piper | tan husky/shepherd/boxer mutt, black shock collar w/ red light | piper_0-6 (one is the fence) |
| Chickens | 6 designs × 2 poses (white+red bow, brown+glasses, yellow chick, grey+blue scarf, black rooster, golden sparkle hen) | chickens_0-11 |

Sprites in `art/cut/` are transparent PNG cutouts (cleaned); game-ready scaled copies are in `assets/`. Contact-sheet originals are in `art/raw/*.jpg`. Pose order within a sheet is not guaranteed — check visually. The user's own dog renders (`Photos for characters/*animated.PNG` in his local folder `~/Desktop/ChickenChikenBawkBawk`) are the style anchor.

### Image generation workflow (Higgsfield MCP)
Model `seedream_5_5` (~1.5 credits/image at 2k; ~1,200 credits at start). Character sheet = reference images + style anchor + "6 poses on plain cream background, evenly spaced, no overlap". Then `remove_background`, download from the result URL, split with OpenCV connected components (dilate mask 25px, drop blobs < 8000 px², clean to the largest component). Uploads: `media_upload` → curl PUT → `media_confirm`. Weak spots: it merges adjacent poses (split manually), and animal pose lists sometimes drop one pose.

## 4. Current code (v0.2) — what exists
Vanilla JS + Phaser 3 (local copy in lib/), no build step. Files: index.html (password gate + rotate overlay), game.js (~170 lines, everything in one file), sw.js (network-first cache), manifest.json, assets/, PLAN.md.
Scenes: Boot, Title, Intro (7 tap-through story beats), Hub (4 emoji buildings fixable with eggs, 6 wandering hens, Sam chase, daily gift, buttons), Match (7×7 grid of emoji tiles, 12 level configs, hearts), Hunt (6 hidden chicks + Lana/Vanessa celebration), Book. Save = localStorage key `ccbb_save_v1`.

## 5. Honest assessment: why v0.1/0.2 was ugly and buggy
Chris tested and said it's ugly and buggy with too many errors. Causes I know of (his exact bug list wasn't captured — **ask him for it / run the game and write it down before fixing**):
- **Placeholder visuals:** emoji tiles and buildings, programmatic gradient + triangle trees, no real UI art, no layout polish; fixed 1280×720 coordinates hard-coded per scene, overlapping labels/sprites in Hub.
- **Match-3 is minimal:** pointer-rounding picks, two-tap swap only (no drag), no hint, no no-moves shuffle, no special tiles/obstacles/goal types, difficulty is just goal score; async chain with a `busy` flag that can strand input; random refill can create unplayable boards; score goal only.
- **No dynamics:** no idle animation, particles, parallax, day/night, weather beyond snow dots, chicken behavior is a left-right slide; sprites are static single poses.
- **Structure:** one file, no state machine, no data-driven levels/story, no tests; service worker caches network-first without versioned assets; AudioContext created before a user gesture; password hash sits in public repo (deterrent only).
- Pages hosting, iPhone install behaviour, safe-area/notch and audio-unlock on iOS were **not tested on a real iPhone** by me.

## 6. Recommended rebuild plan (Claude Code)
1. **Tooling:** Vite + TypeScript + Phaser 3, `npm run build` → `dist/` deployed by a GitHub Actions Pages workflow; vite-plugin-pwa (precache, versioned). Playwright smoke tests (load, password, each scene, a full match-3 level with seeded RNG) at 844×390 and 932×430; run them before every push.
2. **Architecture:** `src/scenes/*`, `src/systems/` (save, audio, i18n-free text/bubbles, tween helpers), `src/data/` (levels.json, story.json, buildings.json, chickens.json, recipes.json). Everything content-wise data-driven so new weekly chapters = new JSON + art, no code. Scale mode FIT with safe-area insets; design to 1334×750.
3. **Make it dynamic:**
   - Match-3: drag-swap + tap, hint after idle, auto-shuffle, special tiles (4-match line, 5-match bomb "golden egg"), obstacles (snow, crates, ice), goal types (collect N eggs, clear snow, free chicks, score), move limit + hearts regen timer, combo VFX, star ratings, level map. Difficulty curve that is genuinely harder later. Egg/coin burst particles; screen shake on big combos.
   - Farm hub: chicken AI (idle/wander/peck/nap/flee), depth sorting, parallax layers, day→dusk lighting, snow/weather, building repair animations, decorations placement slots, Sam chase scene, Ace hint animation, seasonal swap per chapter.
   - Characters: 2–4 frame idle/walk loops (squash-stretch tweens where no frames exist), speech bubbles on every sound.
   - Story: scene runner with panels, postcards, Piper beats between level groups; collection book with photo-album styling and the locked "final letter".
   - Hidden-object: larger scenes, varied placement/size/occlusion, hint button, silhouette tray.
   - Mini-game (Overcooked-style) and recipe selling at the market.
   - Audio: AudioManager with synth fallback + slots for recorded files; mute-by-default friendly; unlock on first tap (iOS).
4. **Art still needed:** real buildings (coop, barn, market stall, kitchen) in broken+fixed states, winter farm background (layers), match tiles (egg, corn, apple, carrot, sunflower, strawberry), UI frame/buttons/icons, golden egg, recipe card template, postcards/comic panels, more hidden-object scenes, app icon polish (Lana chicken on pastel). Keep the dog-render flat storybook style.
5. **Deploy:** Pages from Actions; Chris installs via Safari → Share → Add to Home Screen. Test on his wife's actual phone in landscape.

## 7. Open items / to ask Chris
- His concrete list of bugs and what looked ugly (screenshots help).
- Her favorite recipes (names + a line each) for recipe cards.
- Recordings (see §2) — he'll drop files in the shared folder; placeholders until then.
- Memory/story seed: none provided, invent a gentle one; final letter text comes from him later.
- Credits: check Higgsfield balance before big art batches.

## 8. Context notes
- The cloud sandbox used so far is temporary; **the repo is the source of truth** (code, assets/, art/cut/, art/raw/ contact sheets).
- Higgsfield uploads may be used for model training by default (deleting stops future use only); Chris is fine with it for cropped cartoon-reference photos.
- Plugins he added to his account for this project: frontend-design, GameGene (`gamegene:game-design-consult` for design questions, e.g. match-3 progression), Audiorective (web audio).
