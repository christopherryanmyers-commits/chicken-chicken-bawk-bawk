import Phaser from 'phaser';
import POSES from '../data/poses.json';
import { art, button, clearUi, el, goFull, iconPopup, img, needsIcon, playStory, root } from '../ui/ui';
import { H, fitCamera, makeTextures, snowfall, view } from '../systems/view';
import { STORY } from '../data/story';
import { once } from '../systems/save';

const CHARS = 'vapron_0 vsparkle_0 vpjs_0 vpjs_1 lapron_0 lapron_1 lsparkle_0 lsparkle_1 lpjs_0 lpjs_1 rbow_0 rbow_1 rcook_0 rcook_1 piper_dig piper_peek piper_party goat0 goat1 v_mayor v_granny v_officer v_chef v_peeps v_rosie ryan_0 ryan_2 ryancow_0 ryancow_2 vanessa_0 vanessa_3 vanchick_2 vanchick_4 lana_0 lana_1 lana_2 lanaout_0 lanaout_1 lanaout_2 ace_0 ace_1 ace_3 ace_5 sam_0 sam_3 sam_4 sam_5 piper_0 piper_1 ryan_4 ryancow_4 vanessa_2 vanessa_4'.split(' ');
const THINGS = 's_swing0 s_tire t0 t1 t2 t3 t4 t5 p_rocket p_bomb p_rainbow p_flyer b_crate b_cage i_star i_coin i_ball i_spatula i_nest i_letter coop0 coop1 barn0 barn1 cook0 cook1 market0 market1 d_drift d_gate0 d_gate1 d_rail0 d_rail1 snow_a snow_b snow_c tree_a tree_b tree_c arch_a arch_b arch_c s_lantern s_bench s_hay s_cart s_fire s_swing s_statue bg_farm bg_barn bg_loft bg_title cafe0 cafe1 goats0 goats1 mill0 mill1 stage0 stage1 m_hole s_sled s_doghouse s_fort s_feeder s_scope k_cocoa_a k_cocoa_b k_cocoa_c q_hat q_horn q_disco q_rocket q_popper q_balloons q_sparkler q_invites f_milk f_flour f_cheese f_cocoa f_mac f_cornbread f_crumble f_cake f_pancakes f_scramble f_pot f_ticket f_empanadas f_crablegs f_crab f_lemon f_butter f_crate i_pie i_heart i_gift i_mitt bg_kitchen'.split(' ');
/** Pictures the HTML layer uses, fetched early so dialogue never pops in late. */
const DOM_ART = 'bg_night bg_nye ryan_3 ryancow_3 lana_3 piper_2 piper_4 piper_5 i_heart i_gold i_gift i_book i_tasks i_mitt i_whistle i_pie i_scrap s_sign'.split(' ');

export class Boot extends Phaser.Scene {
  constructor() { super('Boot'); }
  preload(): void {
    const bar = el('i'), box = el('div', 'load', img('hen2'), 'Waking up the chickens', bar); root().append(box);
    this.load.on('progress', (p: number) => bar.style.setProperty('--p', String(p))); this.load.once('complete', () => box.remove());
    for (const k of new Set([...Object.keys(POSES), ...CHARS, ...THINGS, ...Array.from({ length: 16 }, (_, i) => `hen${i}`)])) this.load.image(k, art(k));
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
