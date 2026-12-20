import Phaser from 'phaser';
import { art, button, clearUi, el, goFull, iconPopup, img, needsIcon, playStory, root } from '../ui/ui';
import { H, fitCamera, makeTextures, snowfall, view } from '../systems/view';
import { STORY } from '../data/story';
import { once } from '../systems/save';

const CHARS = 'ryan_0 ryan_2 ryancow_0 ryancow_2 vanessa_0 vanessa_3 vanchick_2 vanchick_4 lana_0 lana_1 lana_2 lanaout_0 lanaout_1 lanaout_2 ace_0 ace_1 ace_3 ace_5 sam_0 sam_3 sam_4 sam_5 piper_0 piper_1 ryan_4 ryancow_4 vanessa_2 vanessa_4'.split(' ');
const THINGS = 't0 t1 t2 t3 t4 t5 p_rocket p_bomb p_rainbow p_flyer b_crate b_cage i_star i_coin i_ball i_spatula i_nest i_letter coop0 coop1 barn0 barn1 cook0 cook1 market0 market1 d_drift d_gate0 d_gate1 d_rail0 d_rail1 snow_a snow_b snow_c tree_a tree_b tree_c arch_a arch_b arch_c s_lantern s_bench s_hay s_cart s_fire s_swing s_statue bg_farm bg_barn bg_loft bg_title'.split(' ');
/** Pictures the HTML layer uses, fetched early so dialogue never pops in late. */
const DOM_ART = 'bg_night bg_kitchen ryan_3 ryancow_3 lana_3 piper_2 piper_4 piper_5 i_heart i_gold i_gift i_book i_tasks i_mitt i_whistle i_pie i_scrap s_sign'.split(' ');

export class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload(): void {
    const bar = el('i'), box = el('div', 'load', img('hen2'), 'Waking up the chickens', bar); root().append(box);
    this.load.on('progress', (p: number) => bar.style.setProperty('--p', String(p))); this.load.once('complete', () => box.remove());
    for (const k of [...CHARS, ...THINGS, ...Array.from({ length: 16 }, (_, i) => `hen${i}`)]) this.load.image(k, art(k));
    DOM_ART.forEach(k => { new Image().src = art(k); });
  }
  create(): void { makeTextures(this); void document.fonts.load('700 26px "Grandstander Variable"').catch(() => []).then(() => this.scene.start('Title')); }
}
export class Title extends Phaser.Scene {
  constructor() { super('Title'); }
  create(): void {
    clearUi(); const W = view.W; fitCamera(this); this.cameras.main.centerOn(W / 2, H / 2);
    const bg = this.add.image(W / 2, H, 'bg_title').setOrigin(.5, 1); bg.setScale(Math.max(W / bg.width, H / bg.height));
    const put = (k: string, x: number, h: number, y = H - 26) => { const sh = this.add.image(x, y, 'fx_shadow').setDisplaySize(h * .62, h * .13); const i = this.add.image(x, y, k).setOrigin(.5, .98); i.setScale(h / i.height); sh.setDepth(1); i.setDepth(2); return i; };
    const c = W / 2, breathe = (o: Phaser.GameObjects.Image, d: number) => this.tweens.add({ targets: o, scaleY: o.scaleY * 1.025, duration: 900 + d, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    breathe(put('ace_1', c - 470, 190), 100); breathe(put('ryan_2', c - 330, 300), 0); breathe(put('vanessa_0', c + 330, 290), 60); breathe(put('sam_3', c + 470, 190), 140);
    const lana = put('lana_1', c, 205, H - 18); this.tweens.add({ targets: lana, angle: { from: -3, to: 3 }, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    [['hen0', -180], ['hen7', 185]].forEach(([k, x], i) => { const h = put(k as string, c + (x as number), 100, H - 22); this.tweens.add({ targets: h, y: h.y - 16, duration: 260, yoyo: true, repeat: -1, repeatDelay: 1500 + i * 700, ease: 'Quad.Out' }); });
    snowfall(this, 0, 0, W, H, 80);
    let gone = false;
    const play = button('btn', () => { if (gone) return; gone = true; goFull(); void (async () => { if (once('intro')) await playStory(STORY.intro); this.scene.start('Hub'); })(); }, 'Play');
    play.dataset.id = 'start';
    root().append(el('div', 'title', el('h1', 'logo', el('span', '', 'Chicken Chicken'), el('span', '', 'Bawk Bawk')), play, needsIcon() && button('btn plain bars', iconPopup, 'Hide the browser bars')));
    if (needsIcon() && once('icon')) iconPopup();
    const re = () => { if (!gone) this.scene.restart(); }; this.game.events.on('relayout', re); this.events.once('shutdown', () => this.game.events.off('relayout', re));
  }
}
