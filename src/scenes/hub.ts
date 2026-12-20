import Phaser from 'phaser';
import { achieve, bookPopup, button, clearUi, el, giftPopup, giftReady, goalImg, heartsPopup, img, pills, playStory, popup, refreshPills, root, notePopup, setHud, shopPopup, settingsPopup, talk, tasksPopup, toast } from '../ui/ui';
import { H, bubble, domToWorld, fitCamera, snowfall, tween, view, wait } from '../systems/view';
import { bump, dayNumber, flush, nestEggs, once, save, tickLives, today, EGG_MS, NEST_MAX } from '../systems/save';
import { sfx } from '../systems/audio';
import { CHICKEN_LINE, GATE, HENS, LINES, STORY } from '../data/story';
import { TASKS, openTasks, type Task } from '../data/tasks';
import { DECOR, SHOP_HENS, SLOTS } from '../data/shop';
import { LEVELS, dailyLevel } from '../data/levels';
import type { LevelDef } from '../match/engine';

const WW = 2100, WH = 1515, U = WW / 900; // map is laid out on a 900-wide sketch
const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
/** [x, y(feet), height] on the sketch */
const SPOT: Record<string, [number, number, number]> = {
  coop: [232, 196, 118], barn: [570, 186, 142], cook: [232, 408, 128], market: [640, 410, 122],
  drift: [300, 214, 50], snow: [512, 282, 66], tree: [400, 236, 96], fence: [337, 604, 66], arch: [436, 412, 88], nest: [172, 212, 24],
};
/** Goes through every line before repeating one. */
const bags: Record<string, string[]> = {};
const say = (who: string): string => { if (!bags[who]?.length) bags[who] = Phaser.Utils.Array.Shuffle([...LINES[who]]); return bags[who].pop()!; };
const ZONES: [number, number, number, number][] = [[330, 225, 530, 300], [160, 205, 330, 232], [480, 195, 660, 222], [170, 415, 350, 438], [560, 418, 700, 440]];
interface Hen { o: Phaser.GameObjects.Image; sh: Phaser.GameObjects.Image; h: typeof HENS[0]; size: number; mode: 'idle' | 'walk' | 'peck' | 'flee' | 'nap'; t: number; tx: number; ty: number; phase: number }

export class Hub extends Phaser.Scene {
  private hens: Hen[] = []; private busy = false; private objs: Record<string, Phaser.GameObjects.Image[]> = {}; private taps = 0; private samOut = false;
  private people: Phaser.GameObjects.Image[] = []; private nest: Phaser.GameObjects.Container | null = null; private vel = { x: 0, y: 0 }; private hudEls: { todo?: HTMLElement; play?: HTMLElement } = {}; private piperT = 0; private cue = 0; private decor: Record<string, Phaser.GameObjects.GameObject[]> = {}; private placing = false;
  constructor() { super('Hub'); }
  create(data: { won?: number }): void {
    clearUi(); this.hens = []; this.busy = false; this.objs = {}; this.taps = 0; this.samOut = false; this.people = []; this.nest = null; this.vel = { x: 0, y: 0 }; this.cue = 0; this.decor = {}; this.placing = false; this.rails = []; this.piperT = 18000 + Math.random() * 20000;
    fitCamera(this); this.add.image(0, 0, 'bg_farm').setOrigin(0).setDisplaySize(WW, WH);
    for (const b of ['coop', 'barn', 'cook', 'market']) this.building(b);
    if (save.tasks.drift === undefined) this.prop('drift', 'd_drift');
    for (const t of TASKS) if (t.pick && save.tasks[t.id] !== undefined) this.prop(t.id, t.pick[save.tasks[t.id]].art);
    this.drawFence();
    this.drawPeople(); this.drawNest(); HENS.slice(0, save.tasks.coop === undefined ? 3 : save.tasks.hunt === undefined ? 5 : 6).forEach((h, i) => this.hen(h, i)); if (save.tasks.hunt !== undefined) for (let i = 0; i < 3; i++) this.hen({ ...HENS[2], s: .55 }, i);
    for (const d of DECOR) if (save.decor[d.id] !== undefined) this.drawDecor(d.id); SHOP_HENS.forEach((h, i) => { if (save.hens[h.id]) this.adopt(h.id, i); });
    this.add.rectangle(0, 0, WW, WH, 0xffd9b0, .07).setOrigin(0).setDepth(3900); snowfall(this, 0, 0, WW, WH, 140);
    this.look(435 * U, 270 * U); this.pan(); this.hud();
    const re = () => { fitCamera(this); this.look(this.cx, this.cy); }; this.game.events.on('relayout', re); this.events.once('shutdown', () => this.game.events.off('relayout', re));
    void this.arrive(data?.won);
  }

  // ---------- camera ----------
  private cx = 0; private cy = 0;
  private look(x: number, y: number): void { const w = view.W / 2, h = H / 2; this.cx = view.W >= WW ? WW / 2 : Phaser.Math.Clamp(x, w, WW - w); this.cy = Phaser.Math.Clamp(y, h, WH - h); this.cameras.main.centerOn(this.cx, this.cy); if (view.W > WW) this.cameras.main.setZoom(view.S * view.W / WW); }
  private async glide(x: number, y: number, ms = 600): Promise<void> { const o = { x: this.cx, y: this.cy }; await tween(this, { targets: o, x, y, duration: ms, ease: 'Sine.InOut', onUpdate: () => this.look(o.x, o.y) }); }
  /** Speech on the farm: slide the view over first if the words would land under the counters or side buttons. */
  private speak(x: number, y: number, text: string, ms = 1500): void {
    const hw = view.W / 2, top = this.cy - H / 2 + 175 + view.safe.t, left = this.cx - hw + 290 + view.safe.l, right = this.cx + hw - 290 - view.safe.r, dy = Math.min(0, y - top), dx = x < left ? x - left : x > right ? x - right : 0; this.vel = { x: 0, y: 0 };
    if (!dx && !dy) { bubble(this, x, y, text, ms); return; } void this.glide(this.cx + dx, this.cy + dy, 240).then(() => bubble(this, x, y, text, ms));
  }
  private dragged = 0;
  private pan(): void {
    this.input.on('pointerdown', () => { this.dragged = 0; this.vel = { x: 0, y: 0 }; });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (!p.isDown || this.busy) return; const dx = (p.x - p.prevPosition.x) / view.S, dy = (p.y - p.prevPosition.y) / view.S; this.dragged += Math.abs(dx) + Math.abs(dy); if (this.dragged > 12) { this.look(this.cx - dx, this.cy - dy); this.vel = { x: -dx, y: -dy }; } });
  }
  private tappable(o: Phaser.GameObjects.Image, fn: (cue: number) => void): void { o.setInteractive({ useHandCursor: true }); o.on('pointerup', () => { if (this.dragged > 12 || this.busy || this.placing) return; const cue = this.cue; this.cue = 0; fn(cue); }); }

  // ---------- map pieces ----------
  private stand(key: string, sx: number, sy: number, h: number, depthY = sy): Phaser.GameObjects.Image {
    const x = sx * U, y = sy * U, sh = this.add.image(x, y - 4, 'fx_shadow').setDepth(1); const o = this.add.image(x, y, key).setOrigin(.5, .97).setDepth(10 + depthY * U); o.setScale(h * U / o.height); sh.setDisplaySize(o.displayWidth * 1.12, o.displayWidth * .34); o.setData('sh', sh); return o;
  }
  private building(id: string): void {
    const done = save.tasks[id] !== undefined, [x, y, h] = SPOT[id], o = this.stand(id + (done ? 1 : 0), x, y, h, y - 8); if (!done) o.setTint(0xdcd8e6); this.objs[id] = [o, o.getData('sh')];
    if (done && id === 'cook') this.smoke((x + 33) * U, (y - h * .98) * U);
    this.tappable(o, () => {
      this.squish(o);
      if (id === 'market' && done) return this.shop();
      if (done && id === 'cook') { sfx.tap(); this.speak(o.x, o.y - o.displayHeight, pick(['Something smells amazing.', '*bubble bubble*', 'Is it pie time yet?'])); return; }
      if (done) { this.speak(o.x, o.y - o.displayHeight, id === 'coop' ? '*happy clucking*' : 'Nice barn!'); sfx.bawk(); return; }
      if (openTasks(save.tasks).some(t => t.id === id)) this.openTasks(); else this.speak(o.x, o.y - o.displayHeight, 'Not yet! Check your to-do list first.');
    });
  }
  private prop(id: string, key: string): void { const [x, y, h] = SPOT[id], o = this.stand(key, x, y, h); this.objs[id] = [o, o.getData('sh')]; this.tappable(o, () => { this.squish(o); sfx.tap(); if (openTasks(save.tasks).some(t => t.id === id)) this.openTasks(); }); }
  /** One fence across the whole south side, with a gate on the path. The land past it is for later chapters. */
  private rails: Phaser.GameObjects.Image[] = []; private hint = 0;
  private drawFence(): void {
    this.rails.forEach(o => o.destroy()); this.rails = []; const done = save.tasks.fence !== undefined, [x, y, h] = SPOT.fence, rh = h * .58, d = 10 + y * U - 2;
    this.prop('fence', done ? 'd_gate1' : 'd_gate0'); const gate = this.objs.fence[0], half = gate.displayWidth / 2 / U;
    for (const dir of [-1, 1]) for (let i = 0, at = x + dir * (half - 4); dir < 0 ? at > 0 : at < WW / U; i++) {
      const o = this.add.image(0, y * U, !done && i === 0 ? 'd_rail1' : 'd_rail0').setDepth(d).setOrigin(dir < 0 ? 1 : 0, .97); o.setScale(rh * U / o.height).setX(at * U); at += dir * o.displayWidth * .86 / U; this.rails.push(o);
      this.rails.push(this.add.image(o.x + dir * o.displayWidth / 2, y * U, 'fx_shadow').setDepth(1).setDisplaySize(o.displayWidth, 34));
    }
    gate.off('pointerup'); this.tappable(gate, () => {
      this.squish(gate); sfx.tap(); if (save.tasks.fence === undefined) { if (openTasks(save.tasks).some(t => t.id === 'fence')) this.openTasks(); else this.speak(gate.x, gate.y - gate.displayHeight, pick(['Piper was here.', '*creeeak*']), 1800); return; }
      const [who, pose, text] = GATE[this.hint++ % GATE.length]; this.busy = true; void talk([[who, save.wear.ryan === 'ryancow' ? pose.replace('ryan', 'ryancow') : pose, text]]).then(() => { this.busy = false; });
    });
  }
  private squish(o: Phaser.GameObjects.Image): void { if (o.getData('sq')) return; o.setData('sq', 1); const s = o.scaleX, v = o.scaleY; this.tweens.add({ targets: o, scaleX: s * 1.05, scaleY: v * .94, duration: 90, yoyo: true, ease: 'Sine.Out', onComplete: () => { o.setScale(s, v); o.setData('sq', 0); } }); }
  private smoke(x: number, y: number): void { this.add.particles(x, y, 'fx_dot', { lifespan: 3800, speedY: { min: -34, max: -22 }, speedX: { min: 4, max: 16 }, scale: { start: .25, end: 1.3 }, alpha: { start: .5, end: 0 }, frequency: 480, tint: 0xf4f0ff }).setDepth(3000); }
  private drawPeople(): void {
    this.people.forEach(o => { (o.getData('sh') as Phaser.GameObjects.Image).destroy(); o.destroy(); }); this.people = [];
    const add = (k: string, x: number, y: number, h: number, who: string, snd: () => void) => {
      const o = this.stand(k, x, y, h); this.people.push(o); this.tweens.add({ targets: o, scaleY: o.scaleY * 1.02, duration: 850 + Math.random() * 300, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      this.tappable(o, cue => {
        if (who === 'ryan' && cue && Date.now() - cue < 20_000) return this.dance();
        const line = say(who); if (line === CHICKEN_LINE) this.cue = Date.now(); snd(); this.speak(o.x, o.y - o.displayHeight - 6, line, 2300);
      });
    };
    const w = save.wear;
    add(w.ryan === 'ryancow' ? 'ryancow_0' : 'ryan_0', 318, 418, 70, 'ryan', sfx.tap); add(w.vanessa === 'vanchick' ? 'vanchick_2' : 'vanessa_3', 352, 208, 68, 'vanessa', sfx.tap);
    add({ lana: 'lana_0', farmer: 'lanaout_0', pink: 'lanaout_2' }[w.lana] ?? 'lana_0', 456, 284, 46, 'lana', sfx.giggle); add('ace_5', 545, 442, 22, 'ace', sfx.woof); if (save.tasks.cook !== undefined) add('sam_5', 356, 440, 28, 'sam', sfx.woof);
  }
  /** Easter egg: tap Vanessa until she says "chicken, chicken, chicken", then tap Ryan. */
  private dance(): void { this.busy = true; this.cameras.main.fade(350, 39, 54, 79); this.time.delayedCall(380, () => this.scene.start('Dance')); }
  private drawNest(): void {
    if (save.tasks.coop === undefined) return; this.nest?.destroy();
    const n = nestEggs(), [x, y, h] = SPOT.nest, o = this.add.image(0, 0, 'i_nest').setOrigin(.5, .9); o.setScale(h * U * 1.3 / o.height); const c = this.add.container(x * U, y * U, [o]).setDepth(10 + y * U); this.nest = c;
    if (!n) o.setTint(0xb9b0b8).setAlpha(.75);
    else { const tag = this.add.text(0, -h * U * 1.45, `${n}`, { fontFamily: 'Grandstander Variable', fontStyle: '800', fontSize: '30px', color: '#4a2230', backgroundColor: '#fff4da', padding: { x: 14, y: 5 }, resolution: view.S }).setOrigin(.5); c.add(tag); this.tweens.add({ targets: tag, y: tag.y - 8, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.InOut' }); }
    this.tappable(o, () => {
      const k = nestEggs(); if (!k) { this.speak(c.x, c.y - 60, 'No eggs yet. Come back in a bit!'); return; }
      save.eggs += k; save.nestAt = k >= NEST_MAX ? Date.now() : save.nestAt + k * EGG_MS; flush(); if (bump('eggs', k) >= 40) achieve('eggs');
      for (let i = 0; i < k; i++) { const e = this.add.image(c.x, c.y - 20, 't0').setScale(.28).setDepth(4500); this.tweens.add({ targets: e, x: c.x + (Math.random() - .5) * 170, y: c.y - 90 - Math.random() * 70, alpha: { from: 1, to: 0, delay: 350, duration: 300 }, delay: i * 50, duration: 600, ease: 'Back.Out', onComplete: () => e.destroy() }); }
      sfx.coin(); this.speak(c.x, c.y - 70, save.tasks.market === undefined ? `+${k} eggs! (${save.eggs} saved up)` : `+${k} eggs! Sell them at the market.`, 2200); this.drawNest();
    });
  }

  // ---------- farm shop ----------
  private shop(): void { if (this.busy || this.placing) return; shopPopup({ place: id => void this.place(id), hen: (id, fresh) => { if (fresh) this.adopt(id, 0, true); } }); }
  private drawDecor(id: string): Phaser.GameObjects.Image {
    this.decor[id]?.forEach(o => { this.tweens.killTweensOf(o); o.destroy(); }); const d = DECOR.find(q => q.id === id)!, [x, y] = SLOTS[save.decor[id]] ?? SLOTS[0], o = this.stand(d.art, x, y, d.h), all: Phaser.GameObjects.GameObject[] = [o, o.getData('sh')];
    if (id === 'lantern' || id === 'fire') { const w = o.displayWidth, g = this.add.image(o.x + (id === 'lantern' ? w * .2 : 0), o.y - o.displayHeight * (id === 'lantern' ? .55 : .5), 'fx_glow').setTint(0xffb54a).setBlendMode('ADD').setAlpha(.3).setDepth(o.depth + 1); g.setDisplaySize(w * 1.5, w * 1.5); this.tweens.add({ targets: g, alpha: .5, duration: id === 'fire' ? 260 : 1100, yoyo: true, repeat: -1, ease: 'Sine.InOut' }); all.push(g); }
    this.decor[id] = all; this.tappable(o, () => { this.squish(o); sfx.tap(); if (id === 'statue') return notePopup(); this.speak(o.x, o.y - o.displayHeight, pick(d.says), 2000); }); return o;
  }
  /** Every free spot glows. Tapping one moves the decoration there, as often as she likes, until Done. */
  private async place(id: string): Promise<void> {
    if (this.busy || this.placing) return; this.placing = true; this.vel = { x: 0, y: 0 }; const hud = document.querySelector<HTMLElement>('.hud'); if (hud) hud.style.display = 'none';
    let rings: Phaser.GameObjects.GameObject[] = []; const d = DECOR.find(q => q.id === id)!;
    const show = () => {
      rings.forEach(r => { this.tweens.killTweensOf(r); r.destroy(); }); rings = []; const used = Object.values(save.decor);
      SLOTS.forEach(([x, y], i) => { if (used.includes(i)) return; const r = this.add.ellipse(x * U, y * U, 120, 52, 0xffd35c, .55).setStrokeStyle(6, 0xffffff).setDepth(4600); this.tweens.add({ targets: r, scale: 1.14, duration: 620, yoyo: true, repeat: -1, ease: 'Sine.InOut' }); r.setData('slot', i);
        r.setInteractive(new Phaser.Geom.Rectangle(-30, -50, 180, 152), Phaser.Geom.Rectangle.Contains).on('pointerup', () => { if (this.dragged > 12) return; save.decor[id] = i; flush(); this.land(this.drawDecor(id)); show(); }); rings.push(r); });
    };
    const o = this.objsAt(id) ?? this.drawDecor(id), bar = el('div', 'placing', el('span', '', `Tap a glowing spot to move the ${d.name}`), button('btn gold', () => { bar.remove(); rings.forEach(r => { this.tweens.killTweensOf(r); r.destroy(); }); this.placing = false; if (hud) hud.style.display = ''; if (id === 'statue' && once('note')) notePopup(); }, 'Done')); (bar.lastChild as HTMLElement).dataset.id = 'placed'; root().append(bar);
    show(); await this.glide(o.x, o.y - o.displayHeight / 2, 500); this.land(o);
  }
  private objsAt(id: string): Phaser.GameObjects.Image | undefined { return this.decor[id]?.[0] as Phaser.GameObjects.Image | undefined; }
  private land(o: Phaser.GameObjects.Image): void { if (!o.active) return; const s = DECOR.find(d => d.art === o.texture.key)!.h * U / o.height; this.tweens.killTweensOf(o); o.setData('sq', 0).setScale(s * 1.1, s * .55); sfx.make(); this.stars(o.x, o.y - o.displayHeight / 2); this.tweens.add({ targets: o, scaleX: s, scaleY: s, duration: 600, ease: 'Elastic.Out' }); }
  private adopt(id: string, i: number, hello = false): void {
    const h = SHOP_HENS.find(q => q.id === id)!; this.hen({ name: id, a: h.a, b: h.b, s: h.s }, i + 1); if (!hello) return;
    const b = this.hens[this.hens.length - 1]; b.o.setPosition(this.cx, Phaser.Math.Clamp(this.cy + 40, 200 * U, 440 * U)); b.tx = b.o.x; b.ty = b.o.y; b.t = 3500; b.mode = 'idle'; this.stars(b.o.x, b.o.y - 40); sfx.bawk(); this.speak(b.o.x, b.o.y - b.size - 4, `Hi! I'm ${save.hens[id]}!`, 2600);
  }

  // ---------- chickens ----------
  private hen(h: typeof HENS[0], i: number): void {
    const z = ZONES[save.tasks.coop === undefined ? 0 : i % ZONES.length], x = Phaser.Math.Between(z[0], z[2]) * U, y = Phaser.Math.Between(z[1], z[3]) * U, size = 78 * h.s;
    const o = this.add.image(x, y, `hen${h.a}`).setOrigin(.5, .97), sh = this.add.image(x, y, 'fx_shadow').setDisplaySize(size * .95, size * .28).setDepth(2); o.setScale(size / o.height);
    const b: Hen = { o, sh, h, size, mode: 'idle', t: Math.random() * 2000, tx: x, ty: y, phase: Math.random() * 6 }; this.hens.push(b);
    this.tappable(o, () => this.poke(b));
  }
  private face(b: Hen, key: number): void { if (b.o.texture.key !== `hen${key}`) { const f = b.o.flipX; b.o.setTexture(`hen${key}`); b.o.setFlipX(f); b.o.setScale((key === b.h.a ? b.size : b.size * .86) / b.o.height); } }
  private goTo(b: Hen, far = false): void { const z = pick(ZONES), near = Phaser.Math.Between(-150, 150); b.tx = far || Math.random() < .25 ? Phaser.Math.Between(z[0], z[2]) * U : Phaser.Math.Clamp(b.o.x + near, 150 * U, 700 * U); b.ty = far ? Phaser.Math.Between(z[1], z[3]) * U : Phaser.Math.Clamp(b.o.y + near * .25, 195 * U, 445 * U); }
  private poke(b: Hen): void {
    sfx.bawk(); const n = bump('taps'); if (n >= 25) achieve('taps'); this.taps++;
    this.speak(b.o.x, b.o.y - b.size - 4, save.hens[b.h.name] && Math.random() < .45 ? `${save.hens[b.h.name]} says bawk!` : Math.random() < .25 ? pick(LINES.henFunny) : pick(LINES.hen), 1500);
    if (b.mode !== 'flee') { b.mode = 'idle'; b.t = 1200; this.tweens.add({ targets: b.o, angle: { from: -9, to: 9 }, duration: 80, yoyo: true, repeat: 2, onComplete: () => b.o.setAngle(0) }); }
    if (this.taps >= 3 && !this.samOut) { this.taps = 0; void this.releaseSam(b); }
  }
  private async releaseSam(b: Hen): Promise<void> {
    this.samOut = true; achieve('sam'); const left = this.cx - view.W / 2 - 160, right = this.cx + view.W / 2 + 160, y = b.o.y + 8;
    const s = this.add.image(left, y, 'sam_4').setOrigin(.5, .97); s.setScale(104 / s.height).setDepth(10 + y); const sh = this.add.image(left, y, 'fx_shadow').setDisplaySize(190, 40).setDepth(2); sfx.woof();
    this.hens.forEach(h => { h.mode = 'flee'; h.t = 3200; this.goTo(h, true); this.face(h, h.h.a); });
    this.time.delayedCall(420, () => { bubble(this, b.o.x, y - 130, '*WOOF WOOF!* (I just wanna say hi!)', 1800); sfx.woof(); }); this.time.delayedCall(900, () => { sfx.bawk(); const h = pick(this.hens); bubble(this, h.o.x, h.o.y - 90, 'BAWK BAWK BAWK!', 1300); });
    this.tweens.add({ targets: s, y: y - 24, duration: 170, yoyo: true, repeat: -1, ease: 'Sine.Out' });
    await tween(this, { targets: [s, sh], x: right, duration: 2500 }); this.tweens.killTweensOf(s); s.destroy(); sh.destroy(); await wait(this, 3000); this.samOut = false;
  }
  private piperRun(): void {
    const y = (Math.random() < .5 ? 132 : 320) * U, x0 = this.cx + view.W / 2 + 170, x1 = this.cx - view.W / 2 - 170, p = this.add.image(x0, y, 'piper_1').setOrigin(.5, .97).setDepth(10 + y); p.setScale(96 / p.height); let caught = false;
    bubble(this, this.cx + view.W / 4, y - 120, pick(["*yip yip!* Can't catch me!", '*howwwl!*', 'Ooh, what are we doing over here?']), 1600); sfx.bark();
    this.tweens.add({ targets: p, y: y - 30, duration: 230, yoyo: true, repeat: -1, ease: 'Sine.Out' }); this.tweens.add({ targets: p, x: x1, duration: 4600, onComplete: () => { this.tweens.killTweensOf(p); p.destroy(); } });
    p.setInteractive(new Phaser.Geom.Rectangle(-60, -60, p.width + 120, p.height + 120), Phaser.Geom.Rectangle.Contains).on('pointerdown', () => { if (caught || this.busy || this.placing) return; caught = true; save.coins += 15; flush(); refreshPills(); sfx.coin(); bubble(this, p.x, p.y - 110, 'Hey! I was stealing those! (+15 coins)', 2000); if (bump('piper') >= 3) achieve('piper'); });
  }

  // ---------- menus ----------
  private hud(): void {
    const side = (i: string, name: string, on: () => void, dot?: string) => { const b = button('round', on, img(i), dot ? el('span', 'dot', dot) : null); b.dataset.id = name; b.setAttribute('aria-label', name); return b; };
    const gear = button('round', settingsPopup); gear.dataset.id = 'settings'; gear.setAttribute('aria-label', 'Settings'); gear.innerHTML = `<svg viewBox="0 0 100 100" fill="#b3322d">${Array.from({ length: 8 }, (_, i) => `<rect x="41" y="4" width="18" height="24" rx="5" transform="rotate(${i * 45} 50 50)"/>`).join('')}<path fill-rule="evenodd" d="M50 17a33 33 0 100 66 33 33 0 000-66zm0 20a13 13 0 110 26 13 13 0 010-26z"/></svg>`;
    const todo = button('todo', () => this.openTasks()), play = button('btn gold play', () => this.startLevel()); todo.dataset.id = 'tasks'; play.dataset.id = 'play'; this.hudEls = { todo, play };
    setHud(pills(), el('div', 'side l', side('i_book', 'book', () => bookPopup(() => this.drawPeople())), side('i_gift', 'gift', giftPopup, giftReady() ? '1' : undefined), save.tasks.coop !== undefined && side('s_sign', 'shop', () => this.shop(), save.seen.shop ? undefined : '!')), el('div', 'side r', gear), el('div', 'corner l', todo), el('div', 'corner r', play)); this.refreshHud();
  }
  private refreshHud(): void {
    const { todo, play } = this.hudEls, open = openTasks(save.tasks), can = open.filter(t => t.cost <= save.stars).length, next = open.find(t => t.cost <= save.stars) ?? open[0];
    todo?.replaceChildren(img(next?.icon ?? 'i_tasks'), el('span', '', next?.title ?? "All done! See what's next"), ...(can ? [el('span', 'dot', String(can))] : []));
    const l = LEVELS[save.level - 1]; if (play) { play.className = `btn gold play ${l?.hard ? 'hard' : ''}`; play.replaceChildren(l ? `Level ${l.id}` : 'Daily Scramble', el('small', '', l ? (l.hard ? 'Hard!' : 'Play') : save.puzzleDay === today() ? 'Done for today' : 'New today')); } refreshPills();
  }
  private openTasks(): void { if (this.busy) return; tasksPopup((t, i) => void this.doTask(t, i), () => this.startLevel()); }
  startLevel(): void {
    if (this.busy) return; tickLives(); const daily = save.level > LEVELS.length, l: LevelDef = daily ? dailyLevel(dayNumber()) : LEVELS[save.level - 1];
    if (daily && save.puzzleDay === today()) { popup('Daily Scramble', {}, img('lana_2', 'hero'), el('p', '', 'You already finished today\'s puzzle. Come back tomorrow for a new one!')); return; }
    if (!save.lives) return heartsPopup(() => this.startLevel());
    const streak = Math.min(3, save.streak), boosts = ['p_rocket', 'p_bomb', 'p_rainbow'].slice(0, streak);
    const p = popup(daily ? 'Daily Scramble' : `Level ${l.id}${l.hard ? ': it\'s a hard one!' : ''}`, {}, el('div', 'row', ...l.goals.map(g => el('div', 'goal', goalImg(g), String(g.n)))), el('p', '', `${l.moves} moves`),
      boosts.length ? el('div', 'row', ...boosts.map(b => { const i = img(b); i.style.height = '3rem'; return i; }), el('span', '', `You're on a roll! You get ${streak > 1 ? 'these' : 'this'} for free.`)) : el('p', '', "Win a few in a row and you'll start with free power-ups."), (() => { const b = button('btn gold', () => { p.close(); this.scene.start('Match', { level: l, daily }); }, 'Play'); b.dataset.id = 'go'; return b; })());
  }

  // ---------- story beats ----------
  private async arrive(won?: number): Promise<void> {
    if (won) { this.busy = true; await wait(this, 350); const t = document.querySelector('[data-pill=stars]'); if (t) { const to = domToWorld(this, t), s = this.add.image(this.cx, this.cy, 'i_star').setDepth(6000).setScale(0); await tween(this, { targets: s, scale: 1, angle: 360, duration: 420, ease: 'Back.Out' }); await tween(this, { targets: s, x: to.x, y: to.y, scale: .3, duration: 480, ease: 'Cubic.In' }); s.destroy(); sfx.star(); } this.busy = false; this.refreshHud(); }
    if (once('welcome')) { this.busy = true; await talk([['vanessa', 'vanessa_3', "First job: let's dig out the path to the coop. Every job takes stars, and you earn those by winning puzzles."], ['ryan', 'ryan_3', "Hit the big yellow button down on the right. I'll hold the shovel and cheer."]]); this.busy = false; }
    else if (save.level === 2 && save.tasks.drift === undefined && once('firstStar')) { this.busy = true; await talk([['vanessa', 'vanessa_2', "You got a star! Open the to-do list down on the left and let's put it to work."]]); this.busy = false; }
    else if (giftReady() && save.level > 1 && !won) giftPopup();
    if (openTasks(save.tasks).length === 0 && save.tasks.finale === undefined) await this.finale();
  }
  private async doTask(t: Task, choice: number): Promise<void> {
    if (this.busy || save.tasks[t.id] !== undefined || save.stars < t.cost) return;
    this.busy = true;
    if (t.scene) { await playStory(STORY.hunt); this.scene.start(t.scene); return; } // charged only once the scene is finished
    save.stars -= t.cost; save.tasks[t.id] = choice; flush(); refreshPills();
    const [x, y, h] = SPOT[t.id]; await this.glide(x * U, (y - h / 2) * U); await wait(this, 150);
    const old = this.objs[t.id]; sfx.build(); this.poof(x * U, (y - h * .3) * U, h * U * .6); if (old) this.tweens.add({ targets: old[0], angle: { from: -2, to: 2 }, duration: 60, yoyo: true, repeat: 5 }); await wait(this, 620); sfx.build(); this.poof(x * U, (y - h * .45) * U, h * U * .8); await wait(this, 160); old?.forEach(o => o.destroy()); delete this.objs[t.id];
    if (t.id === 'fence') this.drawFence(); else if (t.pick) this.prop(t.id, t.pick[choice].art); else if (t.id !== 'drift') this.building(t.id);
    if (t.id === 'coop') this.hud(); const now = this.objs[t.id]?.[0]; if (now) { const s = now.scaleX; now.setScale(s * 1.1, s * .5); sfx.star(); await tween(this, { targets: now, scaleX: s, scaleY: s, duration: 700, ease: 'Elastic.Out' }); } this.stars(x * U, (y - h / 2) * U);
    if (t.id === 'cook') { save.recipes.push('potpie'); flush(); } if (t.id === 'coop') { save.nestAt = Date.now() - EGG_MS * 4; flush(); this.drawNest(); HENS.slice(3, 5).forEach((q, i) => this.hen(q, i + 1)); }
    await wait(this, 500); await playStory(STORY[t.id]); this.drawPeople(); if (t.id === 'coop') toast('s_sign', 'The farm shop is open!', 'Tap the hen sign on the left'); if (t.id === 'cook') toast('i_pie', 'Your first recipe!', "It's in your memory book"); if (t.id === 'barn') toast('ryancow_0', 'New outfit: Howdy Hat', 'Memory book, Outfits'); if (t.id === 'tree') toast('lanaout_2', 'New outfit: Pink Bow', 'Memory book, Outfits'); if (t.id === 'market') toast('lanaout_0', 'New outfit: Farm Boss', 'Memory book, Outfits');
    this.busy = false; this.refreshHud(); if (!openTasks(save.tasks).length) await this.finale();
  }
  private async finale(): Promise<void> {
    if (save.tasks.finale !== undefined || TASKS.some(t => save.tasks[t.id] === undefined)) return; this.busy = true; await wait(this, 500); await playStory(STORY.finale); save.tasks.finale = 0; save.scraps = 1; save.coins += 200; save.gold++; flush(); this.busy = false; this.refreshHud(); sfx.win();
    popup('Chapter 1 complete!', {}, img('i_scrap', 'hero'), el('p', '', "You found the first piece of the letter, plus a golden egg and 200 coins! Chapter 2 is coming soon. Until then, there's a new Daily Scramble every day."), button('btn gold', () => { document.querySelector('.veil')?.remove(); }, 'Hooray! Bawk!'));
    for (let i = 0; i < 8; i++) this.time.delayedCall(i * 220, () => this.stars(this.cx + (Math.random() - .5) * 900, this.cy + (Math.random() - .5) * 420));
  }
  private poof(x: number, y: number, r: number): void { const e = this.add.particles(x, y, 'fx_dot', { lifespan: 800, speed: { min: r * .5, max: r * 1.7 }, scale: { start: 1.7, end: .3 }, alpha: { start: .95, end: 0 }, emitting: false, tint: [0xffffff, 0xe9e4f5, 0xf4e6cf] }).setDepth(3800); e.explode(30); this.time.delayedCall(1200, () => e.destroy()); }
  private stars(x: number, y: number): void { const e = this.add.particles(x, y, 'fx_spark', { lifespan: 1000, speed: { min: 120, max: 420 }, gravityY: 300, rotate: { min: 0, max: 360 }, scale: { start: .8, end: 0 }, emitting: false, tint: [0xffd35c, 0xffffff, 0xff8f7a, 0x8fd6a4] }).setDepth(5200); e.explode(26); this.time.delayedCall(1300, () => e.destroy()); }

  update(time: number, dt: number): void {
    const d = Math.min(dt, 50);
    if (!this.input.activePointer.isDown && Math.abs(this.vel.x) + Math.abs(this.vel.y) > .2 && !this.busy) { this.look(this.cx + this.vel.x, this.cy + this.vel.y); const f = Math.pow(.994, d); this.vel.x *= f; this.vel.y *= f; }
    this.piperT -= d; if (this.piperT < 0) { this.piperT = 70000 + Math.random() * 60000; if (!this.busy && !this.placing && !root().querySelector('.veil,.story')) this.piperRun(); }
    for (const b of this.hens) {
      b.t -= d; const dx = b.tx - b.o.x, dy = b.ty - b.o.y, dist = Math.hypot(dx, dy);
      if (b.mode === 'walk' || b.mode === 'flee') {
        const v = (b.mode === 'flee' ? 290 : 52) * d / 1000; if (dist > 4) { b.o.x += dx / dist * Math.min(v, dist); b.o.y += dy / dist * Math.min(v, dist); if (Math.abs(dx) > 3) b.o.setFlipX(dx < 0); b.o.setAngle(Math.sin(time / (b.mode === 'flee' ? 45 : 110) + b.phase) * (b.mode === 'flee' ? 11 : 5)); } else if (b.mode === 'flee' && b.t > 0) this.goTo(b, true); else { b.mode = 'idle'; b.t = 600 + Math.random() * 1400; b.o.setAngle(0); }
      } else if (b.t <= 0) {
        const r = Math.random(); b.o.setAngle(0); if (r < .5) { b.mode = 'walk'; this.face(b, b.h.a); this.goTo(b); } else if (r < .8) { b.mode = 'peck'; this.face(b, b.h.b); b.o.setFlipX(!b.o.flipX && Math.random() < .5); b.t = 1600 + Math.random() * 1600; } else { b.mode = 'idle'; this.face(b, b.h.a); b.t = 900 + Math.random() * 1800; }
      } else if (b.mode === 'peck') b.o.setAngle(Math.sin(time / 90 + b.phase) * 4);
      b.o.setDepth(10 + b.o.y); b.sh.setPosition(b.o.x, b.o.y - 1);
    }
  }
}
