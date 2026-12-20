import { Engine, seeded } from '../src/match/engine';
import { LEVELS } from '../src/data/levels';
// For each level: how many moves does a casual / sharp player need? Prints move limits for target win rates.
const N = 300;
for (const l of LEVELS) {
  const need = (sharp: number) => Array.from({ length: N }, (_, s) => {
    const rng = seeded(s * 7919 + l.id), e = new Engine({ ...l, moves: 80 }, seeded(s * 31 + l.id * 1009));
    while (!e.won && e.movesLeft > 0) {
      const m = e.findMove(true)!;
      if (rng() <= sharp) e.swap(m.a, m.b);
      else { const before = e.movesLeft; for (let k = 0; k < 400 && e.movesLeft === before; k++) { const r = Math.floor(rng() * e.rows), c = Math.floor(rng() * e.cols); e.swap({ r, c }, rng() < .5 ? { r, c: c + 1 } : { r: r + 1, c }); } }
    }
    return 80 - e.movesLeft;
  }).sort((a, b) => a - b);
  const a = need(.5), b = need(1), q = (x: number[], p: number) => x[Math.min(N - 1, Math.floor(N * p))];
  console.log(`L${l.id}${l.hard ? 'H' : ''} now ${l.moves} | casual 40/55/70/85/95%: ${[.4, .55, .7, .85, .95].map(p => q(a, p)).join(' ')} | sharp same: ${[.4, .55, .7, .85, .95].map(p => q(b, p)).join(' ')}`);
}
