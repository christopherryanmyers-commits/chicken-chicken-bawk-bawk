import Phaser from 'phaser';
import { achieve, button, clearUi, el, setHud } from '../ui/ui';
import { H, bubble, fitCamera, snowfall } from '../systems/view';
import { save } from '../systems/save';
import { danceBeat, danceEnd, danceMode, sfx } from '../systems/audio';

const BEAT = 60 / 116, FEET = H - 34, TALL = 360;
type Who = 'v' | 'r';
/** What gets said on which beat: [who, words so far, how long it stays in beats, size]. */
const SONG: Record<number, [Who, string, number, number]> = {
  8: ['v', 'Chicken,', 1, 42], 9: ['v', 'Chicken, chicken,', 1, 42], 10: ['v', 'Chicken, chicken, chicken!', 2, 42],
  12: ['r', 'Bawk,', 1, 42], 13: ['r', 'Bawk, bawk,', 1, 42], 14: ['r', 'Bawk, bawk, bawk!', 2, 42],
  16: ['v', 'Chicken!', 1.6, 50], 17: ['r', 'Bawk!', 1.6, 50], 18: ['v', 'Chicken!', 1.6, 50], 19: ['r', 'Bawk!', 1.6, 50],
  21: ['v', 'Chicken...', 2.4, 44], 24: ['v', 'chicken...', 2.4, 44], 27: ['v', 'chicken...', 2.4, 44],
  30: ['r', 'BAWK BAWK!', 3, 84],
};
const SLOW = 20, LAST = 32;

/** The secret chicken dance. Everything runs off one beat counter, so it stays in step even with the sound off. */
export class Dance extends Phaser.Scene {
  private t = 0; private beat = -1; private cast!: Record<Who, { o: Phaser.GameObjects.Image; keys: [string, string]; x: number; talk: Phaser.GameObjects.Container | null }>; private hens: Phaser.GameObjects.Image[] = []; private glows: Phaser.GameObjects.Image[] = [];
  constructor() { super('Dance'); }
  create(): void {
    clearUi(); danceMode(true); this.t = 0; this.beat = -1; fitCamera(this); const cam = this.cameras.main, centre = () => { fitCamera(this); cam.centerOn(0, H / 2); bg.setScale(Math.max(cam.width / cam.zoom / bg.width, H / bg.height)); };
    const bg = this.add.image(0, H, 'bg_title').setOrigin(.5, 1); centre(); cam.fadeIn(350, 39, 54, 79); this.add.rectangle(0, H / 2, 4000, H, 0x1b2238, .34);
    this.glows = [-520, -175, 175, 520].map((x, i) => this.add.image(x, FEET - 30, 'fx_glow').setTint([0xffd35c, 0xff8f7a, 0x8fd6a4, 0x9cc8ff][i]).setDisplaySize(430, 190).setAlpha(.5)); snowfall(this, -1100, 0, 2200, H, 70);
    const put = (k: string, x: number, h: number) => { this.add.image(x, FEET - 4, 'fx_shadow').setDisplaySize(h * .62, h * .13).setDepth(1); const o = this.add.image(x, FEET, k).setOrigin(.5, .98).setDepth(3); o.setScale(h / o.height); return o; };
    const v: [string, string] = save.wear.vanessa === 'vanchick' ? ['vanchick_2', 'vanchick_4'] : ['vanessa_2', 'vanessa_4'], r: [string, string] = save.wear.ryan === 'ryancow' ? ['ryancow_2', 'ryancow_4'] : ['ryan_2', 'ryan_4'];
    this.cast = { v: { o: put(v[0], -215, TALL), keys: v, x: -215, talk: null }, r: { o: put(r[0], 215, TALL), keys: r, x: 215, talk: null } };
    this.hens = [['hen0', -560], ['hen7', -440], ['hen2', 0], ['hen8', 440], ['hen6', 560]].map(([k, x]) => put(k as string, x as number, k === 'hen2' ? 66 : 100).setDepth(2));
    const back = button('btn plain skip', () => this.leave(), 'Skip'); back.dataset.id = 'danceskip'; setHud(back);
    this.game.events.on('relayout', centre); this.events.once('shutdown', () => { danceMode(false); this.game.events.off('relayout', centre); });
  }
  private leave(): void { this.scene.start('Hub'); }
  private say(who: Who, text: string, beats: number, size: number): void {
    const c = this.cast[who]; if (c.talk?.active) { this.tweens.killTweensOf(c.talk); c.talk.destroy(); }
    c.talk = bubble(this, c.x * 1.1, FEET - TALL - 34, text, beats * BEAT * 1000, size, 580); if (text.includes(',') && text.split(',').length > 2) c.talk.setScale(1);
  }
  private step(b: number): void {
    const ms = BEAT * 1000, slow = b >= SLOW && b < 30;
    if (b < 30) danceBeat(b, BEAT, slow); else if (b < LAST) sfx.boom();
    const line = SONG[b]; if (line) { const [who, text, beats, size] = line; this.say(who, text, beats, size); if (who === 'v') sfx.cluck(b < SLOW ? (b % 4) * 2 : 4 - (b - 21)); else sfx.bawk(); }
    if (b === 30 || b === 31) { this.cameras.main.shake(230, .012); if (b === 31) sfx.bawk(); }
    for (const who of ['v', 'r'] as Who[]) {
      const c = this.cast[who], dir = (b % 2 ? 1 : -1) * (who === 'v' ? 1 : -1); if (slow && b % 2) continue;
      if (!slow && b % 2 === 0) { c.o.setTexture(c.keys[(b / 2) % 2]); c.o.setScale(TALL / c.o.height); }
      this.tweens.add({ targets: c.o, angle: dir * (slow ? 3 : 7), x: c.x + dir * 22, duration: ms * (slow ? 1.8 : .8), ease: 'Sine.InOut' }); if (!slow) this.tweens.add({ targets: c.o, y: FEET - 20, duration: ms * .4, yoyo: true, ease: 'Sine.Out' });
    }
    if (!slow) this.hens.forEach((h, i) => { if ((i + b) % 2 === 0) this.tweens.add({ targets: h, y: FEET - 30, duration: ms * .35, yoyo: true, ease: 'Quad.Out' }); else h.setFlipX(!h.flipX); });
    this.glows.forEach((l, i) => l.setAlpha((i + b) % 2 ? .25 : slow ? .35 : .75));
    if (b === LAST) this.finale();
  }
  private finale(): void {
    danceEnd(); sfx.win(); const s = this.cast; for (const who of ['v', 'r'] as Who[]) { const c = s[who]; this.tweens.killTweensOf(c.o); c.o.setTexture(c.keys[1]).setAngle(0).setScale(TALL / c.o.height); this.tweens.add({ targets: c.o, x: who === 'v' ? -430 : 430, y: FEET, duration: 420, ease: 'Back.Out' }); this.tweens.add({ targets: c.o, y: FEET - 26, delay: 450, duration: 260, yoyo: true, repeat: -1, ease: 'Sine.Out' }); }
    const glow = this.add.image(0, H * .6, 'fx_glow').setTint(0xffe7a0).setScale(0).setDepth(4); this.tweens.add({ targets: glow, scale: 4.2, duration: 600, ease: 'Quad.Out' });
    const lana = this.add.image(0, H - 14, 'lana_2').setOrigin(.5, .98).setDepth(5).setScale(0), k = 500 / lana.height; this.tweens.add({ targets: lana, scale: k, duration: 700, ease: 'Back.Out', onComplete: () => this.tweens.add({ targets: lana, angle: { from: -3, to: 3 }, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.InOut' }) });
    const giggle = () => { sfx.giggle(); bubble(this, 0, H - 14 - 500 - 4, '*giggle giggle*', 2200, 46, 460); }; this.time.delayedCall(650, giggle); this.time.addEvent({ delay: 4200, startAt: 0, loop: true, callback: giggle });
    const tint = [0xffd35c, 0xff6b5e, 0x8fd6a4, 0x9cc8ff, 0xffffff, 0xf3a6d0], half = this.cameras.main.width / this.cameras.main.zoom / 2;
    const c = this.add.particles(0, -30, 'fx_confetti', { x: { min: -half, max: half }, lifespan: 4200, speedY: { min: 130, max: 300 }, speedX: { min: -50, max: 50 }, gravityY: 45, rotate: { start: 0, end: 900 }, scale: { min: .5, max: 1.1 }, frequency: 22, quantity: 2, tint }).setDepth(6); this.time.delayedCall(6500, () => c.stop());
    for (const x of [-half * .7, half * .7]) this.add.particles(x, H, 'fx_confetti', { lifespan: 2600, angle: { min: 245, max: 295 }, speed: { min: 500, max: 1000 }, gravityY: 700, rotate: { start: 0, end: 720 }, scale: { min: .5, max: 1.1 }, emitting: false, tint }).setDepth(6).explode(60);
    this.time.delayedCall(1500, () => { achieve('dance'); const b = button('btn gold', () => this.leave(), 'Back to the farm'); b.dataset.id = 'danceback'; setHud(el('div', 'corner r', b)); });
  }
  update(_: number, dt: number): void { if (this.beat >= LAST) return; this.t += Math.min(dt, 100) / 1000; const b = Math.floor(this.t / BEAT); if (b > this.beat) { this.beat++; this.step(this.beat); } }
}
