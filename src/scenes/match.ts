import Phaser from 'phaser';
import { Engine, type LevelDef, type Phase, type Pos, type Special, type Tile } from '../match/engine';
import { achieve, button, clearUi, el, goalImg, img, popup, rectOf, setHud, talk, toast, type Look } from '../ui/ui';
import { H, bubble, domToWorld, edgeTop, snowfall, tween, view, wait } from '../systems/view';
import { bump, flush, loseLife, once, save, today, type Booster } from '../systems/save';
import { canFill, delivery, focus, gather, plus, receive } from '../systems/cafe';
import { bagIcons, folk } from '../ui/cafe';
import { sfx } from '../systems/audio';
import { CHEERS, TIPS } from '../data/story';

const TINT = [0xfff6e0, 0xffd23f, 0xff5a4d, 0xff9838, 0xb05fa8, 0x6fb2ff], STEP = 52, BEAT = 55;
const TEX: Record<Special, string> = { rocketH: 'p_rocket', rocketV: 'p_rocket', bomb: 'p_bomb', rainbow: 'p_rainbow', flyer: 'p_flyer' };
const PRICE: Record<Booster, number> = { spatula: 60, mitt: 80, ball: 120 }, EXTRA = 90;
const ASK: Record<Booster, string> = { spatula: 'Tap any square to give it a whack', mitt: 'Swap any two neighbors without using a move', ball: 'Tap a square to clear its whole row and column' };
interface Piece { o: Phaser.GameObjects.Image; ice: Phaser.GameObjects.Image | null; r: number; c: number; size: number; special: Special | null }
type Act = { kind: 'swap'; a: Pos; b: Pos } | { kind: 'tap'; p: Pos };

export class Match extends Phaser.Scene {
  private e!: Engine; private level!: LevelDef; private daily = false; private harvest = false; private day = ''; private asking: { close: () => void } | null = null; private cell = 84; private pieces = new Map<number, Piece>();
  private blockers = new Map<number, Phaser.GameObjects.Image>(); private snows = new Map<number, Phaser.GameObjects.Image>();
  private playing = true; private over = false; private queued: Act | null = null; private sel: Pos | null = null; private ring!: Phaser.GameObjects.Image; private down: { p: Pos; x: number; y: number } | null = null;
  private tool: Booster | null = null; private idle = 0; private hintTweens: Phaser.Tweens.Tween[] = []; private ui: { moves?: HTMLElement; goals: HTMLElement[]; tools: Partial<Record<Booster, HTMLElement>>; banner?: HTMLElement } = { goals: [], tools: {} }; private shown: number[] = []; private modal = false; private back!: Phaser.GameObjects.Image;
  constructor() { super('Match'); }

  /** A side puzzle (daily or harvest) never touches the story: no star, no level, no streak lost. */
  private get aside(): boolean { return this.daily || this.harvest; }
  create(data: { level: LevelDef; daily: boolean; harvest?: boolean }): void {
    clearUi(); this.level = data.level; this.daily = data.daily; this.harvest = !!data.harvest; this.day = today(); this.asking = null; this.pieces.clear(); this.blockers.clear(); this.snows.clear(); this.playing = true; this.over = false; this.queued = null; this.sel = null; this.down = null; this.tool = null; this.idle = 0; this.hintTweens = []; this.modal = false;
    this.e = new Engine(this.level); this.shown = this.level.goals.map(g => g.n); this.textures_();
    this.back = this.add.image(0, 0, 'bg_barn').setDepth(-20); snowfall(this, -190, -200, 380, 330, 26, -10);
    this.hud(); this.board(); this.frame();
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.press(p)); this.input.on('pointermove', (p: Phaser.Input.Pointer) => this.move(p)); this.input.on('pointerup', () => this.release());
    const re = () => this.frame(), drop = () => { this.down = null; }; this.game.events.on('relayout', re); this.game.events.on('interrupted', drop); this.events.once('shutdown', () => { this.game.events.off('relayout', re); this.game.events.off('interrupted', drop); });
    (this as any).debugAct = (a: Act) => this.act(a);
    void this.intro();
  }
  /** Board sits at world origin; the camera adapts to any screen shape. */
  private frame(): void {
    const { W, safe, S } = view, rem = parseFloat(document.documentElement.style.fontSize) / (innerHeight / H), left = Math.max(safe.l, 16) + 12.4 * rem, right = Math.max(safe.r, 16) + 8.6 * rem, bot = Math.max(safe.b * .7, 12), top = edgeTop();
    const bw = this.e.cols * this.cell + 30, bh = this.e.rows * this.cell + 30, k = Math.min((W - left - right) / bw, (H - bot - top) / bh, 1.12), cam = this.cameras.main;
    cam.setZoom(S * k); cam.centerOn(-((left - right) / 2) / k, (bot - top) / 2 / k); const vw = W / k, vh = H / k; this.back.setPosition(cam.midPoint.x || -((left - right) / 2) / k, (bot - top) / 2 / k).setScale(Math.max(vw / this.back.width, vh / this.back.height) * 1.02);
  }
  private textures_(): void {
    const mk = (k: string, fn: (g: CanvasRenderingContext2D) => void) => { if (this.textures.exists(k)) return; const t = this.textures.createCanvas(k, 128, 128)!; fn(t.getContext()); t.refresh(); };
    const rr = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
    const snow = (deep: boolean) => (g: CanvasRenderingContext2D) => {
      rr(g, 3, 3, 122, 122, 26); g.fillStyle = deep ? '#7fb4dc' : '#5d93c4'; g.fill(); g.save(); g.clip(); g.fillStyle = deep ? '#ffffff' : '#9cc8e8'; g.beginPath(); g.moveTo(0, 0); g.lineTo(128, 0); g.lineTo(128, 96); g.bezierCurveTo(112, 118, 98, 92, 80, 102); g.bezierCurveTo(62, 116, 50, 92, 34, 104); g.bezierCurveTo(20, 114, 8, 96, 0, 104); g.fill();
      g.strokeStyle = deep ? '#b9d9ef' : '#e4f3fc'; g.lineWidth = 5; g.lineCap = 'round'; for (const [x, y, r] of deep ? [[26, 26, 10], [102, 30, 10], [100, 84, 8], [28, 80, 8]] : [[24, 24, 8], [104, 80, 8]]) for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; g.beginPath(); g.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); } g.restore(); };
    mk('c_a', g => { rr(g, 2, 2, 124, 124, 18); g.fillStyle = '#3d4f74'; g.fill(); }); mk('c_b', g => { rr(g, 2, 2, 124, 124, 18); g.fillStyle = '#35456a'; g.fill(); });
    mk('s_1', snow(false)); mk('s_2', snow(true));
    mk('c_ice', g => { rr(g, 5, 5, 118, 118, 26); const l = g.createLinearGradient(0, 0, 128, 128); l.addColorStop(0, 'rgba(214,242,255,.78)'); l.addColorStop(.5, 'rgba(140,205,245,.4)'); l.addColorStop(1, 'rgba(190,230,255,.72)'); g.fillStyle = l; g.fill(); g.lineWidth = 7; g.strokeStyle = 'rgba(240,252,255,.95)'; g.stroke(); g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,.9)'; g.beginPath(); g.moveTo(26, 52); g.lineTo(52, 26); g.moveTo(30, 74); g.lineTo(74, 30); g.moveTo(88, 108); g.lineTo(108, 88); g.stroke(); });
    mk('c_sel', g => { rr(g, 6, 6, 116, 116, 24); g.lineWidth = 9; g.strokeStyle = '#ffe27a'; g.stroke(); });
  }
  private X(c: number): number { return (c - (this.e.cols - 1) / 2) * this.cell; } private Y(r: number): number { return (r - (this.e.rows - 1) / 2) * this.cell; }
  private K(r: number, c: number): number { return r * 100 + c; }

  private board(): void {
    const g = this.add.graphics().setDepth(-5), s = this.cell, open = (r: number, c: number) => !!this.e.at(r, c)?.open;
    for (const [pad, col] of [[15, 0x5a3420], [11, 0xd29a5c], [5, 0x27364f]] as const) { g.fillStyle(col); this.e.each((cell, r, c) => { if (cell.open) g.fillRoundedRect(this.X(c) - s / 2 - pad, this.Y(r) - s / 2 - pad, s + pad * 2, s + pad * 2, 14 + pad * .6); });
      // square off the inside seams so the frame reads as one carved board
      this.e.each((cell, r, c) => { if (!cell.open) return; if (open(r, c + 1)) g.fillRect(this.X(c), this.Y(r) - s / 2 - (open(r - 1, c) === open(r - 1, c + 1) ? pad : 0), s, s + (open(r - 1, c) === open(r - 1, c + 1) ? pad : 0) + (open(r + 1, c) === open(r + 1, c + 1) ? pad : 0)); if (open(r + 1, c)) g.fillRect(this.X(c) - s / 2 - (open(r, c - 1) === open(r + 1, c - 1) ? pad : 0), this.Y(r), s + (open(r, c - 1) === open(r + 1, c - 1) ? pad : 0) + (open(r, c + 1) === open(r + 1, c + 1) ? pad : 0), s); }); }
    this.e.each((cell, r, c) => {
      if (!cell.open) return; this.add.image(this.X(c), this.Y(r), (r + c) % 2 ? 'c_a' : 'c_b').setDisplaySize(s, s).setDepth(-4);
      if (cell.snow) this.snows.set(this.K(r, c), this.add.image(this.X(c), this.Y(r), `s_${cell.snow}`).setDisplaySize(s, s).setDepth(-3));
      if (cell.blocker) { const b = this.add.image(this.X(c), this.Y(r), cell.blocker.kind === 'crate' ? 'b_crate' : 'b_cage').setDepth(6); b.setScale(s * .95 / Math.max(b.width, b.height)); this.blockers.set(this.K(r, c), b); if (cell.blocker.kind === 'crate' && cell.blocker.hp > 1) b.setTint(0xb9c4e8); }
      if (cell.tile) this.spawn(cell.tile, r, c);
    });
    this.ring = this.add.image(0, 0, 'c_sel').setDisplaySize(s * 1.04, s * 1.04).setDepth(30).setVisible(false);
  }
  private spawn(t: Tile, r: number, c: number): Piece {
    const o = this.add.image(this.X(c), this.Y(r), t.special ? TEX[t.special] : `t${t.color}`).setDepth(5), size = this.cell * (t.special ? .98 : .86) / Math.max(o.width, o.height); o.setScale(size);
    if (t.special === 'rocketH') o.setAngle(76); if (t.special === 'rocketV') o.setAngle(-14);
    const ice = t.ice ? this.add.image(o.x, o.y, 'c_ice').setDisplaySize(this.cell * .98, this.cell * .98).setDepth(7) : null;
    const p: Piece = { o, ice, r, c, size, special: t.special }; this.pieces.set(t.id, p); if (t.special) this.tweens.add({ targets: o, scale: size * 1.08, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.InOut' }); return p;
  }
  private kill(id: number): void { const p = this.pieces.get(id); if (!p) return; this.tweens.killTweensOf(p.o); p.o.destroy(); p.ice?.destroy(); this.pieces.delete(id); }
  private pieceAt(p: Pos): Piece | undefined { const t = this.e.at(p.r, p.c)?.tile; return t ? this.pieces.get(t.id) : undefined; }

  // ---------- panels ----------
  private hud(): void {
    this.ui = { goals: [], tools: {} }; const moves = el('div', 'moves', String(this.level.moves)); this.ui.moves = moves; moves.dataset.id = 'moves';
    const goals = this.level.goals.map((g, i) => { const n = el('span', '', String(g.n)), row = el('div', 'g', goalImg(g), n); row.dataset.goal = String(i); this.ui.goals.push(row); return row; });
    const tool = (k: Booster, name: string) => { const b = button('tool', () => this.pickTool(k), img(`i_${k}`), el('em')); b.setAttribute('aria-label', name); b.dataset.id = k; this.ui.tools[k] = b; return b; };
    const quit = button('btn plain', () => this.quit(), 'Leave'); quit.dataset.id = 'leave'; quit.style.cssText = 'font-size:1.15rem;min-height:2.7rem;padding:.3rem 1.2rem .2rem;margin-top:.8rem';
    setHud(el('div', 'panel goals', el('h3', '', 'Moves'), moves, el('hr'), ...goals, quit), el('div', 'panel tools', tool('spatula', 'Spatula'), tool('mitt', 'Oven mitt'), tool('ball', 'Tennis ball'))); this.drawTools();
  }
  private drawTools(): void { (Object.keys(this.ui.tools) as Booster[]).forEach(k => { const b = this.ui.tools[k]!; b.classList.toggle('on', this.tool === k); b.querySelector('em')!.textContent = save.boosters[k] ? String(save.boosters[k]) : '+'; }); this.ui.banner?.remove(); this.ui.banner = undefined; if (this.tool) { this.ui.banner = el('div', 'banner', ASK[this.tool]); document.querySelector('.hud')?.append(this.ui.banner); } }
  private drawMoves(): void { const m = this.ui.moves; if (m) { m.textContent = String(this.e.movesLeft); m.classList.toggle('low', this.e.movesLeft <= 5 && !this.over); } }
  private drawGoal(i: number): void { const row = this.ui.goals[i]; if (!row) return; const n = Math.max(0, this.shown[i]); row.querySelector('span')!.textContent = n ? String(n) : '✓'; row.classList.toggle('ok', !n); row.querySelector('img')!.classList.remove('bump'); void row.offsetWidth; row.querySelector('img')!.classList.add('bump'); }
  private pickTool(k: Booster): void {
    if (this.over || this.modal) return; this.clearHint(); this.select(null);
    if (this.tool === k) { this.tool = null; return this.drawTools(); }
    if (!save.boosters[k]) { this.modal = true; const shut = () => { this.modal = false; }; const p = this.asking = popup('All out!', { close: shut }, img(`i_${k}`, 'hero'), el('p', '', ASK[k] + '.'), button('btn gold', () => { if (save.coins < PRICE[k]) { toast('i_coin', 'Not enough coins', `You have ${save.coins}`); return; } save.coins -= PRICE[k]; save.boosters[k]++; flush(); sfx.coin(); p.close(); shut(); this.tool = k; this.drawTools(); }, 'Buy one', img('i_coin'), String(PRICE[k])), el('p', '', `You have ${save.coins} coins.`)); return; }
    this.tool = k; this.drawTools();
  }
  private quit(): void {
    if (this.over || this.modal) return; this.modal = true; const started = this.e.movesLeft < this.level.moves;
    const leave = () => { if (this.over) return; if (started) { loseLife(); if (!this.aside) save.streak = 0; flush(); } this.over = true; this.scene.start('Hub'); }; if (!started) return leave();
    const p = this.asking = popup('Leave this puzzle?', { close: () => { this.modal = false; } }, img('lana_3', 'hero'), el('p', '', save.streak && !this.aside ? "You'll lose a heart and your win streak." : "You'll lose a heart."), el('div', 'row', button('btn', () => { p.close(); this.modal = false; }, 'Keep playing'), button('btn red', () => { p.close(); leave(); }, 'Leave')));
  }

  // ---------- input ----------
  private cellAt(p: Phaser.Input.Pointer): Pos | null { const w = this.cameras.main.getWorldPoint(p.x, p.y), c = Math.round(w.x / this.cell + (this.e.cols - 1) / 2), r = Math.round(w.y / this.cell + (this.e.rows - 1) / 2); return this.e.at(r, c)?.open ? { r, c } : null; }
  private press(p: Phaser.Input.Pointer): void {
    if (this.over || this.modal) return; this.idle = 0; this.clearHint(); const at = this.cellAt(p); if (!at) { this.select(null); return; }
    if (this.tool === 'spatula' || this.tool === 'ball') { if (!this.playing) void this.useTool(this.tool, at); return; }
    this.down = { p: at, x: p.x, y: p.y };
    if (this.sel && Math.abs(this.sel.r - at.r) + Math.abs(this.sel.c - at.c) === 1) { const a = this.sel; this.select(null); this.down = null; this.act({ kind: 'swap', a, b: at }); }
  }
  private move(p: Phaser.Input.Pointer): void {
    if (!this.down || !p.isDown || this.over || this.modal) return; const dx = p.x - this.down.x, dy = p.y - this.down.y, lim = this.cell * this.cameras.main.zoom * .36; if (Math.max(Math.abs(dx), Math.abs(dy)) < lim) return;
    const a = this.down.p, b = Math.abs(dx) > Math.abs(dy) ? { r: a.r, c: a.c + Math.sign(dx) } : { r: a.r + Math.sign(dy), c: a.c }; this.down = null; this.select(null); if (this.e.at(b.r, b.c)?.open) this.act({ kind: 'swap', a, b });
  }
  private release(): void {
    if (!this.down) return; const at = this.down.p; this.down = null; if (this.over || this.modal) return;
    if (this.sel && this.sel.r === at.r && this.sel.c === at.c) return this.select(null);
    if (!this.playing && !this.tool && this.e.grid[at.r][at.c].tile?.special) return this.act({ kind: 'tap', p: at });
    if (this.playing && !this.tool) { this.queued = { kind: 'tap', p: at }; return; }
    if (this.e.canMove(at)) { sfx.tap(); this.select(at); } else { const b = this.blockers.get(this.K(at.r, at.c)) ?? this.pieceAt(at)?.ice; if (b) this.tweens.add({ targets: b, angle: { from: -5, to: 5 }, duration: 60, yoyo: true, repeat: 2, onComplete: () => b.setAngle(0) }); sfx.nope(); }
  }
  private select(p: Pos | null): void { this.sel = p; this.ring.setVisible(!!p); if (p) this.ring.setPosition(this.X(p.c), this.Y(p.r)); }
  /** A move made while pieces are still falling is remembered and played next. */
  private act(a: Act): void { if (this.over || this.modal) return; if (this.playing) { this.queued = a; return; } void this.run(a); }
  private async run(a: Act): Promise<void> {
    const free = this.tool === 'mitt' && a.kind === 'swap';
    if (a.kind === 'swap' && (!this.e.canMove(a.a) || !this.e.canMove(a.b))) { sfx.nope(); return; }
    const out = a.kind === 'swap' ? this.e.swap(a.a, a.b, free) : this.e.tap(a.p); if (!out.length) { if (a.kind === 'tap' && this.e.canMove(a.p)) this.select(a.p); return; }
    if (free) { save.boosters.mitt--; this.tool = null; flush(); this.drawTools(); } await this.resolve(out);
  }
  private async useTool(k: 'spatula' | 'ball', at: Pos): Promise<void> {
    const out = k === 'spatula' ? this.e.spatula(at) : this.e.ball(at); if (!out.length) return; this.playing = true; save.boosters[k]--; this.tool = null; flush(); this.drawTools();
    const x = this.X(at.c), y = this.Y(at.r), o = this.add.image(x + (k === 'spatula' ? 70 : -this.cell * 5), y - (k === 'spatula' ? 60 : 160), `i_${k}`).setDepth(60).setScale(.65);
    if (k === 'spatula') { o.setOrigin(.25, .85); await tween(this, { targets: o, angle: 25, duration: 160 }); await tween(this, { targets: o, angle: -70, x: x + 20, y: y + 20, duration: 110, ease: 'Quad.In' }); sfx.crack(); } else { bubble(this, x, y - 70, '*woof!* (BALL!)', 900); sfx.woof(); await tween(this, { targets: o, x, y, angle: 720, duration: 420, ease: 'Quad.In' }); } o.destroy(); await this.resolve(out);
  }

  // ---------- playback ----------
  private async resolve(out: Phase[]): Promise<void> {
    this.playing = true; this.clearHint(); this.select(null); this.drawMoves(); let best = 0;
    for (const ph of out) { if (ph.type === 'clear') best = Math.max(best, ph.combo); await this.show(ph); }
    if (best >= 3) this.cheer(best); this.shown = this.level.goals.map((_, i) => this.e.goalLeft(i)); this.shown.forEach((_, i) => { const t = this.ui.goals[i]?.querySelector('span'); if (t && t.textContent !== (this.shown[i] ? String(this.shown[i]) : '✓')) this.drawGoal(i); });
    this.idle = 0; if (this.e.won || this.e.lost) { this.asking?.close(); this.asking = null; this.modal = false; } // a question left open must not outlive the puzzle
    if (this.e.won) return void this.win(); if (this.e.lost) return void this.outOfMoves();
    this.playing = false; const q = this.queued; this.queued = null; if (q && (q.kind === 'swap' || this.e.grid[q.p.r]?.[q.p.c]?.tile?.special)) this.act(q);
  }
  private cheer(n: number): void { const t = this.add.text(0, -20, CHEERS[Math.min(n - 3, CHEERS.length - 1)], { fontFamily: 'Grandstander Variable', fontStyle: '900', fontSize: '66px', color: '#ffd84d', stroke: '#8a2125', strokeThickness: 14, resolution: view.S }).setOrigin(.5).setDepth(200).setScale(0).setAngle(-5); this.tweens.add({ targets: t, scale: 1, duration: 260, ease: 'Back.Out' }); this.tweens.add({ targets: t, y: -110, alpha: 0, delay: 750, duration: 350, onComplete: () => t.destroy() }); }
  private async show(ph: Phase): Promise<void> {
    if (ph.type === 'swap') {
      const find = (p: Pos) => [...this.pieces.values()].find(x => x.r === p.r && x.c === p.c), A = find(ph.a), B = find(ph.b); if (!A || !B) return; sfx.swap(); A.o.setDepth(8);
      const go = (p: Piece, q: Pos) => tween(this, { targets: p.o, x: this.X(q.c), y: this.Y(q.r), duration: 130, ease: 'Sine.InOut' }); await Promise.all([go(A, ph.b), go(B, ph.a)]);
      if (ph.ok) { A.r = ph.b.r; A.c = ph.b.c; B.r = ph.a.r; B.c = ph.a.c; } else { sfx.nope(); await Promise.all([go(A, ph.a), go(B, ph.b)]); } A.o.setDepth(5);
    } else if (ph.type === 'clear') await this.showClear(ph);
    else if (ph.type === 'fall') await this.showFall(ph);
    else if (ph.type === 'transform') { for (const t of ph.tiles) { const old = [...this.pieces].find(([, p]) => p.r === t.r && p.c === t.c); if (old) this.kill(old[0]); const p = this.spawn(t.tile, t.r, t.c); this.burst(p.o.x, p.o.y, 0xffe27a, 5); } sfx.make(); await wait(this, 330); }
    else { const m = bubble(this, 0, -60, "*bawk!* No moves left? Let's shuffle!", 1100, 32); m.setDepth(300); sfx.bawk(); await wait(this, 350); await Promise.all(ph.moves.map(v => { const p = this.pieces.get(v.id)!; p.r = v.r; p.c = v.c; return tween(this, { targets: p.o, x: this.X(v.c), y: this.Y(v.r), duration: 480, ease: 'Cubic.InOut' }); })); for (const t of ph.tiles) { const p = this.pieces.get(t.tile.id); if (p && !t.tile.special) p.o.setTexture(`t${t.tile.color}`); } }
  }
  private async showClear(ph: Extract<Phase, { type: 'clear' }>): Promise<void> {
    let end = 0; const at = (d: number, fn: () => void) => { const ms = d * BEAT; end = Math.max(end, ms); if (ms < 1) fn(); else this.time.delayedCall(ms, fn); };
    for (const f of ph.effects) at(f.delay, () => {
      const x = this.X(f.c), y = this.Y(f.r);
      if (f.type === 'rocketH' || f.type === 'rocketV') { sfx.rocket(); const h = f.type === 'rocketH'; for (const d of [-1, 1]) { const s = this.add.image(x, y, 'fx_streak').setDepth(40).setAngle(h ? (d > 0 ? 0 : 180) : d * 90).setOrigin(.8, .5); this.tweens.add({ targets: s, ...(h ? { x: x + d * 900 } : { y: y + d * 900 }), duration: 430, ease: 'Quad.In', onComplete: () => s.destroy() }); } }
      if (f.type === 'bomb') { sfx.boom(); const r = this.add.image(x, y, 'fx_ring').setDepth(40).setScale(.1); this.tweens.add({ targets: r, scale: (f.radius! * 2 + 1) * this.cell / 250, alpha: 0, duration: 380, ease: 'Cubic.Out', onComplete: () => r.destroy() }); const g = this.add.image(x, y, 'fx_glow').setTint(0xffc24d).setDepth(39).setScale(.4); this.tweens.add({ targets: g, scale: f.radius! * 1.1, alpha: 0, duration: 330, onComplete: () => g.destroy() }); this.burst(x, y, 0xffc24d, 16); this.cameras.main.shake(170, .0045 * f.radius! / 2); }
      if (f.type === 'rainbow') { sfx.rainbow(); const cols = [0xff6b5e, 0xffb13d, 0xffe95c, 0x6fd08c, 0x6fb2ff, 0xc78bea]; (f.targets ?? []).forEach((t, i) => { const s = this.add.image(x, y, 'fx_dot').setTint(cols[i % 6]).setScale(.6).setDepth(45); this.tweens.add({ targets: s, x: this.X(t.c), y: this.Y(t.r), delay: i * 8, duration: 190, onComplete: () => { this.tweens.add({ targets: s, scale: 1.3, alpha: 0, duration: 220, onComplete: () => s.destroy() }); } }); }); }
      if (f.type === 'fly' && f.to) { sfx.fly(); const b = this.add.image(x, y, 'p_flyer').setDepth(60), s0 = this.cell / b.width; b.setScale(s0).setFlipX(f.to.c > f.c); const tx = this.X(f.to.c), ty = this.Y(f.to.r), o = { t: 0 }; this.tweens.add({ targets: o, t: 1, duration: 4 * BEAT + 40, ease: 'Sine.In', onUpdate: () => { const k = o.t; b.setPosition(x + (tx - x) * k, y + (ty - y) * k - Math.sin(k * Math.PI) * 110).setAngle(Math.sin(k * 14) * 12).setScale(s0 * (1 + Math.sin(k * Math.PI) * .5)); }, onComplete: () => { this.burst(tx, ty, 0xffe27a, 8); b.destroy(); } }); end = Math.max(end, (f.delay + 4) * BEAT + 60); }
    });
    if (ph.removed.length && !ph.effects.length) sfx.match(ph.combo); if (ph.created.length) sfx.make();
    for (const v of ph.removed) {
      const p = this.pieces.get(v.id); if (!p) continue; this.pieces.delete(v.id); p.ice?.destroy();
      at(v.delay, () => {
        this.tweens.killTweensOf(p.o); const gi = this.level.goals.findIndex(g => g.kind === 'color' && g.color === v.color);
        if (v.into) this.tweens.add({ targets: p.o, x: this.X(v.into.c), y: this.Y(v.into.r), scale: p.size * .5, duration: 150, ease: 'Quad.In', onComplete: () => p.o.destroy() });
        else { this.tweens.add({ targets: p.o, scale: p.size * 1.22, duration: 70, onComplete: () => this.tweens.add({ targets: p.o, scale: 0, duration: 110, onComplete: () => p.o.destroy() }) }); this.burst(p.o.x, p.o.y, TINT[v.color] ?? 0xffe27a, 5); }
        if (gi >= 0 && this.shown[gi] > 0) { this.shown[gi]--; this.flyGoal(gi, p.o.x, p.o.y, `t${v.color}`); }
      });
    }
    for (const h of ph.hits) at(h.delay, () => {
      const k = this.K(h.r, h.c), x = this.X(h.c), y = this.Y(h.r), goal = (kind: string, tex: string) => { const i = this.level.goals.findIndex(g => g.kind === kind); if (i >= 0 && this.shown[i] > 0) { this.shown[i]--; this.flyGoal(i, x, y, tex); } };
      if (h.kind === 'snow') { sfx.snow(); this.burst(x, y, 0xffffff, 8); const s = this.snows.get(k); if (h.left) s?.setTexture('s_1'); else { s?.destroy(); this.snows.delete(k); goal('snow', 's_1'); } }
      else if (h.kind === 'ice') { sfx.ice(); this.burst(x, y, 0xc4ebff, 9); const p = [...this.pieces.values()].find(q => q.r === h.r && q.c === h.c); if (p?.ice && !h.left) { p.ice.destroy(); p.ice = null; } }
      else { sfx.crack(); this.burst(x, y, 0xc98d4f, 9); const b = this.blockers.get(k); if (!b) return; if (h.left) { b.clearTint(); this.tweens.add({ targets: b, angle: { from: -8, to: 8 }, duration: 55, yoyo: true, repeat: 2, onComplete: () => b.setAngle(0) }); } else { b.destroy(); this.blockers.delete(k); if (h.kind === 'cage') { sfx.peep(); bubble(this, x, y - 34, '*peep!*', 600, 22); goal('chick', 'hen2'); } else goal('crate', 'b_crate'); } }
    });
    if (ph.created.length) { await wait(this, 140); for (const n of ph.created) { const p = this.spawn(n.tile, n.r, n.c); this.tweens.killTweensOf(p.o); p.o.setScale(0); this.tweens.add({ targets: p.o, scale: p.size, duration: 240, ease: 'Back.Out', onComplete: () => { if (p.o.active) this.tweens.add({ targets: p.o, scale: p.size * 1.08, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.InOut' }); } }); this.burst(p.o.x, p.o.y, 0xffe27a, 9); if (n.tile.special === 'rainbow') achieve('rainbow'); } }
    await wait(this, end + (ph.removed.length || ph.hits.length ? 170 : 20));
  }
  private flyGoal(i: number, x: number, y: number, tex: string): void {
    const row = this.ui.goals[i]?.querySelector('img'); if (!row) return; const to = domToWorld(this, row), o = this.add.image(x, y, tex).setDepth(120); o.setScale(this.cell * .75 / Math.max(o.width, o.height)); const s = o.scale, k = { t: 0 }, side = (Math.random() - .5) * 160;
    this.tweens.add({ targets: k, t: 1, duration: 520, delay: Math.random() * 90, ease: 'Cubic.In', onUpdate: () => { o.setPosition(x + (to.x - x) * k.t, y + (to.y - y) * k.t + Math.sin(k.t * Math.PI) * side).setScale(s * (1 - k.t * .45)); }, onComplete: () => { o.destroy(); this.drawGoal(i); } });
  }
  private async showFall(ph: Extract<Phase, { type: 'fall' }>): Promise<void> {
    const list = ph.moves.map(m => { const p = this.pieces.get(m.id) ?? this.spawn(m.tile, m.path[0].r, m.path[0].c), end = m.path.at(-1)!; p.r = end.r; p.c = end.c; if (m.spawned) { p.o.setPosition(this.X(m.path[0].c), this.Y(m.path[0].r)).setAlpha(0); } return { p, path: m.path, spawned: m.spawned, i: 0, done: false }; });
    const clock = { t: 0 }, total = ph.steps; const place = () => { for (const m of list) { if (m.done) continue; while (m.i < m.path.length - 1 && m.path[m.i + 1].t <= clock.t) m.i++; const a = m.path[m.i], b = m.path[m.i + 1]; if (m.spawned && clock.t > m.path[0].t) m.p.o.setAlpha(Math.min(1, (clock.t - m.path[0].t) * 1.6)); if (!b) { m.done = true; m.p.o.setPosition(this.X(a.c), this.Y(a.r)).setAlpha(1); this.tweens.add({ targets: m.p.o, scaleX: m.p.size * 1.1, scaleY: m.p.size * .88, duration: 60, yoyo: true, ease: 'Sine.Out', onComplete: () => { if (m.p.o.active && !m.p.special) m.p.o.setScale(m.p.size); } }); continue; } const k = Phaser.Math.Clamp((clock.t - a.t) / (b.t - a.t), 0, 1); m.p.o.setPosition(this.X(a.c + (b.c - a.c) * k), this.Y(a.r + (b.r - a.r) * k)); } };
    await tween(this, { targets: clock, t: total, duration: 70 + total * STEP, ease: 'Sine.In', onUpdate: place }); clock.t = total; place(); await wait(this, 70);
  }
  private burst(x: number, y: number, tint: number, n: number): void { const e = this.add.particles(x, y, 'fx_dot', { lifespan: { min: 260, max: 480 }, speed: { min: 60, max: 230 }, gravityY: 420, scale: { start: .3, end: 0 }, emitting: false, tint }).setDepth(20); e.explode(n); this.time.delayedCall(520, () => e.destroy()); }

  // ---------- hints ----------
  private clearHint(): void { if (!this.hintTweens.length) return; this.hintTweens.forEach(t => t.remove()); this.hintTweens = []; this.pieces.forEach(p => { p.o.setPosition(this.X(p.c), this.Y(p.r)); }); }
  private hint(): void { const m = this.e.findMove(save.level < 3 && !this.daily); if (!m) return; const A = this.pieceAt(m.a), B = this.pieceAt(m.b), dx = (m.b.c - m.a.c) * 11, dy = (m.b.r - m.a.r) * 11; if (A) this.hintTweens.push(this.tweens.add({ targets: A.o, x: A.o.x + dx, y: A.o.y + dy, duration: 300, yoyo: true, repeat: -1, ease: 'Sine.InOut' })); if (B) this.hintTweens.push(this.tweens.add({ targets: B.o, x: B.o.x - dx, y: B.o.y - dy, duration: 300, yoyo: true, repeat: -1, ease: 'Sine.InOut' })); }
  update(_: number, dt: number): void { if (this.playing || this.over || this.modal || this.tool || this.sel || this.down) { this.idle = 0; return; } this.idle += dt; if (this.idle > (save.level === 1 && !this.daily ? 1200 : 6000) && !this.hintTweens.length) this.hint(); }

  // ---------- beginning and end ----------
  private async intro(): Promise<void> {
    const tip = this.level.intro; if (tip && once(`tip_${tip}`)) { this.modal = true; await wait(this, 300); await talk(TIPS[tip], this.about(tip)); if (tip === 'match4') await talk([['ryan', 'ryan_0', "Oh, and if you get stuck, grab something from the right side. You've got a spatula, an oven mitt and Ace's tennis ball. Don't tell Ace."]], rectOf('.panel.tools')); this.modal = false; }
    const n = this.aside ? 0 : Math.min(3, save.streak); if (n) { const p = this.e.place((['rocketV', 'bomb', 'rainbow'] as Special[]).slice(0, n)); if (p) await this.show(p); } this.playing = false; const q = this.queued; this.queued = null; if (q) this.act(q);
  }
  /** What each how-to is talking about: the list on the left, or the things on the board. */
  private about(tip: string): Look {
    if (tip === 'match3') return rectOf('.panel.goals');
    return () => { const c = this.cameras.main, at: [number, number][] = []; this.e.each((cell, r, k) => { if (tip === 'crate' ? cell.blocker?.kind === 'crate' : tip === 'chick' ? cell.blocker?.kind === 'cage' : tip === 'snow' ? cell.snow : tip === 'ice' ? cell.tile?.ice : false) at.push([r, k]); }); if (!at.length) return null;
      c.preRender(); const z = c.zoom / view.dpr, h = this.cell / 2, x = at.map(q => this.X(q[1])), y = at.map(q => this.Y(q[0])); return { left: (Math.min(...x) - h - c.worldView.x) * z, right: (Math.max(...x) + h - c.worldView.x) * z, top: (Math.min(...y) - h - c.worldView.y) * z, bottom: (Math.max(...y) + h - c.worldView.y) * z }; };
  }
  private async win(): Promise<void> {
    this.over = true; this.playing = true; const spare = this.e.movesLeft, coins = this.daily ? 60 : this.harvest ? 10 + spare : 20 + spare * 3 + (this.level.hard ? 30 : 0);
    // Bank the reward before any animation: closing the app now must not lose it.
    const order = save.tasks.cafe !== undefined ? focus() : undefined, brought = save.tasks.cafe !== undefined ? delivery(order, this.harvest) : {}, got = save.tasks.cafe !== undefined ? plus(gather(this.e.cleared), brought) : {}; receive(got); const full = !!order && canFill(order);
    save.coins += coins; if (this.daily) save.puzzleDay = this.day; else if (!this.harvest) { save.stars++; save.level++; save.streak++; } flush(); bump('wins');
    this.ui.moves?.classList.remove('low'); sfx.win(); const b = bubble(this, 0, 10, spare ? 'You did it! BAWK BAWK!' : 'You did it!', 1000, 44); b.setDepth(300); await wait(this, 900);
    for (const ph of this.e.bonus()) { this.drawMoves(); await this.show(ph); } await wait(this, 250);
    achieve('first'); if (this.level.hard) achieve('hard'); if (save.streak >= 3) achieve('streak'); sfx.giggle();
    const p = popup(this.daily ? 'You cracked it!' : this.harvest ? 'What a harvest!' : this.level.hard ? 'You beat a hard one!' : `Level ${this.level.id} done!`, { noClose: true }, img(['lana_2', 'vanessa_4', 'ryan_4', 'ace_3'][this.level.id % 4], 'hero'), el('div', 'row', this.aside ? null : el('div', 'goal', img('i_star'), '+1'), el('div', 'goal', img('i_coin'), `+${coins}`), ...bagIcons(got)), order && full ? el('p', '', `That's everything for ${folk(order).name}!`) : !this.aside && save.streak < 4 ? el('p', '', save.streak > 1 ? `That's ${save.streak} in a row! ${save.streak < 3 ? 'Keep going for more free power-ups.' : 'You get all three power-ups next time!'}` : 'Win the next one too and you get a free power-up.') : null, el('div', 'row', (() => { const x = button(`btn ${full ? '' : 'gold'}`, () => { p.close(); this.scene.start('Hub', { won: this.aside ? 0 : 1 }); }, 'Back to the farm'); x.dataset.id = 'home'; return x; })(), full ? (() => { const x = button('btn gold', () => { p.close(); this.scene.start('Hub', { won: this.aside ? 0 : 1, open: 'cafe' }); }, 'Serve it now'); x.dataset.id = 'servenow'; return x; })() : null));
  }
  private async outOfMoves(): Promise<void> {
    this.playing = true; this.modal = true; this.queued = null; await wait(this, 250); sfx.lose(); const left = this.level.goals.map((g, i) => [g, this.e.goalLeft(i)] as const).filter(x => x[1] > 0);
    const p = popup('So close!', { noClose: true }, el('p', '', "You're out of moves, and you still need:"), el('div', 'row', ...left.map(([g, n]) => el('div', 'goal', goalImg(g), String(n)))), el('p', '', `You have ${save.coins} coins.`), el('div', 'row',
      (() => { const x = button('btn gold', () => { if (save.coins < EXTRA) { toast('i_coin', 'Not enough coins', 'Win puzzles or sell some eggs'); return; } save.coins -= EXTRA; flush(); sfx.star(); p.close(); this.e.movesLeft += 5; this.drawMoves(); void (async () => { const f = this.e.place(['rocketH']); if (f) await this.show(f); this.modal = false; this.playing = false; })(); }, '5 more moves', img('i_coin'), String(EXTRA)); x.dataset.id = 'more'; return x; })(),
      (() => { const x = button('btn plain', () => { p.close(); this.failed(); }, 'Give up'); x.dataset.id = 'give'; return x; })()));
  }
  private failed(): void {
    this.over = true; loseLife(); if (!this.aside) save.streak = 0; flush();
    const p = popup('Aw, cluck!', { noClose: true }, img('piper_0', 'hero'), el('p', '', save.lives ? `Piper thinks this is hilarious. Go show her who runs this farm! You have ${save.lives} ${save.lives > 1 ? 'hearts' : 'heart'} left.` : "You're out of hearts, but a new one grows back every 20 minutes."), el('div', 'row', save.lives ? (() => { const x = button('btn gold', () => { p.close(); this.scene.restart({ level: this.level, daily: this.daily, harvest: this.harvest }); }, 'Try again'); x.dataset.id = 'retry'; return x; })() : null, button('btn', () => { p.close(); this.scene.start('Hub'); }, 'Farm')));
  }
}
