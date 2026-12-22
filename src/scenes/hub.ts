import Phaser from 'phaser';
import { achieve, bookPopup, button, clearUi, el, giftPopup, giftReady, goalImg, heartsPopup, img, pills, playStory, popup, refreshPills, root, notePopup, rectOf, setHud, shopPopup, settingsPopup, talk, type Look, tasksPopup, toast } from '../ui/ui';
import { H, bubble, bubbleTall, domToWorld, fitCamera, snowfall, tween, view, wait } from '../systems/view';
import { bump, dayNumber, flush, nestEggs, once, save, tickLives, today, EGG_MS, NEST_MAX } from '../systems/save';
import { sfx } from '../systems/audio';
import { CHICKEN_LINE, GATE, GOAT, HENS, LINES, OPEN_GATE, STORY } from '../data/story';
import { TASKS, WEAR_ART, openTasks, twinning, type Task } from '../data/tasks';
import { DECOR, LOWER, SHOP_HENS, SLOTS, slotOpen } from '../data/shop';
import { LEVELS, dailyLevel, harvestLevel, levelOpen } from '../data/levels';
import { FOLKS, INGS, TILE_ING, recipe, type Ing } from '../data/cafe';
import { add, canFill, collect, delivery, fillOrders, focus, pin, short, welcomeBack, yardMax, yardNow, type Order } from '../systems/cafe';
import { JOB_RECIPES, finishJob, owed } from '../systems/progress';
import { bagIcons, cafePopup, folk, gatherPopup, kitchenPopup } from '../ui/cafe';
import type { LevelDef } from '../match/engine';

const WW = 2100, WH = Math.round(2100 * 3100 / 2720), U = WW / 900; // map is laid out on a 900-wide sketch; the lower field (Chapter 2) starts at sketch y 649
const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
/** [x, y(feet), height] on the sketch */
const SPOT: Record<string, [number, number, number]> = {
  coop: [232, 196, 118], barn: [570, 186, 142], cook: [232, 408, 128], market: [640, 410, 122],
  drift: [300, 214, 50], snow: [512, 282, 66], tree: [400, 236, 96], fence: [337, 604, 66], arch: [436, 412, 88], nest: [172, 212, 24],
  gate: [337, 604, 66], road: [420, 706, 56], cafe: [282, 812, 150], goats: [618, 816, 112], mill: [262, 968, 172], stage: [642, 972, 118],
  cocoa: [520, 716, 62], deco: [515, 995, 72], mac: [232, 408, 128], invite: [642, 972, 118],
};
/** Where Chicken Town's customers queue up on the path to the café. */
const QUEUE: [number, number][] = [[446, 752], [452, 812], [446, 872], [452, 932]];
/** Name and how-to for each kind of puzzle that isn't match-3. */
export const MINI: Record<string, [string, string]> = {
  rush: ['Kitchen Rush', 'Chicken Town is hungry! Tap ingredients into the bowl to fill each order before they give up waiting.'],
  patrol: ['Piper Patrol', "Piper's digging up the lower field. Boop her on the nose when she pops up, and leave Ace and Sam alone."],
  spot: ['Spot the Difference', 'Somebody messed with the farm. Find all five differences before time runs out.'],
};
const night = (): boolean => { const h = new Date().getHours(); return h >= 20 || h < 6; };
/** Goes through every line before repeating one. */
const bags: Record<string, string[]> = {};
/** The counters along the top end here; no speech bubble may reach above it. */
const ROOF = 84;
const say = (who: string): string => { if (!bags[who]?.length) bags[who] = Phaser.Utils.Array.Shuffle([...LINES[who]]); return bags[who].pop()!; };
const ZONES: [number, number, number, number][] = [[330, 225, 530, 300], [160, 205, 330, 232], [480, 195, 660, 222], [170, 415, 350, 438], [560, 418, 700, 440]];
interface Hen { o: Phaser.GameObjects.Image; sh: Phaser.GameObjects.Image; h: typeof HENS[0]; size: number; mode: 'idle' | 'walk' | 'peck' | 'flee' | 'nap'; t: number; tx: number; ty: number; phase: number }

export class Hub extends Phaser.Scene {
  private hens: Hen[] = []; private busy = false; private objs: Record<string, Phaser.GameObjects.Image[]> = {}; private taps = 0; private samOut = false;
  private people: Phaser.GameObjects.Image[] = []; private nest: Phaser.GameObjects.Container | null = null; private vel = { x: 0, y: 0 }; private hudEls: { todo?: HTMLElement; play?: HTMLElement; ticket?: HTMLElement } = {}; private piperT = 0; private cue = 0; private decor: Record<string, Phaser.GameObjects.GameObject[]> = {}; private placing = false;
  private customers: Phaser.GameObjects.GameObject[] = []; private goat: Phaser.GameObjects.Image | null = null; private badges: Record<string, Phaser.GameObjects.Text> = {}; private parading = false; private lanaTaps = 0; private snowTaps = 0; private goatTaps = 0; private nye = 0; private acting = false;
  constructor() { super('Hub'); }
  create(data: { won?: number; open?: 'cafe' }): void {
    clearUi(); owed(); if (save.tasks.cafe !== undefined) welcomeBack(); this.acting = false; this.parading = false; this.hens = []; this.busy = false; this.objs = {}; this.taps = 0; this.samOut = false; this.people = []; this.nest = null; this.vel = { x: 0, y: 0 }; this.cue = 0; this.decor = {}; this.placing = false; this.rails = []; this.piperT = 18000 + Math.random() * 20000;
    fitCamera(this); this.add.image(0, 0, 'bg_farm').setOrigin(0).setDisplaySize(WW, WH);
    for (const b of ['coop', 'barn', 'cook', 'market']) this.building(b);
    if (save.tasks.drift === undefined) this.prop('drift', 'd_drift');
    if (save.tasks.finale !== undefined) { for (const b of ['cafe', 'goats', 'mill', 'stage']) this.building(b); if (save.tasks.road === undefined) this.prop('road', 'd_drift'); }
    this.customers = []; this.goat = null; this.badges = {}; if (save.tasks.goats !== undefined) this.drawGoat(); if (save.tasks.cafe !== undefined) fillOrders(); this.drawCustomers(); this.drawBadges(); this.time.addEvent({ delay: 4000, loop: true, callback: () => { this.drawBadges(); this.freshNest(); if (save.tasks.cafe !== undefined && Date.now() - save.hereAt > 60_000) { save.hereAt = Date.now(); flush(); } } }); this.time.addEvent({ delay: 1000, loop: true, callback: () => this.midnight() });
    for (const t of TASKS) if (t.pick && save.tasks[t.id] !== undefined) this.prop(t.id, t.pick[save.tasks[t.id]].art);
    this.drawFence();
    this.drawPeople(); this.drawNest(); HENS.slice(0, save.tasks.coop === undefined ? 3 : save.tasks.hunt === undefined ? 5 : 6).forEach((h, i) => this.hen(h, i)); if (save.tasks.hunt !== undefined) for (let i = 0; i < 3; i++) this.hen({ ...HENS[2], s: .55 }, i);
    for (const d of DECOR) if (save.decor[d.id] !== undefined) this.drawDecor(d.id); SHOP_HENS.forEach((h, i) => { if (save.hens[h.id]) this.adopt(h.id, i); });
    this.add.rectangle(0, 0, WW, WH, 0xffd9b0, .07).setOrigin(0).setDepth(3900); snowfall(this, 0, 0, WW, WH, 140);
    if (night()) this.add.rectangle(0, 0, WW, WH, 0x1b2a5c, .32).setOrigin(0).setDepth(3901).setBlendMode('MULTIPLY'); // easter egg: the farm gets dark after 8pm
    this.lanaTaps = 0; this.snowTaps = 0; this.goatTaps = 0; this.nye = 0;
    this.look(435 * U, 270 * U); this.pan(); this.hud();
    const re = () => { fitCamera(this); this.look(this.cx, this.cy); }, letGo = () => { this.dragged = 99; this.vel = { x: 0, y: 0 }; }; this.game.events.on('relayout', re); this.game.events.on('interrupted', letGo); this.events.once('shutdown', () => { this.game.events.off('relayout', re); this.game.events.off('interrupted', letGo); });
    void this.arrive(data?.won, data?.open);
  }

  // ---------- camera ----------
  private cx = 0; private cy = 0;
  private look(x: number, y: number): void { const w = view.W / 2, h = H / 2; this.cx = view.W >= WW ? WW / 2 : Phaser.Math.Clamp(x, w, WW - w); this.cy = Phaser.Math.Clamp(y, h, Math.max(h, this.floor() - h)); this.cameras.main.centerOn(this.cx, this.cy); if (view.W > WW) this.cameras.main.setZoom(view.S * view.W / WW); }
  /** The lower field only opens up once the gate does. */
  private floor(): number { return save.tasks.gate !== undefined ? WH : LOWER * U; }
  private async glide(x: number, y: number, ms = 600): Promise<void> { const o = { x: this.cx, y: this.cy }; await tween(this, { targets: o, x, y, duration: ms, ease: 'Sine.InOut', onUpdate: () => this.look(o.x, o.y) }); }
  /** Speech on the farm: slide the view over first if the words would land under the counters or side buttons. */
  private speak(x: number, y: number, text: string, ms = 1500): void {
    const hw = view.W / 2, top = this.cy - H / 2 + Math.max(175, ROOF + 10 + bubbleTall(this, text)) + view.safe.t, left = this.cx - hw + 290 + view.safe.l, right = this.cx + hw - 290 - view.safe.r, dy = Math.min(0, y - top), dx = x < left ? x - left : x > right ? x - right : 0; this.vel = { x: 0, y: 0 };
    if (!dx && !dy) { bubble(this, x, y, text, ms, 26, 330, ROOF); return; } void this.glide(this.cx + dx, this.cy + dy, 240).then(() => bubble(this, x, y, text, ms, 26, 330, ROOF));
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
      if (done && id === 'cafe') { sfx.tap(); return this.cafe(); }
      if (done && id === 'cook' && save.tasks.cafe !== undefined) { sfx.tap(); return kitchenPopup(); }
      if (done && (id === 'goats' || id === 'mill')) return this.collect(id === 'goats' ? 'dairy' : 'mill', o);
      if (done && id === 'stage') { sfx.tap(); this.speak(o.x, o.y - o.displayHeight, pick(["The dance floor's open!", 'Built to code. Ryan\'s code.', '*boots scoot*'])); return; }
      if (done && id === 'cook') { sfx.tap(); this.speak(o.x, o.y - o.displayHeight, pick(['Something smells amazing.', '*bubble bubble*', 'Is it pie time yet?'])); return; }
      if (done) { this.speak(o.x, o.y - o.displayHeight, id === 'coop' ? '*happy clucking*' : 'Nice barn!'); sfx.bawk(); return; }
      if (openTasks(save.tasks).some(t => t.id === id)) this.openTasks(); else this.speak(o.x, o.y - o.displayHeight, 'Not yet! Check your to-do list first.');
    });
  }
  private prop(id: string, key: string): void { const [x, y, h] = SPOT[id], o = this.stand(key, x, y, h); this.objs[id] = [o, o.getData('sh')]; this.tappable(o, () => { this.squish(o); sfx.tap(); if (openTasks(save.tasks).some(t => t.id === id)) return this.openTasks();
    if (id === 'snow' && ++this.snowTaps >= 5) { this.snowTaps = 0; this.poof(o.x, o.y - o.displayHeight * .8, 50); this.tweens.add({ targets: o, angle: { from: -8, to: 8 }, duration: 90, yoyo: true, repeat: 3, onComplete: () => o.setAngle(0) }); this.speak(o.x, o.y - o.displayHeight, 'BRRR! Okay, okay! I\'m awake! Who keeps poking me?', 2400); }
    else if (id === 'cocoa') { sfx.giggle(); this.speak(o.x, o.y - o.displayHeight, pick(["Lana's Hot Cocoa! Payment in hugs.", 'Extra marshmallows for Daddy?', '*slurrrp*']), 2000); }
    else if (id === 'deco') { this.stars(o.x, o.y - o.displayHeight); this.speak(o.x, o.y - o.displayHeight, pick(['Party time!', 'Happy New Year!', '*pop pop pop*']), 1600); } }); }
  /** One fence across the whole south side, with a gate on the path. The land past it is for later chapters. */
  private rails: Phaser.GameObjects.Image[] = []; private hint = 0;
  private drawFence(): void {
    this.rails.forEach(o => o.destroy()); this.rails = []; const done = save.tasks.fence !== undefined, [x, y, h] = SPOT.fence, rh = h * .58, d = 10 + y * U - 2;
    this.objs.fence?.forEach(o => o.destroy()); this.objs.gateL?.forEach(o => o.destroy());
    this.prop('fence', done ? 'd_gate1' : 'd_gate0'); const gate = this.objs.fence[0], half = gate.displayWidth / 2 / U;
    if (save.tasks.gate !== undefined) this.openGate(gate);
    for (const dir of [-1, 1]) for (let i = 0, at = x + dir * (half - 4); dir < 0 ? at > 0 : at < WW / U; i++) {
      const o = this.add.image(0, y * U, !done && i === 0 ? 'd_rail1' : 'd_rail0').setDepth(d).setOrigin(dir < 0 ? 1 : 0, .97); o.setScale(rh * U / o.height).setX(at * U); at += dir * o.displayWidth * .86 / U; this.rails.push(o);
      this.rails.push(this.add.image(o.x + dir * o.displayWidth / 2, y * U, 'fx_shadow').setDepth(1).setDisplaySize(o.displayWidth, 34));
    }
    gate.off('pointerup'); this.tappable(gate, () => {
      this.squish(gate); sfx.tap(); if (save.tasks.gate !== undefined) { this.speak(gate.x, gate.y - gate.displayHeight, pick(OPEN_GATE), 1800); return; } if (openTasks(save.tasks).some(t => t.id === 'gate')) { this.openTasks(); return; } if (save.tasks.fence === undefined) { if (openTasks(save.tasks).some(t => t.id === 'fence')) this.openTasks(); else this.speak(gate.x, gate.y - gate.displayHeight, pick(['Piper was here.', '*creeeak*']), 1800); return; }
      const [who, p0, text] = GATE[this.hint++ % GATE.length]; this.busy = true; void talk([[who, save.wear.ryan === 'ryancow' ? p0.replace('ryan', 'ryancow') : p0, text]], this.lookAt(() => [gate]), false).then(() => { this.busy = false; });
    });
  }
  /** The two gate doors swing back against their posts. */
  private openGate(gate: Phaser.GameObjects.Image): void {
    const w = gate.width, h = gate.height, s = gate.scaleX, x0 = gate.x - gate.displayWidth / 2, x1 = gate.x + gate.displayWidth / 2;
    const l = this.add.image(x0, gate.y, 'd_gate1').setOrigin(0, .97).setCrop(0, 0, w / 2, h).setScale(s * .38, s).setDepth(gate.depth);
    const rt = this.add.image(x1, gate.y, 'd_gate1').setOrigin(1, .97).setCrop(w / 2, 0, w / 2, h).setScale(s * .38, s).setDepth(gate.depth);
    gate.setAlpha(.001); this.objs.gateL = [l, rt];
  }
  private squish(o: Phaser.GameObjects.Image): void { if (o.getData('sq')) return; o.setData('sq', 1); const s = o.scaleX, v = o.scaleY; this.tweens.add({ targets: o, scaleX: s * 1.05, scaleY: v * .94, duration: 90, yoyo: true, ease: 'Sine.Out', onComplete: () => { o.setScale(s, v); o.setData('sq', 0); } }); }
  private smoke(x: number, y: number): void { this.add.particles(x, y, 'fx_dot', { lifespan: 3800, speedY: { min: -34, max: -22 }, speedX: { min: 4, max: 16 }, scale: { start: .25, end: 1.3 }, alpha: { start: .5, end: 0 }, frequency: 480, tint: 0xf4f0ff }).setDepth(3000); }
  private drawPeople(): void {
    this.people.forEach(o => { this.tweens.getTweensOf(o).forEach(t => { if (t.isInfinite) t.destroy(); }); /* only the endless ones: something may be waiting for the others */ (o.getData('sh') as Phaser.GameObjects.Image).destroy(); o.destroy(); }); this.people = [];
    const add = (k: string, x: number, y: number, h: number, who: string, snd: () => void) => {
      const o = this.stand(k, x, y, h); this.people.push(o); o.setData('who', who); this.tweens.add({ targets: o, scaleY: o.scaleY * 1.02, duration: 850 + Math.random() * 300, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
      this.tappable(o, cue => {
        if (who === 'ryan' && cue && Date.now() - cue < 20_000) return this.dance();
        if (who === 'lana' && ++this.lanaTaps >= 10) { this.lanaTaps = 0; return void this.parade(o); }
        const line = say(who); if (line === CHICKEN_LINE) this.cue = Date.now(); snd(); this.speak(o.x, o.y - o.displayHeight - 6, line, 2300);
      });
    };
    const w = save.wear;
    const pose = (id: string, fb: string) => WEAR_ART[id]?.[0] ?? fb;
    add(pose(w.ryan, 'ryan_0'), 318, 418, 70, 'ryan', sfx.tap); add(pose(w.vanessa, 'vanessa_3'), 352, 208, 68, 'vanessa', sfx.tap);
    add(pose(w.lana, 'lana_0'), 456, 284, 46, 'lana', sfx.giggle); if (twinning(w)) achieve('twins'); add('ace_5', 545, 442, 22, 'ace', sfx.woof); if (save.tasks.cook !== undefined) add('sam_5', 356, 440, 28, 'sam', sfx.woof);
  }
  /** Easter egg: tap Vanessa until she says "chicken, chicken, chicken", then tap Ryan. */
  private dance(): void { this.busy = true; this.cameras.main.fade(350, 39, 54, 79); this.time.delayedCall(380, () => this.scene.start('Dance')); }
  private nestShown = 0;
  /** The egg count climbs while she watches, too. */
  private freshNest(): void { if (save.tasks.coop !== undefined && nestEggs() !== this.nestShown) this.drawNest(); }
  private drawNest(): void {
    if (save.tasks.coop === undefined) return; if (this.nest) { this.tweens.killTweensOf(this.nest.list); this.nest.destroy(); }
    const n = this.nestShown = nestEggs(), [x, y, h] = SPOT.nest, o = this.add.image(0, 0, 'i_nest').setOrigin(.5, .9); o.setScale(h * U * 1.3 / o.height); const c = this.add.container(x * U, y * U, [o]).setDepth(10 + y * U); this.nest = c;
    if (!n) o.setTint(0xb9b0b8).setAlpha(.75);
    else { const tag = this.add.text(0, -h * U * 1.45, `${n}`, { fontFamily: 'Grandstander Variable', fontStyle: '800', fontSize: '30px', color: '#4a2230', backgroundColor: '#fff4da', padding: { x: 14, y: 5 }, resolution: view.S }).setOrigin(.5); c.add(tag); this.tweens.add({ targets: tag, y: tag.y - 8, duration: 600, yoyo: true, repeat: -1, ease: 'Sine.InOut' }); }
    this.tappable(o, () => {
      const k = nestEggs(); if (!k) { this.speak(c.x, c.y - 60, 'No eggs yet. Come back in a bit!'); return; }
      const kitchen = save.tasks.cafe !== undefined ? Math.min(3, k) : 0; if (kitchen) add('egg', kitchen); save.eggs += k - kitchen; save.nestAt = k >= NEST_MAX ? Date.now() : save.nestAt + k * EGG_MS; flush(); if (bump('eggs', k) >= 40) achieve('eggs');
      for (let i = 0; i < k; i++) { const e = this.add.image(c.x, c.y - 20, 't0').setScale(.28).setDepth(4500); this.tweens.add({ targets: e, x: c.x + (Math.random() - .5) * 170, y: c.y - 90 - Math.random() * 70, alpha: { from: 1, to: 0, delay: 350, duration: 300 }, delay: i * 50, duration: 600, ease: 'Back.Out', onComplete: () => e.destroy() }); }
      sfx.coin(); this.speak(c.x, c.y - 70, kitchen ? `+${k} eggs! ${kitchen} for the kitchen${k > kitchen ? `, ${k - kitchen} to sell` : ''}.` : save.tasks.market === undefined ? `+${k} eggs! (${save.eggs} saved up)` : `+${k} eggs! Sell them at the market.`, 2200); this.drawNest(); this.refreshHud();
    });
  }

  // ---------- farm shop ----------
  private shop(tab = 0): void {
    if (this.busy || this.placing || this.acting) return;
    shopPopup({ place: id => void this.place(id), hen: (id, fresh) => { if (fresh) this.adopt(id, 0, true); }, upgraded: id => { this.drawCustomers(); this.drawBadges(); this.refreshHud(); if (id === 'fish') { document.querySelector('.veil')?.remove(); this.busy = true; void playStory(STORY.fish).then(() => { this.busy = false; toast(recipe('crab').art, `New recipe: ${recipe('crab').name}`, 'Folks can order it now'); }); } } }, tab);
  }
  private drawDecor(id: string): Phaser.GameObjects.Image {
    this.decor[id]?.forEach(o => { this.tweens.killTweensOf(o); o.destroy(); }); const d = DECOR.find(q => q.id === id)!, [x, y] = SLOTS[save.decor[id]] ?? SLOTS[0], o = this.stand(d.art, x, y, d.h), all: Phaser.GameObjects.GameObject[] = [o, o.getData('sh')];
    if (id === 'lantern' || id === 'fire') { const w = o.displayWidth, g = this.add.image(o.x + (id === 'lantern' ? w * .2 : 0), o.y - o.displayHeight * (id === 'lantern' ? .55 : .5), 'fx_glow').setTint(0xffb54a).setBlendMode('ADD').setAlpha(.3).setDepth(o.depth + 1); g.setDisplaySize(w * 1.5, w * 1.5); this.tweens.add({ targets: g, alpha: .5, duration: id === 'fire' ? 260 : 1100, yoyo: true, repeat: -1, ease: 'Sine.InOut' }); all.push(g); }
    this.decor[id] = all; this.tappable(o, () => { this.squish(o); sfx.tap(); if (id === 'statue') return notePopup(); if (this.act(id, o)) return; this.speak(o.x, o.y - o.displayHeight, pick(d.says), 2000); }); return o;
  }
  /** Every free spot glows. Tapping one moves the decoration there, as often as she likes, until Done. */
  private async place(id: string): Promise<void> {
    if (this.busy || this.placing) return; this.placing = true; this.vel = { x: 0, y: 0 }; const hud = document.querySelector<HTMLElement>('.hud'); if (hud) hud.style.display = 'none';
    let rings: Phaser.GameObjects.GameObject[] = []; const d = DECOR.find(q => q.id === id)!;
    const show = () => {
      rings.forEach(r => { this.tweens.killTweensOf(r); r.destroy(); }); rings = []; const used = Object.values(save.decor);
      SLOTS.forEach(([x, y], i) => { if (used.includes(i) || !slotOpen(i, save.tasks.gate !== undefined)) return; const r = this.add.ellipse(x * U, y * U, 120, 52, 0xffd35c, .55).setStrokeStyle(6, 0xffffff).setDepth(4600); this.tweens.add({ targets: r, scale: 1.14, duration: 620, yoyo: true, repeat: -1, ease: 'Sine.InOut' }); r.setData('slot', i);
        r.setInteractive(new Phaser.Geom.Rectangle(-30, -50, 180, 152), Phaser.Geom.Rectangle.Contains).on('pointerup', () => { if (this.dragged > 12) return; save.decor[id] = i; flush(); this.land(this.drawDecor(id)); show(); }); rings.push(r); });
    };
    const o = this.objsAt(id) ?? this.drawDecor(id), bar = el('div', 'placing', el('span', '', `Tap a glowing spot to move the ${d.name}`), button('btn gold', () => { bar.remove(); rings.forEach(r => { this.tweens.killTweensOf(r); r.destroy(); }); this.placing = false; if (hud) hud.style.display = ''; if (id === 'statue' && once('note')) notePopup(); }, 'Done')); (bar.lastChild as HTMLElement).dataset.id = 'placed'; root().append(bar);
    show(); await this.glide(o.x, o.y - o.displayHeight / 2, 500); this.land(o);
  }
  private objsAt(id: string): Phaser.GameObjects.Image | undefined { return this.decor[id]?.[0] as Phaser.GameObjects.Image | undefined; }
  private land(o: Phaser.GameObjects.Image): void { if (!o.active) return; const s = DECOR.find(d => d.art === o.texture.key)!.h * U / o.height; this.tweens.killTweensOf(o); o.setData('sq', 0).setScale(s * 1.1, s * .55); sfx.make(); this.stars(o.x, o.y - o.displayHeight / 2); this.tweens.add({ targets: o, scaleX: s, scaleY: s, duration: 600, ease: 'Elastic.Out' }); }
  private adopt(id: string, i: number, hello = false): void {
    const h = SHOP_HENS.find(q => q.id === id)!; this.hen({ name: id, a: h.a, b: h.b, s: h.s }, i + 1); if (!hello) return;
    const b = this.hens[this.hens.length - 1]; b.o.setPosition(this.cx, Phaser.Math.Clamp(this.cy + 40, 200 * U, 440 * U)); b.tx = b.o.x; b.ty = b.o.y; b.t = 3500; b.mode = 'idle'; this.stars(b.o.x, b.o.y - 40); sfx.bawk();
    const n = save.hens[id], joke: Record<string, string> = { piper: `Hi! I'm Piper! ...Not THAT Piper. I don't steal letters.`, ryan: "Hi! I'm Ryan! I also make a crunchy mac and cheese.", vanessa: "Hi! I'm Vanessa! I'm in charge now. Bawk.", lana: "Hi! I'm Lana! I'm just a little chicken!" };
    this.speak(b.o.x, b.o.y - b.size - 4, joke[n.trim().toLowerCase()] ?? `Hi! I'm ${n}!`, 2800);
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
    const ticket = button('ticket', () => this.cafe()); ticket.dataset.id = 'ticket'; const todo = button('todo', () => this.openTasks()), play = button('btn gold play', () => this.startLevel()); todo.dataset.id = 'tasks'; play.dataset.id = 'play'; this.hudEls = { todo, play, ticket };
    setHud(pills(), el('div', 'side l', side('i_book', 'book', () => { if (!this.busy) bookPopup(() => this.drawPeople()); }), side('i_gift', 'gift', () => { if (!this.busy) giftPopup(); }, giftReady() ? '1' : undefined), save.tasks.coop !== undefined && side('s_sign', 'shop', () => this.shop(), save.seen.shop ? undefined : '!')), el('div', 'side r', gear, save.tasks.cafe !== undefined && side('f_ticket', 'cafe', () => this.cafe(), this.readyCount() ? String(this.readyCount()) : undefined), save.tasks.cafe !== undefined && side('f_pot', 'kitchen', () => { if (!this.busy) kitchenPopup(() => { this.drawCustomers(); this.refreshHud(); }); })), el('div', 'corner l', save.tasks.cafe !== undefined && ticket, todo), el('div', 'corner r', play)); this.refreshHud();
  }
  private refreshHud(): void {
    const { todo, play } = this.hudEls, open = openTasks(save.tasks), can = open.filter(t => t.cost <= save.stars).length, next = open.find(t => t.cost <= save.stars) ?? open[0];
    todo?.replaceChildren(img(next?.icon ?? 'i_tasks'), el('span', '', next?.title ?? "All done! See what's next"), ...(can ? [el('span', 'dot', String(can))] : []));
    const o = save.tasks.cafe !== undefined ? focus() : undefined, tk = this.hudEls.ticket; if (tk) { tk.style.display = o ? '' : 'none'; if (o) { const go = save.orders.some(canFill), who = go ? save.orders.find(canFill)! : o; tk.classList.toggle('go', go); tk.setAttribute('aria-label', `Café: ${folk(who).name}`); tk.replaceChildren(img(folk(who).art), img(recipe(who.dishes[0]).art), ...(go ? [el('span', '', 'Ready to serve!')] : bagIcons(short(who), 'chip miss', '').slice(0, 4))); } }
    const ready = this.readyCount(), dot = document.querySelector('[data-id=cafe]'); if (dot) { dot.querySelector('.dot')?.remove(); if (ready) dot.append(el('span', 'dot', String(ready))); }
    const l = this.level(); if (play) { play.className = `btn gold play ${l?.hard ? 'hard' : ''}`; const field = !l && save.puzzleDay === today() && save.tasks.cafe !== undefined; play.replaceChildren(l ? `Level ${l.id}` : field ? 'Harvest' : 'Daily Scramble', el('small', '', l ? (l.mini ? MINI[l.mini.kind][0] : l.hard ? 'Hard!' : 'Play') : field ? 'Fill the pantry' : save.puzzleDay === today() ? 'Done for today' : 'New today')); } refreshPills();
  }
  private readyCount(): number { return save.tasks.cafe === undefined ? 0 : save.orders.filter(canFill).length; }
  /** The next story level, if its chapter is open. Otherwise it's the Daily Scramble. */
  private level(): LevelDef | undefined { const l = LEVELS[save.level - 1]; return levelOpen(l, save.tasks.finale !== undefined) ? l : undefined; }
  private openTasks(): void { if (this.busy) return; tasksPopup((t, i) => void this.doTask(t, i), () => this.startLevel()); }
  startLevel(): void {
    if (this.busy) return; tickLives(); const story = this.level(), daily = !story, l: LevelDef = story ?? dailyLevel(dayNumber());
    if (daily && save.puzzleDay === today() && save.tasks.cafe !== undefined) { const o = focus(); if (o && !canFill(o)) this.gather(o); else this.harvest(o); return; }
    if (daily && save.puzzleDay === today()) { popup('Daily Scramble', {}, img('lana_2', 'hero'), el('p', '', 'You already finished today\'s puzzle. Come back tomorrow for a new one!')); return; }
    if (!save.lives) return heartsPopup(() => this.startLevel());
    const o = save.tasks.cafe !== undefined ? focus() : undefined, box = o ? delivery(o) : {}, bring = Object.keys(box).length ? el('div', 'row', el('span', '', o && Object.keys(short(o)).length ? `Also brings, for ${folk(o).name}:` : 'Also brings:'), ...bagIcons(box, 'chip ok')) : null;
    if (l.mini) { const [name, how] = MINI[l.mini.kind], gift = Object.entries(l.mini.gift);
      const p = popup(`Level ${l.id}: ${name}`, {}, el('p', '', how), el('div', 'row', el('div', 'goal', img('i_star'), '+1'), ...gift.map(([i, n]) => el('div', 'goal', img(INGS[i as Ing].art), `+${n}`))), bring, (() => { const b = button('btn gold', () => { p.close(); this.scene.start(l.mini!.kind === 'rush' ? 'Rush' : l.mini!.kind === 'patrol' ? 'Patrol' : 'Spot', { level: l }); }, 'Play'); b.dataset.id = 'go'; return b; })()); return; }
    const streak = Math.min(3, save.streak), boosts = ['p_rocket', 'p_bomb', 'p_rainbow'].slice(0, streak);
    const p = popup(daily ? 'Daily Scramble' : `Level ${l.id}${l.hard ? ': it\'s a hard one!' : ''}`, {}, el('div', 'row', ...l.goals.map(g => el('div', 'goal', goalImg(g), String(g.n)))), el('p', '', `${l.moves} moves`),
      boosts.length ? el('div', 'row', ...boosts.map(b => { const i = img(b); i.style.height = '3rem'; return i; }), el('span', '', `You're on a roll! You get ${streak > 1 ? 'these' : 'this'} for free.`)) : el('p', '', "Win a few in a row and you'll start with free power-ups."), bring, (() => { const b = button('btn gold', () => { p.close(); this.scene.start('Match', { level: l, daily }); }, 'Play'); b.dataset.id = 'go'; return b; })());
  }

  // ---------- story beats ----------
  /** Points a story line at things standing on the farm, so nothing gets drawn over them. */
  private lookAt(what: () => (Phaser.GameObjects.Image | undefined)[]): Look {
    return () => { const c = this.cameras.main, on = what().filter((o): o is Phaser.GameObjects.Image => !!o?.active); if (!on.length) return null; c.preRender(); const k = c.zoom / view.dpr, b = on.map(o => o.getBounds());
      return { left: Math.max(0, (Math.min(...b.map(q => q.x)) - c.worldView.x) * k), top: Math.max(0, (Math.min(...b.map(q => q.y)) - c.worldView.y) * k), right: Math.min(innerWidth, (Math.max(...b.map(q => q.right)) - c.worldView.x) * k), bottom: Math.min(innerHeight, (Math.max(...b.map(q => q.bottom)) - c.worldView.y) * k) }; };
  }
  /** What a finished job is showing off. */
  private jobArt(id: string): (Phaser.GameObjects.Image | undefined)[] { return id === 'gate' ? [this.objs.gateL?.[0], this.objs.gateL?.[1]] : id === 'mac' ? [this.objs.cook?.[0]] : [this.objs[id]?.[0]]; }
  private async arrive(won?: number, open?: 'cafe'): Promise<void> {
    if (won) { this.busy = true; await wait(this, 350); const t = document.querySelector('[data-pill=stars]'); if (t) { const to = domToWorld(this, t), s = this.add.image(this.cx, this.cy, 'i_star').setDepth(6000).setScale(0); await tween(this, { targets: s, scale: 1, angle: 360, duration: 420, ease: 'Back.Out' }); await tween(this, { targets: s, x: to.x, y: to.y, scale: .3, duration: 480, ease: 'Cubic.In' }); s.destroy(); sfx.star(); } this.busy = false; this.refreshHud(); }
    if (once('welcome')) { this.busy = true; await talk([['vanessa', 'vanessa_3', "First job: let's dig out the path to the coop. Every job takes stars, and you earn those by winning puzzles."], ['ryan', 'ryan_3', "Hit the big yellow button down on the right. I'll hold the shovel and cheer."]], line => rectOf(line ? '[data-id=play]' : '[data-id=tasks]')(line)); this.busy = false; }
    else if (save.level === 2 && save.tasks.drift === undefined && once('firstStar')) { this.busy = true; await talk([['vanessa', 'vanessa_2', "You got a star! Open the to-do list down on the left and let's put it to work."]], rectOf('[data-id=tasks]')); this.busy = false; }
    else if (save.tasks.finale !== undefined && !save.seen.ch2) await this.chapter2();
    else if (save.tasks.invite !== undefined && save.tasks.finale2 === undefined) { this.busy = true; await playStory(STORY.invite); this.busy = false; await this.finale2(); } // she closed the game during the party
    else if (open === 'cafe') this.cafe();
    else if (giftReady() && save.level > 1 && !won) giftPopup();
    if (openTasks(save.tasks).length === 0 && save.tasks.finale === undefined) await this.finale();
  }
  /** Chapter 2 opens the moment Chapter 1 is done, including for a farm that finished it before this update. */
  private async chapter2(): Promise<void> {
    if (save.seen.ch2) return; save.seen.ch2 = 1; flush(); this.busy = true; await playStory(STORY.ch2); this.busy = false; this.refreshHud();
    toast('d_gate1', 'Chapter 2: Chicken Town', 'New jobs are on your to-do list'); if (this.level()) this.time.delayedCall(2800, () => toast('i_star', `Level ${this.level()!.id} is ready`, 'Some new kinds of puzzles are coming up'));
  }
  private async finale2(): Promise<void> {
    if (save.tasks.finale2 !== undefined) return; this.busy = true; save.tasks.finale2 = 0; save.scraps = 2; save.coins += 300; save.gold++; flush(); refreshPills(); this.busy = false; this.refreshHud(); sfx.win();
    const p = popup('Happy New Year!', {}, el('div', 'row', img('vsparkle_0', 'hero'), img('i_scrap', 'hero'), img('lsparkle_0', 'hero')), el('p', '', "Chapter 2 complete! You got the second piece of the letter, a golden egg, 300 coins, and matching party sparkles for Vanessa and Lana. Ryan got a bow tie. The road keeps going, and so does the story..."), button('btn gold', () => p.close(), 'Bawk bawk!'));
    this.fireworks(14);
  }
  private fireworks(n: number): void { for (let i = 0; i < n; i++) this.time.delayedCall(i * 260, () => { const x = this.cx + (Math.random() - .5) * view.W * .8, y = this.cy - H * .25 + (Math.random() - .5) * H * .3; const e = this.add.particles(x, y, 'fx_spark', { lifespan: 1100, speed: { min: 140, max: 380 }, gravityY: 120, scale: { start: .7, end: 0 }, emitting: false, tint: [pick([0xffd35c, 0xff6f91, 0x8fd6ff, 0x9dffb0])] }).setDepth(5300); e.explode(34); sfx.make(); this.time.delayedCall(1300, () => e.destroy()); }); }
  private async doTask(t: Task, choice: number): Promise<void> {
    if (this.busy || save.tasks[t.id] !== undefined || save.stars < t.cost) return;
    this.busy = true;
    if (t.scene) { await playStory(t.id === 'party' ? STORY.party : STORY.hunt); this.scene.start(t.scene, { set: t.id === 'party' ? 'party' : 'chicks' }); return; } // charged only once the scene is finished
    if (!finishJob(t, choice)) { this.busy = false; return; } refreshPills();
    const [x, y, h] = SPOT[t.id]; await this.glide(x * U, (y - h / 2) * U); await wait(this, 150);
    const old = this.objs[t.id]; sfx.build(); this.poof(x * U, (y - h * .3) * U, h * U * .6); if (old) this.tweens.add({ targets: old[0], angle: { from: -2, to: 2 }, duration: 60, yoyo: true, repeat: 5 }); await wait(this, 620); sfx.build(); this.poof(x * U, (y - h * .45) * U, h * U * .8); await wait(this, 160); old?.forEach(o => o.destroy()); delete this.objs[t.id];
    if (t.id === 'fence' || t.id === 'gate') this.drawFence(); else if (t.pick) this.prop(t.id, t.pick[choice].art); else if (!['drift', 'road', 'mac', 'invite'].includes(t.id)) this.building(t.id);
    if (t.id === 'coop') this.hud(); const now = this.objs[t.id]?.[0]; if (now) { const s = now.scaleX; now.setScale(s * 1.1, s * .5); sfx.star(); await tween(this, { targets: now, scaleX: s, scaleY: s, duration: 700, ease: 'Elastic.Out' }); } this.stars(x * U, (y - h / 2) * U);
    if (t.id === 'goats') this.drawGoat();
    this.drawBadges(); if (t.id === 'coop') { this.drawNest(); HENS.slice(3, 5).forEach((q, i) => this.hen(q, i + 1)); }
    await wait(this, 500); await playStory(STORY[t.id], { look: this.lookAt(() => this.jobArt(t.id)) }); this.drawPeople();
    if (t.id === 'gate') { await this.glide(450 * U, 800 * U, 1500); } if (t.id === 'cafe') { this.hud(); this.drawCustomers(); await this.glide(QUEUE[1][0] * U, QUEUE[1][1] * U, 700); }
    const outfit: Record<string, [string, string]> = { cafe: ['vapron_0', 'Matching aprons for Vanessa and Lana'], cocoa: ['lpjs_0', 'Matching cozy jammies'], mac: ['rcook_0', '"Famous" Chef apron for Ryan'] };
    if (outfit[t.id]) toast(outfit[t.id][0], `New outfit: ${outfit[t.id][1]}`, 'Memory book, Outfits');
    const dish = t.ch === 2 && JOB_RECIPES[t.id]?.[0]; if (dish) toast(recipe(dish).art, `New recipe: ${recipe(dish).name}`, 'Folks can order it now');
    if (t.id === 'invite') { this.busy = false; return this.finale2(); } if (t.id === 'coop') toast('s_sign', 'The farm shop is open!', 'Tap the hen sign on the left'); if (t.id === 'cook') toast('i_pie', 'Your first recipe!', "It's in your memory book"); if (t.id === 'barn') toast('ryancow_0', 'New outfit: Howdy Hat', 'Memory book, Outfits'); if (t.id === 'tree') toast('lanaout_2', 'New outfit: Pink Bow', 'Memory book, Outfits'); if (t.id === 'market') toast('lanaout_0', 'New outfit: Farm Boss', 'Memory book, Outfits');
    this.busy = false; this.refreshHud(); if (t.id === 'cafe') { this.cafe(); return; } if (save.tasks.finale === undefined && !openTasks(save.tasks).length) await this.finale();
  }
  private async finale(): Promise<void> {
    if (save.tasks.finale !== undefined || TASKS.some(t => (t.ch ?? 1) === 1 && save.tasks[t.id] === undefined)) return; this.busy = true; await wait(this, 500); await playStory(STORY.finale); save.tasks.finale = 0; save.scraps = 1; save.coins += 200; save.gold++; flush(); this.busy = false; this.refreshHud(); sfx.win();
    const p = popup('Chapter 1 complete!', { close: () => void this.chapter2() }, img('i_scrap', 'hero'), el('p', '', "You found the first piece of the letter, plus a golden egg and 200 coins! And that gate isn't staying shut forever..."), button('btn gold', () => { p.close(); void this.chapter2(); }, 'On to Chapter 2!'));
    for (let i = 0; i < 8; i++) this.time.delayedCall(i * 220, () => this.stars(this.cx + (Math.random() - .5) * 900, this.cy + (Math.random() - .5) * 420));
  }
  // ---------- Chapter 2: café, goat pen, mill ----------
  private cafe(): void {
    if (this.busy || this.placing || this.acting) return;
    cafePopup({ changed: () => { this.drawCustomers(); this.refreshHud(); }, gather: o => this.gather(o), kitchen: () => kitchenPopup(() => { this.drawCustomers(); this.refreshHud(); }) });
  }
  /** Everything that helps with one order, in one place. */
  private gather(o: Order): void {
    pin(o); this.refreshHud(); const l = this.level(); gatherPopup(o, { harvest: () => this.harvest(o), level: l && { name: `Level ${l.id}`, go: () => this.startLevel() }, market: () => this.shop(1) });
  }
  private harvest(o?: Order): void {
    tickLives(); if (!save.lives) return heartsPopup(() => this.harvest(o)); if (o) pin(o);
    const crops = (Object.entries(o ? short(o) : {}) as [Ing, number][]).filter(([i]) => TILE_ING.includes(i)).sort((a, b) => b[1] - a[1]).map(([i]) => i); this.scene.start('Match', { level: harvestLevel(crops, bump('harvests')), daily: false, harvest: true });
  }
  /** Whoever is waiting stands in line on the path, holding up what they want. */
  private drawCustomers(): void {
    this.customers.forEach(o => { this.tweens.killTweensOf(o); o.destroy(); }); this.customers = []; if (save.tasks.cafe === undefined) return;
    save.orders.slice(0, QUEUE.length).forEach((o, i) => {
      const f = FOLKS.find(q => q.id === o.who); if (!f) return; const [x, y] = QUEUE[i], c = this.stand(f.art, x, y, o.who === 'peeps' ? 30 : 42); c.setFlipX(i % 2 === 1);
      const tk = this.add.image(c.x + c.displayWidth / 2 + 52, c.y - c.displayHeight * .62, recipe(o.dishes[0]).art).setDepth(c.depth + 1); tk.setScale(54 / tk.height); const bg = this.add.circle(tk.x, tk.y, 38, canFill(o) ? 0xffe6a3 : 0xffffff, .95).setStrokeStyle(4, canFill(o) ? 0xd58a17 : 0xb3322d).setDepth(c.depth + .5);
      this.tweens.add({ targets: [tk, bg], y: '-=8', duration: 700 + i * 90, yoyo: true, repeat: -1, ease: 'Sine.InOut' }); this.customers.push(c, c.getData('sh'), tk, bg);
      this.tappable(c, () => { sfx.bawk(); this.squish(c); this.cafe(); });
    });
  }
  private drawGoat(): void {
    this.goat?.destroy(); const g = this.stand('goat0', 560, 838, 40); g.setDepth(10 + 838 * U); this.goat = g; let home = g.x;
    this.time.addEvent({ delay: 3800, loop: true, callback: () => { if (!g.active || this.goatTaps < 0) return; const to = Phaser.Math.Clamp(home + Phaser.Math.Between(-140, 140), 500 * U, 760 * U); g.setFlipX(to < g.x); this.tweens.add({ targets: [g, g.getData('sh')], x: to, duration: 1600, ease: 'Sine.InOut' }); } });
    this.tappable(g, () => { this.squish(g); sfx.tap(); const n = ++this.goatTaps, mitten = n % 4 === 0; g.setTexture(mitten ? 'goat1' : 'goat0'); g.setScale(40 * U / g.height); if (mitten) this.time.delayedCall(2600, () => { if (g.active) { g.setTexture('goat0'); g.setScale(40 * U / g.height); } }); this.speak(g.x, g.y - g.displayHeight, mitten ? "*munch* (That was Ryan's other mitten.)" : pick(GOAT), 1800); home = g.x; });
  }
  /** Little counters over the nest-like buildings, like the egg count. */
  private drawBadges(): void {
    for (const [id, kind] of [['goats', 'dairy'], ['mill', 'mill']] as const) {
      const n = save.tasks[id] === undefined || save.tasks.finale === undefined ? 0 : yardNow(kind), text = !n ? '' : n >= yardMax(kind) ? 'Full!' : String(n); if ((this.badges[id]?.text ?? '') === text) continue;
      this.badges[id]?.destroy(); delete this.badges[id]; if (!n) continue; const [x, y, h] = SPOT[id];
      const t = this.add.text(x * U, (y - h - 8) * U, text, { fontFamily: 'Grandstander Variable', fontStyle: '800', fontSize: '30px', color: '#4a2230', backgroundColor: '#fff4da', padding: { x: 14, y: 5 }, resolution: view.S }).setOrigin(.5).setDepth(4400); this.badges[id] = t;
    }
  }
  private collect(kind: 'dairy' | 'mill', o: Phaser.GameObjects.Image): void {
    const got = collect(kind), list = Object.entries(got); if (!list.length) { sfx.tap(); this.speak(o.x, o.y - o.displayHeight, kind === 'dairy' ? "Gertrude's busy chewing. Come back in a bit!" : 'Still grinding. Come back in a bit!', 1800); return; }
    (kind === 'dairy' ? sfx.bawk : sfx.coin)(); list.forEach(([i, n], k) => { const e = this.add.image(o.x, o.y - o.displayHeight / 2, INGS[i as Ing].art).setDepth(4500); e.setScale(70 / e.height); this.tweens.add({ targets: e, x: o.x + (k - 1) * 110, y: o.y - o.displayHeight - 60, duration: 500, delay: k * 80, ease: 'Back.Out', onComplete: () => this.tweens.add({ targets: e, alpha: 0, y: e.y - 40, delay: 500, duration: 300, onComplete: () => e.destroy() }) }); });
    this.speak(o.x, o.y - o.displayHeight - 20, list.map(([i, n]) => `+${n} ${INGS[i as Ing].name.toLowerCase()}`).join(', '), 2200); this.drawBadges(); this.drawCustomers(); this.refreshHud();
  }

  // ---------- easter eggs and decorations that do things ----------
  /** On the real New Year's Eve, the farm counts down to midnight with her. */
  private midnight(): void {
    const d = new Date(), s = d.getSeconds();
    if (d.getMonth() === 11 && d.getDate() === 31 && d.getHours() === 23 && d.getMinutes() === 59 && s >= 50) { bubble(this, this.cx, this.cy - 60, `${60 - s}!`, 900, 60).setDepth(5500); return; }
    if (d.getMonth() === 0 && d.getDate() === 1 && d.getHours() === 0 && d.getMinutes() < 15 && Date.now() - this.nye > 25_000) { const first = !this.nye; this.nye = Date.now(); this.fireworks(10); if (first) { sfx.win(); bubble(this, this.cx, this.cy - 60, 'HAPPY NEW YEAR! Bawk bawk!', 3000, 52).setDepth(5500); } }
  }
  private person(who: string): Phaser.GameObjects.Image | undefined { return this.people.find(o => o.getData('who') === who); }
  private hop(o: Phaser.GameObjects.Image, ms = 2200): void { this.tweens.add({ targets: o, y: o.y - 14, duration: 180, yoyo: true, repeat: Math.floor(ms / 360) }); }
  /** Tap Lana ten times and every chicken on the farm falls in line behind her. */
  private async parade(lana: Phaser.GameObjects.Image): Promise<void> {
    if (this.acting) return; this.acting = true; sfx.giggle(); this.speak(lana.x, lana.y - lana.displayHeight - 6, 'BAWK! Follow me, everybody!', 2200); achieve('parade');
    const line = this.hens.slice(0, 9); line.forEach((b, i) => { b.mode = 'walk'; b.t = 9000; b.tx = lana.x - (i + 1) * 70; b.ty = lana.y + 10; });
    this.parading = true; await wait(this, 2600); const x0 = lana.x; this.hop(lana, 4000); line.forEach(b => this.face(b, b.h.a));
    await tween(this, { targets: lana, x: x0 + 360, duration: 4000, ease: 'Sine.InOut', onUpdate: () => line.forEach((b, i) => { b.mode = 'walk'; b.tx = lana.x - (i + 1) * 70; b.ty = lana.y + 10 + Math.sin(i) * 10; }) });
    sfx.bawk(); bubble(this, lana.x, lana.y - 140, '*proud little chicken noises*', 1800); await tween(this, { targets: lana, x: x0, duration: 1800, ease: 'Sine.InOut' }); line.forEach(b => { b.mode = 'idle'; b.t = 600; }); this.parading = false; this.acting = false;
  }
  /** Some decorations get the family doing things. Returns true when it handled the tap. */
  private act(id: string, o: Phaser.GameObjects.Image): boolean {
    if (this.acting) return true; const top = o.y - o.displayHeight, done = (ms: number) => { this.acting = true; this.time.delayedCall(ms, () => { this.acting = false; }); };
    const guest = (key: string, x: number, y: number, h: number) => { const g = this.add.image(x, y, key).setOrigin(.5, .97).setDepth(o.depth + 2); g.setScale(h * U / g.height); return g; };
    switch (id) {
      case 'swing': { done(3200); const l = guest(WEAR_ART[save.wear.lana]?.[1] ?? 'lana_2', o.x - o.displayWidth * .18, o.y - o.displayHeight * .18, 30); l.setOrigin(.5, 1.6); sfx.giggle(); this.speak(o.x, top, 'Wheeeee! Higher!', 2400); this.tweens.add({ targets: l, angle: { from: -16, to: 16 }, duration: 520, yoyo: true, repeat: 2, ease: 'Sine.InOut', onComplete: () => l.destroy() }); return true; }
      case 'fire': { done(2400); const e = this.add.particles(o.x, o.y - o.displayHeight * .4, 'fx_spark', { lifespan: 700, speedY: { min: -300, max: -140 }, speedX: { min: -70, max: 70 }, scale: { start: .7, end: 0 }, emitting: false, tint: [0xffb54a, 0xff6a2a, 0xffe08a] }).setDepth(o.depth + 3); e.explode(30); this.time.delayedCall(900, () => e.destroy()); this.speak(o.x, top, 'Ryan: "Perfectly golden. Okay. It\'s on fire."', 2600); return true; }
      case 'bench': { done(1800); for (let i = 0; i < 3; i++) { const h = this.add.image(o.x + (i - 1) * 30, top, 'i_heart').setDepth(5000).setScale(.2); this.tweens.add({ targets: h, y: top - 160 - i * 30, alpha: { from: 1, to: 0 }, scale: .32, duration: 1600, delay: i * 200, ease: 'Sine.Out', onComplete: () => h.destroy() }); } this.speak(o.x, top - 40, 'Room for two. Or three.', 1800); return true; }
      case 'hay': { done(2600); sfx.woof(); const a = guest('ace_1', o.x - 220, o.y, 24); this.tweens.add({ targets: a, x: o.x, duration: 700, ease: 'Sine.In' }); this.tweens.add({ targets: a, y: a.y - 90, duration: 350, yoyo: true, ease: 'Sine.Out', onComplete: () => { a.destroy(); this.poof(o.x, o.y - o.displayHeight / 2, 60); sfx.make(); this.speak(o.x, top, '*WOOF!* (Best. Pile. Ever.)', 1800); } }); return true; }
      case 'sled': { done(4200); sfx.giggle(); const v = guest(WEAR_ART[save.wear.vanessa]?.[0] ?? 'vanessa_3', o.x - 10, o.y - 6, 50), l = guest(WEAR_ART[save.wear.lana]?.[1] ?? 'lana_2', o.x + 26, o.y - 4, 30), x0 = o.x; this.speak(o.x, top - 110, 'Wheeeee!', 1600);
        this.tweens.add({ targets: [o, v, l], x: '+=320', duration: 1500, ease: 'Quad.In', yoyo: true, hold: 500, onUpdate: () => (o.getData('sh') as Phaser.GameObjects.Image).setX(o.x), onComplete: () => { v.destroy(); l.destroy(); o.setX(x0); } }); return true; }
      case 'doghouse': { done(2600); const piper = Math.random() < .25, d = guest(piper ? 'piper_0' : 'sam_5', o.x + o.displayWidth * .45, o.y + 4, 24); sfx[piper ? 'bark' : 'woof'](); this.speak(o.x, top, piper ? "Piper: \"This is MY house now.\"" : 'Sam: "Zzzzz..."', 2200); this.time.delayedCall(2500, () => d.destroy()); return true; }
      case 'fort': { const ryan = this.person('ryan'); if (!ryan) return false; done(2000); const b = this.add.image(o.x, top, 'fx_dot').setTint(0xffffff).setScale(1.4).setDepth(5000), c = { t: 0 }, x0 = b.x, y0 = b.y, x1 = ryan.x, y1 = ryan.y - ryan.displayHeight * .8;
        this.tweens.add({ targets: c, t: 1, duration: 700, onUpdate: () => { b.setPosition(x0 + (x1 - x0) * c.t, y0 + (y1 - y0) * c.t - Math.sin(c.t * Math.PI) * 160); }, onComplete: () => { b.destroy(); this.poof(x1, y1, 40); sfx.tap(); this.squish(ryan); this.speak(ryan.x, ryan.y - ryan.displayHeight, 'HEY! Who threw that?!', 1800); this.speak(o.x, top, '*giggle*', 1200); } }); return true; }
      case 'feeder': { done(2600); for (let i = 0; i < 2; i++) { const bird = this.add.ellipse(o.x - 300 + i * 600, top - 120, 22, 16, 0xc8202a).setDepth(5000); this.tweens.add({ targets: bird, x: o.x + (i ? 20 : -20), y: top + 20, duration: 900, ease: 'Sine.Out' }); this.tweens.add({ targets: bird, scaleY: .6, duration: 90, yoyo: true, repeat: 9 }); this.time.delayedCall(2400, () => bird.destroy()); } this.speak(o.x, top - 30, 'Two little cardinals! *tweet tweet*', 2200); return true; }
      case 'scope': { done(3600); const sky = this.add.rectangle(this.cx, this.cy, view.W + 40, H + 40, 0x0d1633, 0).setDepth(5400); this.tweens.add({ targets: sky, fillAlpha: .82, duration: 400, yoyo: true, hold: 2400, onComplete: () => sky.destroy() });
        for (let i = 0; i < 22; i++) { const t = i / 22 * Math.PI * 2, x = 16 * Math.sin(t) ** 3, y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)); const st = this.add.image(this.cx + x * 14, this.cy - 40 + y * 14, 'fx_spark').setDepth(5401).setScale(0).setTint(0xfff1b0); this.tweens.add({ targets: st, scale: .45, duration: 300, delay: 300 + i * 60, yoyo: true, hold: 1600 - i * 30, onComplete: () => st.destroy() }); }
        this.time.delayedCall(900, () => bubble(this, this.cx, this.cy + 170, 'Look! The stars made a heart.', 2000).setDepth(5402)); return true; }
    }
    return false;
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
        const v = (b.mode === 'flee' ? 290 : this.parading ? 150 : 52) * d / 1000; if (dist > 4) { b.o.x += dx / dist * Math.min(v, dist); b.o.y += dy / dist * Math.min(v, dist); if (Math.abs(dx) > 3) b.o.setFlipX(dx < 0); b.o.setAngle(Math.sin(time / (b.mode === 'flee' ? 45 : 110) + b.phase) * (b.mode === 'flee' ? 11 : 5)); } else if (b.mode === 'flee' && b.t > 0) this.goTo(b, true); else { b.mode = 'idle'; b.t = 600 + Math.random() * 1400; b.o.setAngle(0); }
      } else if (b.t <= 0) {
        const r = Math.random(); b.o.setAngle(0); if (r < .5) { b.mode = 'walk'; this.face(b, b.h.a); this.goTo(b); } else if (r < .8) { b.mode = 'peck'; this.face(b, b.h.b); b.o.setFlipX(!b.o.flipX && Math.random() < .5); b.t = 1600 + Math.random() * 1600; } else { b.mode = 'idle'; this.face(b, b.h.a); b.t = 900 + Math.random() * 1800; }
      } else if (b.mode === 'peck') b.o.setAngle(Math.sin(time / 90 + b.phase) * 4);
      b.o.setDepth(10 + b.o.y); b.sh.setPosition(b.o.x, b.o.y - 1);
    }
  }
}
