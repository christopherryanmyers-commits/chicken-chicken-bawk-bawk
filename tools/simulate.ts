import { Engine, seeded } from '../src/match/engine';
import { LEVELS, dailyLevel, harvestLevel } from '../src/data/levels';
// Two bots bracket a person: "casual" plays the best-looking move half the time, "sharp" always.
function play(l: typeof LEVELS[0], seed: number, sharp: number) {
  const rng = seeded(seed * 7919 + l.id), e = new Engine(l, seeded(seed * 31 + l.id * 1009));
  let guard = 0;
  while (!e.won && e.movesLeft > 0 && guard++ < 200) {
    const all: any[] = []; let m = e.findMove(true);
    if (rng() > sharp) { for (let r = 0; r < e.rows; r++) for (let c = 0; c < e.cols; c++) all.push({ a: { r, c }, b: { r, c: c + 1 } }, { a: { r, c }, b: { r: r + 1, c } }); while (all.length) { const [x] = all.splice(Math.floor(rng() * all.length), 1); const before = e.movesLeft; e.swap(x.a, x.b); if (e.movesLeft < before) break; } continue; }
    if (!m) throw new Error(`dead board L${l.id} seed ${seed}`);
    if (!e.swap(m.a, m.b).length) throw new Error('bad move');
  }
  return e;
}
const N = Number(process.argv[2] ?? 300);
const pct = (l: typeof LEVELS[0], s: number) => { let w = 0, left = 0; for (let i = 0; i < N; i++) { const e = play(l, i, s); if (e.won) { w++; left += e.movesLeft; } } return `${String(Math.round(w / N * 100)).padStart(3)}% (left ${(left / Math.max(1, w)).toFixed(1)})`; };
for (const l of LEVELS.filter(l => !l.mini && (!process.argv[3] || l.id >= Number(process.argv[3])))) console.log(`L${String(l.id).padStart(2)} moves ${l.moves}${l.hard ? ' HARD' : '     '} casual ${pct(l, .5)}  sharp ${pct(l, 1)}`);
for (let d = 0; d < 9; d++) { const l = dailyLevel(d); console.log(`daily ${d} casual ${pct(l, .5)} sharp ${pct(l, 1)}`); }

for (let d = 0; d < 5; d++) { const l = harvestLevel([], d); console.log(`harvest ${d} casual ${pct(l, .5)} sharp ${pct(l, 1)}`); }
