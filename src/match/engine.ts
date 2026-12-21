// Pure match-3 rules. No rendering, no timers: every action resolves completely
// and returns a list of phases that the view plays back. This is why input can
// never get "stuck" - the board is always in a finished state.

export type Special = 'rocketH' | 'rocketV' | 'bomb' | 'rainbow' | 'flyer';
export interface Tile { id: number; color: number; special: Special | null; ice: number }
export type BlockerKind = 'crate' | 'cage';
export interface Blocker { kind: BlockerKind; hp: number }
export interface Cell { open: boolean; snow: number; blocker: Blocker | null; tile: Tile | null }
export interface Pos { r: number; c: number }

export type GoalKind = 'color' | 'snow' | 'crate' | 'chick';
export interface Goal { kind: GoalKind; color?: number; n: number }

export interface LevelDef {
  id: number; moves: number; colors: number; goals: Goal[];
  /** One string per row. '.' tile, ' ' hole, 's'/'S' snow x1/x2, 'c'/'C' crate 1/2 hp, 'k'/'K' caged chick 1/2 hp, 'i' iced tile, 'x' iced tile on snow */
  map: string[];
  hard?: boolean; intro?: string;
  /** Chapter 2 mixes in other kinds of puzzle. n = how many to serve/boop/find, time in seconds, set = which scene. */
  mini?: { kind: 'rush' | 'patrol' | 'spot'; n: number; time: number; set?: number; gift: Record<string, number> }; ch?: 2;
}

export interface Effect { type: 'rocketH' | 'rocketV' | 'bomb' | 'rainbow' | 'fly'; r: number; c: number; to?: Pos; targets?: Pos[]; radius?: number; delay: number }
export interface Removed { id: number; r: number; c: number; color: number; special: Special | null; delay: number; into?: Pos }
export interface Hit { r: number; c: number; kind: 'snow' | 'crate' | 'cage' | 'ice'; left: number; delay: number }
export type Phase =
  | { type: 'swap'; a: Pos; b: Pos; ok: boolean }
  | { type: 'clear'; removed: Removed[]; created: { r: number; c: number; tile: Tile }[]; hits: Hit[]; effects: Effect[]; combo: number }
  | { type: 'fall'; steps: number; moves: { id: number; path: { t: number; r: number; c: number }[]; tile: Tile; spawned: boolean }[] }
  | { type: 'transform'; tiles: { r: number; c: number; tile: Tile }[] }
  | { type: 'shuffle'; moves: { id: number; r: number; c: number }[]; tiles: { r: number; c: number; tile: Tile }[] };

export type Rng = () => number;
export function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const N4 = [[-1, 0], [1, 0], [0, -1], [0, 1]] as const;
interface Group { cells: Pos[]; color: number; make: Special | null; at: Pos }

export class Engine {
  readonly rows: number; readonly cols: number;
  grid: Cell[][]; movesLeft: number; score = 0;
  progress: number[];
  /** Tiles cleared of each color, for the pantry. */
  cleared: number[] = [];
  private nextId = 1;
  private rng: Rng;
  readonly level: LevelDef;

  constructor(level: LevelDef, rng: Rng = Math.random) {
    this.level = level; this.rng = rng; this.movesLeft = level.moves;
    this.rows = level.map.length; this.cols = Math.max(...level.map.map(r => r.length));
    this.progress = level.goals.map(() => 0);
    this.grid = level.map.map(row => Array.from({ length: this.cols }, (_, c): Cell => {
      const ch = row[c] ?? ' ';
      const cell: Cell = { open: ch !== ' ', snow: 0, blocker: null, tile: null };
      if (ch === 's' || ch === 'x') cell.snow = 1;
      if (ch === 'S') cell.snow = 2;
      if (ch === 'c' || ch === 'C') cell.blocker = { kind: 'crate', hp: ch === 'c' ? 1 : 2 };
      if (ch === 'k' || ch === 'K') cell.blocker = { kind: 'cage', hp: ch === 'k' ? 1 : 2 };
      return cell;
    }));
    this.deal();
  }

  // ---------- setup ----------
  private newTile(color: number, special: Special | null = null): Tile { return { id: this.nextId++, color: special ? -1 : color, special, ice: 0 }; }
  private randColor(): number { return Math.floor(this.rng() * this.level.colors); }
  private deal(): void {
    for (let attempt = 0; attempt < 200; attempt++) {
      this.each((cell, r, c) => {
        cell.tile = null;
        if (!cell.open || cell.blocker) return;
        let color = this.randColor();
        for (let k = 0; k < 12 && this.wouldMatch(r, c, color); k++) color = this.randColor();
        cell.tile = this.newTile(color);
        const ch = this.level.map[r][c];
        if (ch === 'i' || ch === 'x') cell.tile.ice = 1;
      });
      if (!this.findGroups().length && this.findMove()) return;
    }
  }
  private wouldMatch(r: number, c: number, color: number): boolean {
    const k = (rr: number, cc: number) => this.colorAt(rr, cc) === color;
    return (k(r, c - 1) && k(r, c - 2)) || (k(r - 1, c) && k(r - 2, c)) || (k(r - 1, c) && k(r, c - 1) && k(r - 1, c - 1));
  }

  // ---------- queries ----------
  each(fn: (cell: Cell, r: number, c: number) => void): void { for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) fn(this.grid[r][c], r, c); }
  at(r: number, c: number): Cell | null { return this.grid[r]?.[c] ?? null; }
  colorAt(r: number, c: number): number { const t = this.at(r, c)?.tile; return t && !t.special ? t.color : -1; }
  canMove(p: Pos): boolean { const cell = this.at(p.r, p.c); return !!cell?.open && !cell.blocker && !!cell.tile && cell.tile.ice === 0; }
  get won(): boolean { return this.level.goals.every((g, i) => this.progress[i] >= g.n); }
  get lost(): boolean { return !this.won && this.movesLeft <= 0; }
  goalLeft(i: number): number { return Math.max(0, this.level.goals[i].n - this.progress[i]); }

  private findGroups(prefer: Pos[] = []): Group[] {
    const runs: { cells: Pos[]; h: boolean }[] = [];
    const scan = (h: boolean) => {
      const A = h ? this.rows : this.cols, B = h ? this.cols : this.rows;
      for (let a = 0; a < A; a++) {
        let b = 0;
        while (b < B) {
          const col = h ? this.colorAt(a, b) : this.colorAt(b, a);
          let e = b + 1;
          while (e < B && col >= 0 && (h ? this.colorAt(a, e) : this.colorAt(e, a)) === col) e++;
          if (col >= 0 && e - b >= 3) runs.push({ h, cells: Array.from({ length: e - b }, (_, i) => h ? { r: a, c: b + i } : { r: b + i, c: a }) });
          b = e;
        }
      }
    };
    scan(true); scan(false);
    const squares: Pos[][] = [];
    for (let r = 0; r < this.rows - 1; r++) for (let c = 0; c < this.cols - 1; c++) {
      const k = this.colorAt(r, c);
      if (k >= 0 && this.colorAt(r + 1, c) === k && this.colorAt(r, c + 1) === k && this.colorAt(r + 1, c + 1) === k) squares.push([{ r, c }, { r, c: c + 1 }, { r: r + 1, c }, { r: r + 1, c: c + 1 }]);
    }
    const key = (p: Pos) => p.r * 100 + p.c;
    const sets: { keys: Map<number, Pos>; h: number; v: number; sq: boolean }[] = [];
    const add = (cells: Pos[], h: number, v: number, sq: boolean) => {
      const color = this.colorAt(cells[0].r, cells[0].c);
      const hit = sets.filter(s => cells.some(p => s.keys.has(key(p))) && this.colorAt([...s.keys.values()][0].r, [...s.keys.values()][0].c) === color);
      const m = { keys: new Map(cells.map(p => [key(p), p] as const)), h, v, sq };
      for (const s of hit) { s.keys.forEach((p, k) => m.keys.set(k, p)); m.h = Math.max(m.h, s.h); m.v = Math.max(m.v, s.v); m.sq ||= s.sq; sets.splice(sets.indexOf(s), 1); }
      sets.push(m);
    };
    runs.forEach(x => add(x.cells, x.h ? x.cells.length : 0, x.h ? 0 : x.cells.length, false));
    squares.forEach(s => add(s, 0, 0, true));
    return sets.map(s => {
      const cells = [...s.keys.values()];
      const make: Special | null = Math.max(s.h, s.v) >= 5 ? 'rainbow' : s.h >= 3 && s.v >= 3 ? 'bomb' : s.h >= 4 ? 'rocketV' : s.v >= 4 ? 'rocketH' : s.sq ? 'flyer' : null;
      const free = cells.filter(p => this.grid[p.r][p.c].tile!.ice === 0);
      const pool = free.length ? free : cells;
      const at = pool.find(p => prefer.some(q => q.r === p.r && q.c === p.c)) ?? pool[Math.floor(pool.length / 2)];
      return { cells, color: this.colorAt(cells[0].r, cells[0].c), make, at };
    });
  }

  private swapTiles(a: Pos, b: Pos): void { const A = this.grid[a.r][a.c], B = this.grid[b.r][b.c]; const t = A.tile; A.tile = B.tile; B.tile = t; }

  /** Best available move. Used for hints, dead-board detection and the tuning bot. */
  findMove(smart = false): { a: Pos; b: Pos } | null {
    let best: { a: Pos; b: Pos } | null = null, bestScore = -1;
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
      const a = { r, c }, b = { r: r + dr, c: c + dc };
      if (!this.canMove(a) || !this.canMove(b)) continue;
      const A = this.grid[r][c].tile!, B = this.grid[b.r][b.c].tile!;
      let s = -1;
      if (A.special && B.special) s = 60;
      else if (A.special || B.special) s = A.special === 'rainbow' || B.special === 'rainbow' ? 30 : 14;
      else if (A.color !== B.color) {
        this.swapTiles(a, b);
        const gs = this.findGroups();
        if (gs.length) { s = 0; for (const g of gs) s += this.groupValue(g); }
        this.swapTiles(a, b);
      }
      if (s >= 0 && !smart) return { a, b };
      if (s > bestScore) { bestScore = s; best = { a, b }; }
    }
    return best;
  }
  private groupValue(g: Group): number {
    let s = g.cells.length + (g.make === 'rainbow' ? 25 : g.make === 'bomb' ? 16 : g.make ? 10 : 0);
    this.level.goals.forEach((goal, i) => {
      if (!this.goalLeft(i)) return;
      if (goal.kind === 'color' && goal.color === g.color) s += g.cells.length * 1.5;
      if (goal.kind === 'snow') s += g.cells.filter(p => this.grid[p.r][p.c].snow > 0).length * 2.5;
      if (goal.kind === 'crate' || goal.kind === 'chick') {
        const want = goal.kind === 'crate' ? 'crate' : 'cage';
        for (const p of g.cells) for (const [dr, dc] of N4) { const bl = this.at(p.r + dr, p.c + dc)?.blocker; if (bl?.kind === want) s += 5; else if (bl) s += 1.5; }
      }
    });
    for (const p of g.cells) if (this.grid[p.r][p.c].tile!.ice) s += 2;
    return s;
  }

  // ---------- player actions ----------
  /** Swap two neighbours. Costs a move only if it does something. */
  swap(a: Pos, b: Pos, free = false): Phase[] {
    if (Math.abs(a.r - b.r) + Math.abs(a.c - b.c) !== 1 || !this.canMove(a) || !this.canMove(b)) return [];
    const A = this.grid[a.r][a.c].tile!, B = this.grid[b.r][b.c].tile!;
    this.swapTiles(a, b);
    const groups = this.findGroups([b, a]);
    const usesSpecial = !!(A.special || B.special);
    if (!groups.length && !usesSpecial) {
      if (free) { const out: Phase[] = [{ type: 'swap', a, b, ok: true }]; this.settle(out); return out; }
      this.swapTiles(a, b);
      return [{ type: 'swap', a, b, ok: false }];
    }
    if (!free) this.movesLeft--;
    const out: Phase[] = [{ type: 'swap', a, b, ok: true }];
    if (A.special && B.special) this.fireCombo(out, a, b, A, B);
    else if (usesSpecial) {
      const sp = A.special ? b : a;                       // where the special now sits
      const other = A.special ? B : A;
      this.clear(out, groups, [{ p: sp, color: other.color }], 1);
    } else this.clear(out, groups, [], 1);
    this.resolve(out);
    return out;
  }

  /** Tap a power-up to set it off where it stands. */
  tap(p: Pos): Phase[] {
    if (!this.canMove(p) || !this.grid[p.r][p.c].tile!.special) return [];
    this.movesLeft--;
    const out: Phase[] = [];
    this.clear(out, [], [{ p, color: this.commonColor() }], 1);
    this.resolve(out); return out;
  }

  /** Booster: whack one square. */
  spatula(p: Pos): Phase[] {
    const cell = this.at(p.r, p.c);
    if (!cell?.open || (!cell.blocker && !cell.tile)) return [];
    const out: Phase[] = []; this.clear(out, [], [], 1, [p]); this.resolve(out); return out;
  }
  /** Booster: fetch! clears a full row and column. */
  ball(p: Pos): Phase[] {
    if (!this.at(p.r, p.c)?.open) return [];
    const cells: Pos[] = [];
    for (let c = 0; c < this.cols; c++) cells.push({ r: p.r, c });
    for (let r = 0; r < this.rows; r++) if (r !== p.r) cells.push({ r, c: p.c });
    const out: Phase[] = [];
    this.clear(out, [], [], 1, cells, [{ type: 'rocketH', r: p.r, c: p.c, delay: 0 }, { type: 'rocketV', r: p.r, c: p.c, delay: 0 }]);
    this.resolve(out); return out;
  }

  /** Put free power-ups on the board (win-streak reward or +5 moves). */
  place(specials: Special[]): Phase | null {
    const spots: Pos[] = []; this.each((cell, r, c) => { if (cell.tile && !cell.tile.special && !cell.tile.ice) spots.push({ r, c }); });
    const tiles: { r: number; c: number; tile: Tile }[] = [];
    for (const s of specials) {
      if (!spots.length) break;
      const [p] = spots.splice(Math.floor(this.rng() * spots.length), 1);
      const tile = this.newTile(-1, s); this.grid[p.r][p.c].tile = tile; tiles.push({ ...p, tile: { ...tile } });
    }
    return tiles.length ? { type: 'transform', tiles } : null;
  }

  /** Victory lap: every leftover move becomes a power-up, then everything pops. */
  bonus(): Phase[] {
    const out: Phase[] = [];
    const n = Math.min(this.movesLeft, 14); this.movesLeft = 0;
    const p = this.place(Array.from({ length: n }, () => (['rocketH', 'rocketV', 'bomb'] as Special[])[Math.floor(this.rng() * 3)]));
    if (p) out.push(p);
    for (let guard = 0; guard < 12; guard++) {
      const s: { p: Pos; color: number }[] = [];
      this.each((cell, r, c) => { if (cell.tile?.special && !cell.tile.ice) s.push({ p: { r, c }, color: this.commonColor() }); });
      if (!s.length) break;
      this.clear(out, [], s, guard + 1); this.resolve(out, false);
    }
    return out;
  }

  // ---------- resolution ----------
  private commonColor(): number {
    const n = new Array(this.level.colors).fill(0); this.each(cell => { if (cell.tile && !cell.tile.special) n[cell.tile.color]++; });
    this.level.goals.forEach((g, i) => { if (g.kind === 'color' && this.goalLeft(i) && n[g.color!]) n[g.color!] += 5; });
    return n.indexOf(Math.max(...n));
  }
  private cellsOf(color: number): Pos[] { const o: Pos[] = []; this.each((_, r, c) => { if (this.colorAt(r, c) === color) o.push({ r, c }); }); return o; }

  private fireCombo(out: Phase[], a: Pos, b: Pos, A: Tile, B: Tile): void {
    const kinds = [A.special!, B.special!];
    const has = (s: Special) => kinds.includes(s);
    const rocket = kinds.filter(k => k === 'rocketH' || k === 'rocketV').length;
    this.grid[a.r][a.c].tile = null; this.grid[b.r][b.c].tile = null;
    const gone: Removed[] = [{ id: B.id, ...a, color: -1, special: B.special, delay: 0, into: b }, { id: A.id, ...b, color: -1, special: A.special, delay: 0 }];
    const cells: Pos[] = [a, b]; const fx: Effect[] = [];
    const row = (r: number) => { if (r < 0 || r >= this.rows) return; for (let c = 0; c < this.cols; c++) cells.push({ r, c }); fx.push({ type: 'rocketH', r, c: b.c, delay: 0 }); };
    const col = (c: number) => { if (c < 0 || c >= this.cols) return; for (let r = 0; r < this.rows; r++) cells.push({ r, c }); fx.push({ type: 'rocketV', r: b.r, c, delay: 0 }); };
    if (kinds[0] === 'rainbow' && kinds[1] === 'rainbow') {
      this.each((_, r, c) => cells.push({ r, c })); fx.push({ type: 'rainbow', ...b, targets: cells.slice(2), delay: 0 });
      this.clear(out, [], [], 2, cells, fx, gone);
    } else if (has('rainbow')) {
      const other = kinds.find(k => k !== 'rainbow')!;
      const targets = this.cellsOf(this.commonColor());
      const tiles = targets.filter(p => !this.grid[p.r][p.c].tile!.ice).map(p => {
        const s: Special = other === 'rocketH' || other === 'rocketV' ? (this.rng() < .5 ? 'rocketH' : 'rocketV') : other;
        const tile = this.newTile(-1, s); this.grid[p.r][p.c].tile = tile; return { ...p, tile: { ...tile } };
      });
      this.clear(out, [], [], 1, [a, b], [{ type: 'rainbow', ...b, targets, delay: 0 }], gone);
      out.push({ type: 'transform', tiles });
      this.clear(out, [], tiles.map(t => ({ p: { r: t.r, c: t.c }, color: 0 })), 2);
    } else if (rocket === 2) { row(b.r); col(b.c); this.clear(out, [], [], 2, cells, fx, gone); }
    else if (rocket === 1 && has('bomb')) { for (const d of [-1, 0, 1]) { row(b.r + d); col(b.c + d); } this.clear(out, [], [], 2, cells, fx, gone); }
    else if (has('bomb') && !has('flyer')) {
      for (let dr = -3; dr <= 3; dr++) for (let dc = -3; dc <= 3; dc++) if (Math.abs(dr) + Math.abs(dc) < 6) cells.push({ r: b.r + dr, c: b.c + dc });
      this.clear(out, [], [], 2, cells, [{ type: 'bomb', ...b, radius: 3, delay: 0 }], gone);
    } else { // flyer combos
      const carry = kinds.find(k => k !== 'flyer'); const used = new Set<number>();
      for (let i = 0; i < (carry ? 1 : 3); i++) {
        const to = this.flyTarget(used); if (!to) break;
        fx.push({ type: 'fly', ...b, to, delay: 0 });
        if (!carry) { cells.push(to); continue; }
        const D = 4; // blast happens on landing
        if (carry === 'bomb') { for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) cells.push({ r: to.r + dr, c: to.c + dc }); fx.push({ type: 'bomb', ...to, radius: 2, delay: D }); }
        else { for (let k = 0; k < Math.max(this.rows, this.cols); k++) cells.push(carry === 'rocketH' ? { r: to.r, c: k } : { r: k, c: to.c }); fx.push({ type: carry as 'rocketH', ...to, delay: D }); }
      }
      for (const [dr, dc] of N4) cells.push({ r: b.r + dr, c: b.c + dc });
      this.clear(out, [], [], 2, cells, fx, gone);
    }
  }

  private flyTarget(used: Set<number>): Pos | null {
    const pri: Pos[][] = [[], [], []];
    this.each((cell, r, c) => {
      if (!cell.open || used.has(r * 100 + c)) return;
      const need = this.level.goals.some((g, i) => this.goalLeft(i) > 0 && ((g.kind === 'snow' && cell.snow > 0) || (g.kind === 'crate' && cell.blocker?.kind === 'crate') || (g.kind === 'chick' && cell.blocker?.kind === 'cage')));
      const col = this.level.goals.some((g, i) => this.goalLeft(i) > 0 && g.kind === 'color' && this.colorAt(r, c) === g.color);
      if (need) pri[0].push({ r, c }); else if (cell.blocker || cell.tile?.ice || col) pri[1].push({ r, c }); else if (cell.tile && !cell.tile.special) pri[2].push({ r, c });
    });
    const pool = pri.find(x => x.length); if (!pool) return null;
    const p = pool[Math.floor(this.rng() * pool.length)]; used.add(p.r * 100 + p.c); return p;
  }

  private credit(kind: GoalKind, color?: number): void { this.level.goals.forEach((g, i) => { if (g.kind === kind && (kind !== 'color' || g.color === color)) this.progress[i]++; }); }

  /** The one place things get removed. Handles chain reactions, blockers, snow, ice and scoring. */
  private clear(out: Phase[], groups: Group[], fire: { p: Pos; color: number }[], combo: number, blast: Pos[] = [], effects: Effect[] = [], pre: Removed[] = []): void {
    const phase: Extract<Phase, { type: 'clear' }> = { type: 'clear', removed: [...pre], created: [], hits: [], effects: [...effects], combo };
    const K = (p: Pos) => p.r * 100 + p.c;
    const done = new Set<number>(), damaged = new Set<number>(), flew = new Set<number>();
    const queue: { p: Pos; color: number; delay: number }[] = [];
    const firing = new Set<number>();
    const enqueue = (p: Pos, color: number, delay: number) => { const t = this.at(p.r, p.c)?.tile; if (!t?.special || firing.has(t.id)) return; firing.add(t.id); queue.push({ p, color, delay }); };
    const hitBlocker = (p: Pos, delay: number) => {
      const cell = this.at(p.r, p.c); if (!cell?.blocker || damaged.has(K(p))) return;
      damaged.add(K(p)); const b = cell.blocker; b.hp--;
      phase.hits.push({ ...p, kind: b.kind, left: b.hp, delay });
      if (b.hp <= 0) { cell.blocker = null; this.credit(b.kind === 'crate' ? 'crate' : 'chick'); this.score += 50; }
    };
    const strike = (p: Pos, delay: number, byMatch: boolean, into?: Pos) => {
      const cell = this.at(p.r, p.c); if (!cell?.open || done.has(K(p))) return;
      if (cell.blocker) { hitBlocker(p, delay); return; }
      done.add(K(p));
      const t = cell.tile;
      if (t?.special && !firing.has(t.id)) { done.delete(K(p)); enqueue(p, this.commonColor(), delay); return; }
      if (t && t.ice > 0) { t.ice--; phase.hits.push({ ...p, kind: 'ice', left: t.ice, delay }); return; }
      if (t) {
        phase.removed.push({ id: t.id, ...p, color: t.color, special: t.special, delay, into }); this.cleared[t.color] = (this.cleared[t.color] ?? 0) + 1;
        if (!t.special) this.credit('color', t.color);
        cell.tile = null; this.score += 10 * combo;
      }
      if (cell.snow > 0) { cell.snow--; phase.hits.push({ ...p, kind: 'snow', left: cell.snow, delay }); if (!cell.snow) this.credit('snow'); this.score += 20; }
      if (byMatch) for (const [dr, dc] of N4) hitBlocker({ r: p.r + dr, c: p.c + dc }, delay);
    };
    for (const f of fire) enqueue(f.p, f.color, 0);
    for (const g of groups) {
      const into = g.make ? g.at : undefined;
      const usable = into && this.grid[into.r][into.c].tile!.ice === 0;
      for (const p of g.cells) strike(p, 0, true, usable ? into : undefined);
      if (g.make && usable && !this.grid[g.at.r][g.at.c].tile) {
        const tile = this.newTile(-1, g.make); firing.add(tile.id); // newborn power-ups survive this blast
        this.grid[g.at.r][g.at.c].tile = tile; done.add(K(g.at)); phase.created.push({ ...g.at, tile: { ...tile } });
      }
    }
    const impact = effects.find(e => e.delay > 0)?.delay ?? 0;
    for (const p of blast) { const c0 = effects[0]; strike(p, c0 ? impact + Math.max(Math.abs(p.r - (effects.at(-1)!.r)), Math.abs(p.c - (effects.at(-1)!.c))) * .5 : 0, false); }
    while (queue.length) {
      const { p, color, delay } = queue.shift()!;
      const cell = this.grid[p.r][p.c]; const t = cell.tile; if (!t?.special) continue;
      const kind = t.special; const hadIce = t.ice > 0; t.ice = 0;
      if (hadIce) phase.hits.push({ ...p, kind: 'ice', left: 0, delay });
      strike(p, delay, false);
      if (kind === 'rocketH') { phase.effects.push({ type: kind, ...p, delay }); for (let c = 0; c < this.cols; c++) strike({ r: p.r, c }, delay + Math.abs(c - p.c) * .5, false); }
      if (kind === 'rocketV') { phase.effects.push({ type: kind, ...p, delay }); for (let r = 0; r < this.rows; r++) strike({ r, c: p.c }, delay + Math.abs(r - p.r) * .5, false); }
      if (kind === 'bomb') { phase.effects.push({ type: 'bomb', ...p, radius: 2, delay }); for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) if (Math.abs(dr) + Math.abs(dc) < 4) strike({ r: p.r + dr, c: p.c + dc }, delay + .5, false); }
      if (kind === 'rainbow') { const targets = this.cellsOf(color >= 0 ? color : this.commonColor()); phase.effects.push({ type: 'rainbow', ...p, targets, delay }); targets.forEach((q, i) => strike(q, delay + 2 + i * .25, true)); }
      if (kind === 'flyer') {
        for (const [dr, dc] of N4) strike({ r: p.r + dr, c: p.c + dc }, delay, false);
        const to = this.flyTarget(flew);
        if (to) { phase.effects.push({ type: 'fly', ...p, to, delay }); done.delete(K(to)); strike(to, delay + 4, true); }
      }
    }
    out.push(phase);
  }

  private resolve(out: Phase[], settle = true): void {
    this.fall(out);
    for (let combo = 2; combo < 60; combo++) { const g = this.findGroups(); if (!g.length) break; this.clear(out, g, [], combo); this.fall(out); }
    if (settle) this.settle(out);
  }

  /** Never leave the player with a dead board. */
  private settle(out: Phase[]): void {
    if (this.won || this.movesLeft <= 0 || this.findMove()) return;
    const spots: Pos[] = []; this.each((cell, r, c) => { if (cell.tile && !cell.tile.special && !cell.tile.ice) spots.push({ r, c }); });
    const tiles = spots.map(p => this.grid[p.r][p.c].tile!);
    const ok = () => !this.findGroups().length && !!this.findMove();
    for (let k = 0; k < 300; k++) {
      if (k >= 150) tiles.forEach(t => { t.color = this.randColor(); });
      for (let i = tiles.length - 1; i > 0; i--) { const j = Math.floor(this.rng() * (i + 1)); [tiles[i], tiles[j]] = [tiles[j], tiles[i]]; }
      spots.forEach((p, i) => { this.grid[p.r][p.c].tile = tiles[i]; });
      if (ok()) break;
    }
    // Physically unmatchable layout (almost everything blocked): hand over a power-up instead.
    const gift = ok() ? null : this.place(['bomb']);
    out.push({ type: 'shuffle', moves: spots.map(p => ({ id: this.grid[p.r][p.c].tile!.id, ...p })), tiles: spots.map(p => ({ ...p, tile: { ...this.grid[p.r][p.c].tile! } })) });
    if (gift) out.push(gift);
  }

  private fall(out: Phase[]): void {
    const paths = new Map<number, { path: { t: number; r: number; c: number }[]; tile: Tile; spawned: boolean }>();
    const track = (t: Tile, step: number, from: Pos, to: Pos, spawned = false) => {
      let e = paths.get(t.id);
      if (!e) { e = { path: [{ t: step, ...from }], tile: { ...t }, spawned }; paths.set(t.id, e); }
      else if (e.path.at(-1)!.t < step) e.path.push({ t: step, ...from });
      e.path.push({ t: step + 1, ...to });
    };
    const top = Array.from({ length: this.cols }, (_, c) => { for (let r = 0; r < this.rows; r++) if (this.grid[r][c].open) return r; return -1; });
    const movable = (r: number, c: number) => { const x = this.at(r, c); return x?.open && !x.blocker && x.tile && !x.tile.ice ? x.tile : null; };
    /** Can anything ever arrive here from straight above? */
    const fed = (r: number, c: number): boolean => { for (let k = r - 1; k >= top[c]; k--) { const x = this.grid[k][c]; if (!x.open || x.blocker || x.tile?.ice) return false; if (x.tile) return true; } return true; };
    let step = 0;
    for (; step < 200; step++) {
      let moved = false; const fresh = new Set<number>();
      for (let r = this.rows - 1; r >= 0; r--) for (let c = 0; c < this.cols; c++) {
        const cell = this.grid[r][c];
        if (!cell.open || cell.blocker || cell.tile) continue;
        const up = r > 0 ? movable(r - 1, c) : null;
        if (up && !fresh.has(up.id)) { this.grid[r - 1][c].tile = null; cell.tile = up; fresh.add(up.id); track(up, step, { r: r - 1, c }, { r, c }); moved = true; continue; }
        if (r === top[c]) { const t = this.newTile(this.randColor()); cell.tile = t; fresh.add(t.id); track(t, step, { r: r - 1, c }, { r, c }, true); moved = true; continue; }
        if (!up && !fed(r, c)) for (const dc of (step + r) % 2 ? [1, -1] : [-1, 1]) {
          const d = movable(r - 1, c + dc); if (!d || fresh.has(d.id)) continue;
          const below = this.at(r, c + dc); // prefer letting straight falls finish first
          if (below?.open && !below.blocker && !below.tile) continue;
          this.grid[r - 1][c + dc].tile = null; cell.tile = d; fresh.add(d.id); track(d, step, { r: r - 1, c: c + dc }, { r, c }); moved = true; break;
        }
      }
      if (!moved) break;
    }
    if (paths.size) out.push({ type: 'fall', steps: step, moves: [...paths].map(([id, v]) => ({ id, ...v })) });
  }
}
