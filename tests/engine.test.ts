import { describe, expect, it } from 'vitest';
import { Engine, seeded, type LevelDef, type Phase, type Pos, type Special } from '../src/match/engine';
import { MATCH as LEVELS, dailyLevel } from '../src/data/levels';

const blank = (map: string[], over: Partial<LevelDef> = {}): LevelDef => ({ id: 99, moves: 50, colors: 5, goals: [{ kind: 'color', color: 0, n: 9999 }], map, ...over });
/** Paint an exact board. Digits are colours. */
function paint(e: Engine, rows: string[]) { rows.forEach((row, r) => [...row].forEach((ch, c) => { const t = e.grid[r][c].tile; if (t && /\d/.test(ch)) { t.color = +ch; t.special = null; } })); }
function special(e: Engine, p: Pos, s: Special) { const t = e.grid[p.r][p.c].tile!; t.special = s; t.color = -1; }
const CHECK = ['01234012', '23401234', '40123401', '12340123', '34012340', '01234012', '23401234', '40123401'];
const six = Array(8).fill('........');
const clears = (p: Phase[]) => p.filter((x): x is Extract<Phase, { type: 'clear' }> => x.type === 'clear');
function invariant(e: Engine) {
  const ids = new Set<number>();
  e.each((cell, r, c) => {
    if (!cell.open) expect(cell.tile).toBeNull();
    else if (cell.blocker) expect(cell.tile).toBeNull();
    if (cell.tile) { expect(ids.has(cell.tile.id), `dup id at ${r},${c}`).toBe(false); ids.add(cell.tile.id); }
  });
}

describe('board setup', () => {
  it.each(LEVELS)('level $id deals playable, unmatched boards', l => {
    for (let s = 0; s < 40; s++) { const e = new Engine(l, seeded(s)); expect(e.findMove()).not.toBeNull(); invariant(e); e.each(c => { if (c.open && !c.blocker) expect(c.tile).not.toBeNull(); }); }
  });
  it('every map row has equal width and every goal is achievable', () => {
    for (const l of [...LEVELS, ...Array.from({ length: 60 }, (_, i) => dailyLevel(20000 + i))]) {
      expect(new Set(l.map.map(r => r.length)).size, `level ${l.id}`).toBe(1);
      for (const g of l.goals) { expect(g.n).toBeGreaterThan(0); if (g.kind === 'color') expect(g.color!).toBeLessThan(l.colors); }
    }
  });
});

describe('rules', () => {
  const make = (rows = CHECK) => { const e = new Engine(blank(six), seeded(5)); paint(e, rows); return e; };
  it('a useless swap bounces back and costs nothing', () => {
    const e = make(); const p = e.swap({ r: 0, c: 0 }, { r: 0, c: 1 });
    expect(p).toEqual([{ type: 'swap', a: { r: 0, c: 0 }, b: { r: 0, c: 1 }, ok: false }]); expect(e.movesLeft).toBe(50);
  });
  it('match shapes create the right power-up', () => {
    const run = (rows: string[], a: Pos, b: Pos) => { const e = make(); paint(e, rows); return clears(e.swap(a, b))[0]?.created.map(x => x.tile.special); };
    expect(run(['0010', '3303'], { r: 0, c: 2 }, { r: 1, c: 2 })).toEqual(['rocketV']);
    expect(run(['00100', '33033'], { r: 0, c: 2 }, { r: 1, c: 2 })).toEqual(['rainbow']);
    // 1 and 0 trade places along the top, completing a 2x2 square of 0s on the left.
    expect(run(['0102', '0033', '2211'], { r: 0, c: 1 }, { r: 0, c: 2 })).toEqual(['flyer']);
  });
  it('T and L shapes make a golden egg', () => {
    const e = make(); paint(e, ['00100', '22012', '33021', '11233'].map((x, i) => i === 0 ? '00122' : x));
    expect(clears(e.swap({ r: 0, c: 2 }, { r: 0, c: 3 }))[0]).toBeUndefined();
    const f = make(); paint(f, ['0010', '2202', '3303', '1140']); // column of 0s joins row of 0s when the 1 drops out
    f.grid[0][2].tile!.color = 1; f.grid[0][3].tile!.color = 0; f.grid[1][2].tile!.color = 0; f.grid[2][2].tile!.color = 0; f.grid[0][1].tile!.color = 0; f.grid[0][0].tile!.color = 0;
    const made = clears(f.swap({ r: 0, c: 2 }, { r: 0, c: 3 }))[0].created.map(x => x.tile.special);
    expect(made).toEqual(['bomb']);
  });
  it('rockets clear their whole line', () => {
    const e = make(); special(e, { r: 4, c: 4 }, 'rocketH'); const p = e.tap({ r: 4, c: 4 });
    expect(new Set(clears(p)[0].removed.filter(x => x.r === 4).map(x => x.c)).size).toBe(8); expect(e.movesLeft).toBe(49);
  });
  it('rainbow clears every tile of the swapped colour', () => {
    const e = make(); special(e, { r: 4, c: 4 }, 'rainbow'); const col = e.grid[4][5].tile!.color; let n = 0; e.each(c => { if (c.tile?.color === col) n++; });
    const c = clears(e.swap({ r: 4, c: 4 }, { r: 4, c: 5 }))[0]; expect(c.removed.filter(x => x.color === col).length).toBe(n);
  });
  it('every pair of power-ups resolves cleanly', () => {
    const all: Special[] = ['rocketH', 'rocketV', 'bomb', 'rainbow', 'flyer'];
    for (const a of all) for (const b of all) for (const [pa, pb] of [[{ r: 3, c: 3 }, { r: 3, c: 4 }], [{ r: 0, c: 0 }, { r: 1, c: 0 }], [{ r: 7, c: 7 }, { r: 7, c: 6 }]]) {
      const e = make(); special(e, pa, a); special(e, pb, b);
      const p = e.swap(pa, pb); expect(clears(p)[0].removed.length, `${a}+${b}`).toBeGreaterThan(1); invariant(e); e.each(c => expect(c.tile).not.toBeNull());
    }
  });
  it('iced tiles cannot be swapped, and matching one thaws it', () => {
    const e = new Engine(blank(['i...', '....', '....', '....']), seeded(1)); paint(e, ['0012', '1203', '2310', '3124']);
    expect(e.swap({ r: 0, c: 0 }, { r: 0, c: 1 })).toEqual([]);
    paint(e, ['0032', '1102', '2310', '3124']); e.grid[0][2].tile!.color = 3; e.grid[1][2].tile!.color = 0;
    const p = e.swap({ r: 0, c: 2 }, { r: 1, c: 2 }); expect(clears(p)[0].hits.some(h => h.kind === 'ice' && h.left === 0)).toBe(true);
  });
  it('a won or lost board reports itself', () => { const e = make(); e.movesLeft = 0; expect(e.lost).toBe(true); e.progress[0] = 99999; expect(e.won).toBe(true); expect(e.lost).toBe(false); });
});

describe('random play soak', () => {
  it('thousands of random actions never corrupt, stall or double-count', () => {
    for (const l of LEVELS) for (let s = 0; s < 25; s++) {
      const rng = seeded(s * 17 + l.id); const e = new Engine({ ...l, moves: 60 }, seeded(s + l.id * 50));
      for (let k = 0; k < 40 && e.movesLeft > 0 && !e.won; k++) {
        const view = new Map<number, string>(); e.each((c, r, cc) => { if (c.tile) view.set(c.tile.id, `${r},${cc}`); });
        const roll = rng(), p = { r: Math.floor(rng() * e.rows), c: Math.floor(rng() * e.cols) };
        const m = e.findMove(roll < .5)!; expect(m, `L${l.id} s${s} had no move`).not.toBeNull();
        const out = roll < .05 ? e.spatula(p) : roll < .08 ? e.ball(p) : e.swap(m.a, m.b);
        // Replay phases the way the view does and make sure we land on the engine's board.
        for (const ph of out) {
          if (ph.type === 'swap' && ph.ok) { const ia = [...view].find(x => x[1] === `${ph.a.r},${ph.a.c}`)![0], ib = [...view].find(x => x[1] === `${ph.b.r},${ph.b.c}`)![0]; view.set(ia, `${ph.b.r},${ph.b.c}`); view.set(ib, `${ph.a.r},${ph.a.c}`); }
          if (ph.type === 'clear') { ph.removed.forEach(x => expect(view.delete(x.id)).toBe(true)); ph.created.forEach(x => view.set(x.tile.id, `${x.r},${x.c}`)); }
          if (ph.type === 'fall') ph.moves.forEach(m => view.set(m.id, `${m.path.at(-1)!.r},${m.path.at(-1)!.c}`));
          if (ph.type === 'transform') ph.tiles.forEach(t => { const old = [...view].find(x => x[1] === `${t.r},${t.c}`); if (old) view.delete(old[0]); view.set(t.tile.id, `${t.r},${t.c}`); });
          if (ph.type === 'shuffle') ph.moves.forEach(m => view.set(m.id, `${m.r},${m.c}`));
        }
        const real = new Map<number, string>(); e.each((c, r, cc) => { if (c.tile) real.set(c.tile.id, `${r},${cc}`); });
        expect([...view].sort((a, b) => a[0] - b[0])).toEqual([...real].sort((a, b) => a[0] - b[0]));
        invariant(e);
      }
      if (e.won) { e.bonus(); invariant(e); }
    }
  }, 120000);
});
