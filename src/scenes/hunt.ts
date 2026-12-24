import Phaser from 'phaser';
import { achieve, button, clearUi, el, img, playStory, popup, setHud, toast } from '../ui/ui';
import { H, bubble, fitCamera, tween, view } from '../systems/view';
import { flush, save } from '../systems/save';
import { sfx } from '../systems/audio';
import { STORY } from '../data/story';

// [sprite, x, feet y, height, flip, hide below y (tucked behind something)] on a 900-wide sketch of the loft
type Spot = [string, number, number, number, boolean, number?];
interface HuntSet { bg: string; items: Spot[]; banner: string; found: (k: string) => string; miss: string; sniff: string }
const SETS: Record<string, HuntSet> = {
  chicks: { bg: 'bg_loft', banner: 'Find all 8 chickens! Drag to look around.', miss: 'Nope, just hay.', sniff: '*woof!* (I smell feathers!)',
    found: k => (k === 'hen2' || k === 'hen5' ? '*peep!* You found me!' : 'Bawk! Took you long enough!'),
    items: ([[2, 305, 306, 40, false, 292], [1, 166, 236, 44, true, 216], [5, 532, 262, 24, false], [0, 735, 268, 50, true, 246],
      [2, 512, 190, 30, true], [10, 88, 424, 40, false, 405], [8, 655, 440, 46, true, 418], [5, 815, 118, 22, true]] as const).map(([k, ...rest]) => [`hen${k}`, ...rest] as Spot) },
  // Chapter 2: Piper stashed the party supplies all over the barn.
  party: { bg: 'bg_barn', banner: 'Find all 8 party things Piper hid! Drag to look around.', miss: 'Nope, nothing there.', sniff: '*woof!* (I smell Piper. And confetti.)',
    found: () => pick(['Got it!', 'Party back on!', 'Nice try, Piper.', '*pop!*']),
    items: [['q_hat', 62, 318, 34, false, 306], ['q_horn', 690, 455, 28, true], ['q_disco', 470, 64, 30, false], ['q_rocket', 650, 408, 42, false, 396],
      ['q_popper', 372, 402, 24, false, 395], ['q_balloons', 838, 300, 52, false, 292], ['q_sparkler', 20, 238, 30, false], ['q_invites', 300, 488, 24, false]] },
};
const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
/** The banner lives up here; no words may slide under it. */
const ROOF = 86;
const WW = 1760, U = WW / 900, WH = 508 * U;
let HIDE: Spot[] = SETS.chicks.items, SET = SETS.chicks, NAME = 'chicks';
export class Hunt extends Phaser.Scene {
  private cx = 0; private cy = 0; private found = 0; private left = new Map<number, Phaser.GameObjects.Image>(); private idle = 0; private hinting = false; private done = false;
  constructor() { super('Hunt'); }
  create(data?: { set?: string }): void {
    NAME = data?.set === 'party' ? 'party' : 'chicks'; SET = SETS[NAME]; HIDE = SET.items;
    clearUi(); this.found = 0; this.left.clear(); this.idle = 0; this.hinting = false; this.done = false; fitCamera(this);
    this.add.image(0, 0, SET.bg).setOrigin(0).setDisplaySize(WW, WH);
    const tray = el('div', 'tray', ...HIDE.map(h => img(h[0])));
    HIDE.forEach(([k, x, y, h, flip, cut], i) => {
      const o = this.add.image(x * U, y * U, k).setOrigin(.5, 1).setFlipX(flip).setTint(0xf3dcb8); o.setScale(h * U / o.height); if (cut) o.setCrop(0, 0, o.width, o.height * (1 - (y - cut) / h));
      this.left.set(i, o); this.tweens.add({ targets: o, angle: { from: -2.5, to: 2.5 }, duration: 300, yoyo: true, repeat: -1, repeatDelay: 3500 + i * 600 });
    });
    let moved = 0, vis = 0;
    this.input.on('pointerdown', () => { moved = 0; });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => { if (!p.isDown) return; const dx = (p.x - p.prevPosition.x) / this.zoom, dy = (p.y - p.prevPosition.y) / this.zoom; moved += Math.abs(dx) + Math.abs(dy); if (moved > 12) this.look(this.cx - dx, this.cy - dy); });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (moved > 12 || this.done) return; let best = -1, bd = 1e9;
      this.left.forEach((o, i) => { const d = Math.hypot(p.worldX - o.x, p.worldY - (o.y - o.displayHeight * .6)); if (d < Math.max(46, o.displayHeight * .62) && d < bd) { bd = d; best = i; } });
      if (best >= 0) this.find(best, tray); else { sfx.tap(); const r = this.add.image(p.worldX, p.worldY, 'fx_ring').setScale(.05).setAlpha(.6); this.tweens.add({ targets: r, scale: .25, alpha: 0, duration: 260, onComplete: () => r.destroy() }); if (++vis % 6 === 0) bubble(this, p.worldX, p.worldY - 20, SET.miss, 1200, 26, 330, ROOF); }
    });
    const hint = button('round', () => this.hint(), img('i_whistle')); hint.dataset.id = 'hint'; hint.setAttribute('aria-label', 'Ask Ace for a hint');
    setHud(el('div', 'banner', SET.banner), el('div', 'side l', button('btn plain', () => this.scene.start('Hub'), 'Farm')), el('div', 'side r', hint), tray);
    this.look(WW / 2, WH / 2); bubble(this, WW / 2, WH / 2, NAME === 'party' ? '*yip yip!* (Good luck finding it all!)' : '*peep peep!*', 1500); if (NAME === 'party') sfx.bark(); else sfx.peep();
    const re = () => this.look(this.cx, this.cy); this.game.events.on('relayout', re); this.events.once('shutdown', () => this.game.events.off('relayout', re));
  }
  private zoom = 1;
  private look(x: number, y: number): void { const k = Math.max(1, view.W / WW); this.zoom = view.S * k; const w = view.W / k / 2, h = H / k / 2; this.cx = Phaser.Math.Clamp(x, w, WW - w); this.cy = Phaser.Math.Clamp(y, h, WH - h); this.cameras.main.setZoom(this.zoom).centerOn(this.cx, this.cy); }
  private find(i: number, tray: HTMLElement): void {
    const o = this.left.get(i)!; this.left.delete(i); this.found++; this.idle = 0; this.tweens.killTweensOf(o); o.setCrop().clearTint().setDepth(50).setAngle(0); sfx.bawk(); sfx.make(); bubble(this, o.x, o.y - o.displayHeight - 14, SET.found(HIDE[i][0]), 1100, 26, 330, ROOF);
    const e = this.add.particles(o.x, o.y - o.displayHeight / 2, 'fx_spark', { lifespan: 700, speed: { min: 80, max: 260 }, scale: { start: .6, end: 0 }, emitting: false, tint: [0xffd35c, 0xffffff] }).setDepth(49); e.explode(16);
    this.tweens.add({ targets: o, scale: o.scale * 2, duration: 320, ease: 'Back.Out', onComplete: () => this.tweens.add({ targets: o, y: o.y + 500, alpha: 0, scale: o.scale * .4, duration: 420, delay: 250, ease: 'Cubic.In', onComplete: () => { o.destroy(); tray.children[i].classList.add('ok'); if (this.found === HIDE.length) void this.finish(); } }) });
  }
  private async hint(): Promise<void> {
    const next = [...this.left.values()][0]; if (!next || this.hinting || this.done) return; this.hinting = true; sfx.woof();
    const o = { x: this.cx, y: this.cy }; await tween(this, { targets: o, x: next.x, y: next.y, duration: 400, ease: 'Sine.InOut', onUpdate: () => this.look(o.x, o.y) });
    const gx = next.x + (Math.random() - .5) * 40, gy = next.y - 30, r = this.add.image(gx, gy, 'fx_ring').setScale(1.3).setAlpha(0).setDepth(60); bubble(this, gx, gy - 60, SET.sniff, 1900, 26, 330, ROOF);
    await tween(this, { targets: r, alpha: 1, scale: .8, duration: 400, yoyo: true, hold: 1200 }); r.destroy(); this.hinting = false;
  }
  private async finish(): Promise<void> {
    if (this.done) return; this.done = true;
    if (NAME === 'party') {
      const first = save.tasks.party === undefined; if (first) { save.stars = Math.max(0, save.stars - 1); save.tasks.party = 0; save.coins += 80; flush(); } sfx.win(); await playStory(STORY.partied);
      popup("The party's back on!", { noClose: true }, el('div', 'row', img('q_balloons', 'hero'), img('piper_party', 'hero')), el('p', '', 'You found everything Piper hid, plus 80 coins. Next up: a dance floor!'), button('btn gold', () => this.scene.start('Hub'), 'Back to the farm')); return;
    }
    const first = save.tasks.hunt === undefined; if (first) { save.stars = Math.max(0, save.stars - 1); save.tasks.hunt = 0; save.gold++; save.coins += 80; flush(); } sfx.win();
    await playStory(STORY.hunted); achieve('hunt');
    popup("Everybody's home!", { noClose: true }, el('div', 'row', img('lana_2', 'hero'), img('vanchick_4', 'hero')), el('p', '', 'You got a golden egg, 80 coins and a chicken outfit for Vanessa! You can change outfits in the memory book.'), button('btn gold', () => { this.scene.start('Hub'); toast('i_gold', 'Golden egg', "It's in your memory book"); }, 'Back to the farm'));
  }
  update(_: number, dt: number): void { this.idle += dt; if (this.idle > 40000 && !this.done) { this.idle = 0; bubble(this, this.cx, this.cy + 120, 'Stuck? Blow the whistle and Ace will help you out.', 2400); } }
}
