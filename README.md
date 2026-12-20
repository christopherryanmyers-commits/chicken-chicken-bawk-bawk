# Chicken Chicken Bawk Bawk
A family farm puzzle game. Win puzzles, earn stars, fix the farm, find the letter.

| Do this | Command |
|---|---|
| Play on this computer | `npm install`, then `npm run dev`, open http://localhost:5199 |
| Check the rules | `npm test` |
| Play every screen automatically | `npm run build`, then `npm run smoke` (uses Chrome) |
| Measure level difficulty | `npm run sim` |

**Change the words:** `src/data/story.ts`. **Recipes, jobs, gifts, awards:** `src/data/tasks.ts`. **Levels:** `src/data/levels.ts` (one character per square; the key is in `src/match/engine.ts`). Goal counts for crates, snow and chicks are read off the map.
**Add a recording:** put `bawk.mp3` (or `giggle`, `woof`, `bark`, `howl`) in `public/audio/` and add its name to `RECORDED` in `src/systems/audio.ts`.
**Art:** originals are in `art/`; `python tools/build_assets.py` (needs pillow, numpy, opencv) cuts them into `public/art/`.
