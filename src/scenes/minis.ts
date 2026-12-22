// Chapter 2's other kinds of puzzle: Kitchen Rush, Piper Patrol and Spot the Difference.
// Each one is timed, wins a star and ingredients like a match-3 level, and costs a heart if time runs out.
import Phaser from 'phaser';
import { achieve, button, clearUi, el, img, popup, rectOf, root, setHud, talk, type Look } from '../ui/ui';
import { H, bubble, fitCamera, tween, view, wait } from '../systems/view';
import { bump, flush, loseLife, once, save } from '../systems/save';
import { sfx } from '../systems/audio';
import { canFill, delivery, focus, plus, receive } from '../systems/cafe';
import { bagIcons, folk } from '../ui/cafe';
import { FOLKS, INGS, type Ing } from '../data/cafe';
import { TIPS } from '../data/story';
import type { LevelDef } from '../match/engine';

const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];

abstract class Mini extends Phaser.Scene {
  protected level!: LevelDef; protected left = 0; protected over = true; protected got = 0; protected modal = false; private started = false; private W0 = 0; private clock!: HTMLElement; private count!: HTMLElement;
  protected get goal(): number { return this.level.mini!.n; }
  /** Background, banner, leave button, then the how-to the first time, then go. */
  protected begin(level: LevelDef, kind: string, banner: string, ...extra: (HTMLElement | null)[]): void {
    this.level = level; this.left = level.mini!.time * 1000; this.over = true; this.got = 0; this.modal = false; this.started = false; this.W0 = view.W; clearUi(); this.fit();
    const fit = () => this.fit(), stop = () => this.pause(); this.game.events.on('relayout', fit); this.game.events.on('interrupted', stop); this.events.once('shutdown', () => { this.game.events.off('relayout', fit); this.game.events.off('interrupted', stop); });
    this.clock = el('b', 'clock', ''); this.count = el('b', '', ''); const leave = button('btn plain', () => this.quit(), 'Leave'); leave.dataset.id = 'leave';
    setHud(el('div', 'banner minibar', el('span', '', banner), this.count, this.clock), el('div', 'side l', leave), ...extra); this.draw();
    void (async () => { if (once(`tip_${kind}`)) await talk(TIPS[kind], this.about()); await wait(this, 300); this.over = false; this.started = true; this.go(); })();
  }
  /** What each how-to line is talking about, so the words never cover it. */
  protected abstract about(): Look;
  /** The layout is made once, for the screen it started on. If the screen changes, the whole picture is scaled to fit. */
  private fit(): void { fitCamera(this); const c = this.cameras.main; c.setZoom(view.S * Math.min(1, view.W / this.W0)); c.centerOn(this.W0 / 2, H / 2); }
  /** Something on screen, in screen pixels. */
  protected px(x0: number, y0: number, x1: number, y1: number): { left: number; top: number; right: number; bottom: number } { const c = this.cameras.main, k = c.zoom / view.dpr; c.preRender(); return { left: (x0 - c.worldView.x) * k, top: (y0 - c.worldView.y) * k, right: (x1 - c.worldView.x) * k, bottom: (y1 - c.worldView.y) * k }; }
  /** Notifications, a call, a locked phone: the clock stops until she says so. */
  private pause(): void { if (this.over || this.modal || !this.started) return; this.modal = true; const p = popup('Paused', { noClose: true }, el('p', '', 'The clock stopped. Take your time.'), button('btn gold', () => { p.close(); this.modal = false; }, 'Keep going')); p.card.dataset.id = 'paused'; }
  protected abstract go(): void;
  protected draw(): void { const s = Math.max(0, Math.ceil(this.left / 1000)); this.clock.textContent = `${s}s`; this.clock.classList.toggle('low', s <= 8); this.count.textContent = `${this.got} / ${this.goal}`; }
  protected score(n = 1): void { this.got = Math.max(0, this.got + n); this.draw(); if (this.got >= this.goal) void this.win(); }
  update(_: number, dt: number): void { if (this.over || this.modal) return; this.left -= Math.min(dt, 100); this.draw(); this.step(dt); if (this.left <= 0) void this.lose(); }
  protected step(_dt: number): void { /* per-frame work for the scene */ }
  private quit(): void {
    if (!this.started) { this.scene.start('Hub'); return; } if (this.over || this.modal) return;
    this.modal = true; const p = popup('Leave this puzzle?', { close: () => { this.modal = false; } }, img('lana_3', 'hero'), el('p', '', "You'll lose a heart."), el('div', 'row', button('btn', () => { p.close(); this.modal = false; }, 'Keep playing'), button('btn red', () => { p.close(); this.over = true; loseLife(); save.streak = 0; flush(); this.scene.start('Hub'); }, 'Leave')));
  }
  private async win(): Promise<void> {
    if (this.over) return; this.over = true; const spare = Math.floor(this.left / 1000), coins = 30 + spare, order = save.tasks.cafe !== undefined ? focus() : undefined, gift = plus(this.level.mini!.gift as Partial<Record<Ing, number>>, order ? delivery(order) : {});
    save.coins += coins; save.stars++; save.level++; save.streak++; receive(gift); flush(); const full = !!order && canFill(order); bump('wins'); sfx.win(); achieve('first'); if (save.streak >= 3) achieve('streak');
    await wait(this, 700); root().querySelector('.rush')?.remove();
    const p = popup('You did it!', { noClose: true }, img(pick(['lana_2', 'vanessa_4', 'ryan_4', 'ace_3']), 'hero'), el('div', 'row', el('div', 'goal', img('i_star'), '+1'), el('div', 'goal', img('i_coin'), `+${coins}`), ...bagIcons(gift)), order && full ? el('p', '', `That's everything for ${folk(order).name}!`) : null,
      el('div', 'row', (() => { const b = button(`btn ${full ? '' : 'gold'}`, () => { p.close(); this.scene.start('Hub', { won: 1 }); }, 'Back to the farm'); b.dataset.id = 'home'; return b; })(), full ? (() => { const b = button('btn gold', () => { p.close(); this.scene.start('Hub', { won: 1, open: 'cafe' }); }, 'Serve it now'); b.dataset.id = 'servenow'; return b; })() : null));
  }
  private async lose(): Promise<void> {
    if (this.over) return; this.over = true; loseLife(); save.streak = 0; flush(); sfx.lose(); await wait(this, 400); root().querySelector('.rush')?.remove();
    const p = popup("Time's up!", { noClose: true }, img('piper_0', 'hero'), el('p', '', `You got ${this.got} of ${this.goal}. ${save.lives ? `You have ${save.lives} ${save.lives > 1 ? 'hearts' : 'heart'} left.` : "You're out of hearts, but a new one grows back every 20 minutes."}`),
      el('div', 'row', button('btn plain', () => { p.close(); this.scene.start('Hub'); }, 'Back to the farm'), save.lives ? (() => { const b = button('btn gold', () => { p.close(); this.scene.restart({ level: this.level }); }, 'Try again'); b.dataset.id = 'again'; return b; })() : null));
  }
}

/** Fill orders from the bins before each customer runs out of patience. Built in HTML so the taps are big and crisp. */
export class Rush extends Mini {
  private bowl: Ing[] = []; private cards: { who: string; want: Ing[]; t: number; el: HTMLElement; bar: HTMLElement }[] = []; private pool: Ing[] = []; private bowlEl!: HTMLElement; private hintEl!: HTMLElement; private hintT = 0; private patience = 16000;
  constructor() { super('Rush'); }
  create(data: { level: LevelDef }): void {
    const bg = this.add.image(0, 0, 'bg_kitchen').setOrigin(.5); bg.setScale(Math.max(view.W / bg.width, H / bg.height)).setPosition(view.W / 2, H / 2);
    const hard = data.level.mini!.n > 6; this.pool = hard ? ['egg', 'corn', 'apple', 'carrot', 'milk', 'flour', 'cheese', 'butter'] : ['egg', 'corn', 'apple', 'carrot', 'milk', 'flour']; this.patience = hard ? 14000 : 17000; this.bowl = []; this.cards = [];
    this.bowlEl = el('div', 'bowl'); this.hintEl = el('div', 'hint', 'Match the pictures on the card'); this.hintT = 0; const people = el('div', 'folks'), bins = el('div', 'bins', ...this.pool.map(i => { const b = button('bin', () => this.drop(i), img(INGS[i].art)); b.dataset.ing = i; b.setAttribute('aria-label', INGS[i].name); return b; }));
    const dump = button('btn plain', () => { this.bowl = []; sfx.swap(); this.drawBowl(); }, 'Dump it'); dump.dataset.id = 'dump';
    this.begin(data.level, 'rush', 'Kitchen Rush'); root().append(el('div', 'rush', people, el('div', 'midwrap', this.hintEl, el('div', 'row mid', this.bowlEl, dump)), bins)); this.drawBowl();
    for (let i = 0; i < 3; i++) this.cards.push(this.customer(people, i)); this.events.once('shutdown', () => root().querySelector('.rush')?.remove());
  }
  protected about(): Look { return line => rectOf(...[['.folks'], ['.bins', '.bowl'], ['[data-id=dump]']][line])(line); }
  /** Said right above the bowl: nothing may cover the customers or the bins while the clock runs. */
  private oops(text: string): void { this.hintEl.textContent = text; this.hintEl.classList.add('on'); this.hintT = 1600; for (const e of [this.bowlEl]) { e.classList.remove('oops'); void e.offsetWidth; e.classList.add('oops'); } }
  protected go(): void { /* customers start losing patience once the clock runs */ }
  private customer(people: HTMLElement, slot: number): Rush['cards'][0] {
    const taken = this.cards.map(c => c.who), f = pick(FOLKS.filter(q => !taken.includes(q.id))), n = this.level.mini!.n > 6 ? 3 : Math.random() < .5 ? 2 : 3, want = Array.from({ length: n }, () => pick(this.pool)).sort();
    const bar = el('i'), card = button('folk', () => this.serve(slot), img(f.art), el('div', 'want', ...want.map(i => img(INGS[i].art))), el('div', 'wait', bar)); card.dataset.slot = String(slot); card.dataset.want = want.join(' ');
    const old = people.children[slot]; if (old) old.replaceWith(card); else people.append(card); card.animate([{ transform: 'translateY(-3rem)', opacity: 0 }, {}], { duration: 300, easing: 'ease-out' });
    return { who: f.id, want, t: this.patience, el: card, bar };
  }
  private drop(i: Ing): void { if (this.over || this.modal) return; if (this.bowl.length >= 4) { this.oops("The bowl's full! Serve it or dump it out."); return; } this.bowl.push(i); sfx.tap(); this.drawBowl(); }
  private drawBowl(): void { this.bowlEl.replaceChildren(img('f_pot'), ...this.bowl.map(i => img(INGS[i].art))); }
  private serve(slot: number): void {
    if (this.over || this.modal) return; const c = this.cards[slot], people = c.el.parentElement!;
    if (this.bowl.slice().sort().join() !== c.want.join()) { sfx.tap(); c.el.animate([{ transform: 'translateX(-.5rem)' }, { transform: 'translateX(.5rem)' }, {}], { duration: 220 }); this.oops(this.bowl.length ? "That's not what I ordered!" : 'Fill the bowl first!'); return; }
    this.bowl = []; this.drawBowl(); sfx.coin(); bump('rushed'); this.cards[slot] = this.customer(people, slot); this.score();
  }
  protected step(dt: number): void {
    if (this.hintT > 0 && (this.hintT -= dt) <= 0) this.hintEl.classList.remove('on');
    this.cards.forEach((c, i) => { c.t -= dt; c.bar.style.transform = `scaleX(${Math.max(0, c.t / this.patience)})`; c.el.classList.toggle('low', c.t < 4000); if (c.t <= 0) { sfx.bawk(); this.cards[i] = this.customer(c.el.parentElement!, i); } });
  }
}

/** Whack-a-mole in the lower field: boop Piper, leave the boys alone. */
export class Patrol extends Mini {
  private holes: { o: Phaser.GameObjects.Image; who: string | null; pup?: Phaser.GameObjects.Image; t: number }[] = []; private next = 0; private boops = 0;
  constructor() { super('Patrol'); }
  create(data: { level: LevelDef }): void {
    const bg = this.add.image(view.W / 2, H / 2, 'bg_farm'); const crop = { x: 100 * 2400 / 900, y: 690 * 2400 / 900, w: 700 * 2400 / 900, h: 330 * 2400 / 900 }; bg.setCrop(crop.x, crop.y, crop.w, crop.h); const k = Math.max(view.W / crop.w, H / crop.h); bg.setScale(k).setOrigin(0).setPosition(view.W / 2 - (crop.x + crop.w / 2) * k, H / 2 - (crop.y + crop.h / 2) * k);
    this.add.rectangle(0, 0, view.W, H, 0x27364f, .12).setOrigin(0); this.holes = []; this.boops = 0; this.next = 900;
    const cols = [.3, .5, .7], rows = [.4, .62, .84];
    rows.forEach((ry, r) => cols.forEach(cx => { const x = view.W * cx + (r === 1 ? 40 : -20), y = H * ry, o = this.add.image(x, y, 'm_hole').setOrigin(.5, .9).setDepth(10 + r * 10 + 1); o.setScale(96 / o.height); const h = { o, who: null as string | null, t: 0 }; this.holes.push(h);
      o.setInteractive(new Phaser.Geom.Rectangle(-40, -120, o.width + 80, o.height + 160), Phaser.Geom.Rectangle.Contains).on('pointerdown', () => this.boop(h)); }));
    this.begin(data.level, 'patrol', 'Piper Patrol: boop Piper!');
  }
  protected about(): Look { return () => { const b = this.holes.map(h => h.o.getBounds()); return this.px(Math.min(...b.map(q => q.x)), Math.min(...b.map(q => q.y)), Math.max(...b.map(q => q.right)), Math.max(...b.map(q => q.bottom))); }; }
  protected go(): void { /* holes start popping */ }
  private get fast(): boolean { return this.level.mini!.n > 14; }
  protected step(dt: number): void {
    this.next -= dt; if (this.next <= 0) { this.next = (this.fast ? 620 : 800) + Math.random() * 400; const free = this.holes.filter(h => !h.who); if (free.length) this.pop(pick(free)); }
    for (const h of this.holes) if (h.who) { h.t -= dt; if (h.t <= 0) this.hide(h); }
  }
  private pop(h: Patrol['holes'][0]): void {
    const who = Math.random() < .72 ? 'piper' : pick(['ace', 'sam']); h.who = who; h.t = (this.fast ? 950 : 1250) + Math.random() * 300;
    if (who === 'piper') { h.o.setTexture('piper_peek'); h.o.setScale(110 / h.o.height); this.tweens.add({ targets: h.o, scaleY: { from: h.o.scaleY * .3, to: h.o.scaleY }, duration: 160, ease: 'Back.Out' }); return; }
    const p = this.add.image(h.o.x, h.o.y - 30, who === 'ace' ? 'ace_1' : 'sam_3').setOrigin(.5, 1).setDepth(h.o.depth - 1); p.setScale(100 / p.height); h.pup = p; this.tweens.add({ targets: p, y: { from: h.o.y + 30, to: h.o.y - 30 }, duration: 180, ease: 'Back.Out' });
  }
  private hide(h: Patrol['holes'][0]): void { h.who = null; h.o.setTexture('m_hole'); h.o.setScale(96 / h.o.height); if (h.pup) { const p = h.pup; h.pup = undefined; this.tweens.add({ targets: p, y: h.o.y + 40, alpha: 0, duration: 150, onComplete: () => p.destroy() }); } }
  private boop(h: Patrol['holes'][0]): void {
    if (this.over || this.modal || !h.who) return; const x = h.o.x, y = h.o.y - 110;
    if (h.who === 'piper') { sfx.bark(); bubble(this, x, y, pick(['*boop!*', 'Hey!', 'Rude!', '*yip!*', "I wasn't digging!"]), 600, 22).setDepth(9); this.burst(x, y + 40); this.hide(h); this.boops++; if (bump('boops') >= 50) achieve('patrol'); this.score(); return; }
    sfx.woof(); bubble(this, x, y, h.who === 'ace' ? "*woof?* (I'm helping!)" : '(Why would you do that.)', 900, 22).setDepth(9); this.hide(h); this.cameras.main.shake(120, .004); this.score(-1);
  }
  private burst(x: number, y: number): void { const e = this.add.particles(x, y, 'fx_spark', { lifespan: 600, speed: { min: 90, max: 260 }, scale: { start: .55, end: 0 }, emitting: false, tint: [0xffd35c, 0xffffff] }).setDepth(90); e.explode(14); this.time.delayedCall(800, () => e.destroy()); }
}

/** Two copies of a bit of the farm. Five things are different on one side. */
type Thing = [string, number, number, number, string?]; // art, sketch x, sketch feet y, sketch height, what changes: gone | flip | big | swap:<art>
const SPOT_SETS: { area: [number, number, number, number]; things: Thing[] }[] = [
  { area: [150, 90, 520, 300], things: [['coop1', 232, 196, 110], ['barn1', 565, 190, 130, 'flip'], ['tree_a', 395, 215, 90, 'swap:tree_b'], ['hen0', 330, 262, 30], ['hen7', 430, 300, 28, 'gone'], ['hen1', 486, 250, 30],
    ['snow_b', 545, 335, 62, 'swap:snow_a'], ['ace_5', 270, 362, 22, 'swap:sam_5'], ['s_lantern', 625, 330, 58], ['lana_0', 400, 372, 40]] },
  { area: [150, 690, 620, 320], things: [['cafe1', 282, 812, 130], ['goats1', 618, 816, 100, 'flip'], ['mill1', 262, 968, 150], ['stage1', 650, 975, 110], ['goat0', 560, 846, 36, 'gone'], ['v_mayor', 452, 770, 42, 'swap:v_chef'],
    ['v_peeps', 447, 852, 28], ['k_cocoa_a', 520, 722, 55, 'swap:k_cocoa_b'], ['q_balloons', 515, 995, 60], ['hen8', 390, 900, 28, 'big']] },
];
export class Spot extends Mini {
  private left2: { i: number; a: { x: number; y: number; r: number }[] }[] = []; private boxes: { x: number; y: number; w: number; h: number }[] = []; private hints = 1; private hintBtn!: HTMLElement;
  constructor() { super('Spot'); }
  create(data: { level: LevelDef }): void {
    this.add.rectangle(0, 0, view.W, H, 0xf4e6cf).setOrigin(0); const set = SPOT_SETS[data.level.mini!.set ?? 0], [ax, ay, aw, ah] = set.area, K = 2400 / 900;
    const gap = 24, top = 92, room = H - top - 22, pw = Math.min((view.W - view.safe.l - view.safe.r - 200 - gap) / 2, room * aw / ah), ph = pw * ah / aw, x0 = view.W / 2 - pw - gap / 2;
    this.boxes = [0, 1].map(s => ({ x: x0 + s * (pw + gap), y: top + (room - ph) / 2, w: pw, h: ph })); this.left2 = []; this.hints = 1;
    this.boxes.forEach((b, side) => {
      const bg = this.add.image(0, 0, 'bg_farm').setOrigin(0).setCrop(ax * K, ay * K, aw * K, ah * K), k = pw / (aw * K); bg.setScale(k).setPosition(b.x - ax * K * k, b.y - ay * K * k);
      this.add.rectangle(b.x, b.y, b.w, b.h).setOrigin(0).setStrokeStyle(6, 0xb3322d).setDepth(1510);
      const u = pw / aw;
      set.things.forEach(([key, sx, sy, sh, change]) => {
        if (side === 1 && change === 'gone') return; const k2 = side === 1 && change?.startsWith('swap:') ? change.slice(5) : key, o = this.add.image(b.x + (sx - ax) * u, b.y + (sy - ay) * u, k2).setOrigin(.5, .97).setDepth(10 + sy);
        o.setScale(sh * u * (side === 1 && change === 'big' ? 1.4 : 1) / o.height); if (side === 1 && change === 'flip') o.setFlipX(true);
      });
    });
    // Anything that pokes out of a panel gets covered by the paper around it.
    const [l, r] = this.boxes; for (const [x, y, w, h] of [[0, 0, view.W, l.y], [0, l.y + l.h, view.W, H], [0, 0, l.x, H], [l.x + l.w, 0, gap, H], [r.x + r.w, 0, view.W, H]]) this.add.rectangle(x, y, w, h, 0xf4e6cf).setOrigin(0).setDepth(1500);
    set.things.forEach(([, sx, sy, sh, change], i) => { if (!change) return; const u = pw / aw, c = { x: (sx - ax) * u, y: (sy - ay - sh * .5) * u, r: Math.max(34, sh * u * .62) }; this.left2.push({ i, a: [0, 1].map(s => ({ x: this.boxes[s].x + c.x, y: this.boxes[s].y + c.y, r: c.r })) }); });
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => this.tap(p.worldX, p.worldY));
    this.hintBtn = button('round', () => this.hint(), img('i_whistle')); this.hintBtn.dataset.id = 'hint'; this.hintBtn.setAttribute('aria-label', 'Ask Ace for a hint');
    this.begin(data.level, 'spot', 'Spot the Difference', el('div', 'side r', this.hintBtn));
  }
  protected about(): Look { return line => line ? rectOf('[data-id=hint]')(line) : this.px(this.boxes[0].x, this.boxes[0].y, this.boxes[1].x + this.boxes[1].w, this.boxes[1].y + this.boxes[1].h); }
  protected go(): void { /* the clock is running */ }
  private tap(x: number, y: number): void {
    if (this.over || this.modal || !this.boxes.some(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h)) return;
    const hit = this.left2.find(d => d.a.some(a => Math.hypot(x - a.x, y - a.y) < a.r)); if (hit) return this.found(hit);
    sfx.tap(); this.left -= 3000; const m = this.add.text(x, y - 20, '-3s', { fontFamily: 'Grandstander Variable', fontStyle: '800', fontSize: '34px', color: '#b3322d', stroke: '#fff', strokeThickness: 6 }).setOrigin(.5).setDepth(1700); this.tweens.add({ targets: m, y: y - 70, alpha: 0, duration: 700, onComplete: () => m.destroy() });
  }
  private found(d: Spot['left2'][0]): void {
    this.left2 = this.left2.filter(q => q !== d); sfx.make(); d.a.forEach(a => { const c = this.add.ellipse(a.x, a.y, a.r * 2.1, a.r * 2.1).setStrokeStyle(7, 0x3f8f5b).setDepth(1600); this.tweens.add({ targets: c, scale: { from: 1.6, to: 1 }, duration: 300, ease: 'Back.Out' }); });
    bubble(this, d.a[1].x, d.a[1].y - d.a[1].r - 10, pick(['Got it!', 'Sneaky!', 'Nice eye!', 'Bawk!']), 700).setDepth(1700); this.score();
  }
  private async hint(): Promise<void> {
    if (this.over || this.modal || !this.hints || !this.left2.length) return; this.hints--; this.hintBtn.classList.add('used'); sfx.woof(); const a = this.left2[0].a[0];
    const r = this.add.image(a.x, a.y, 'fx_ring').setScale(1.2).setAlpha(0).setDepth(1650); bubble(this, a.x, a.y - a.r - 30, '*sniff sniff* (Something smells different here!)', 1800).setDepth(1700);
    await tween(this, { targets: r, alpha: 1, scale: .6, duration: 400, yoyo: true, hold: 1200 }); r.destroy();
  }
}
