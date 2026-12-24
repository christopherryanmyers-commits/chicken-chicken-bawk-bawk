// The family as actors: one real picture per character, who walks to a place, does something there and walks home.
// Nothing in here ever draws a second copy of somebody.
import Phaser from 'phaser';
import FEET from '../data/poses.json';
import { type Pt, route } from './paths';

/** Thrown into a scene when it has to stop early: a decoration moved, an outfit changed, a job started. */
export const CUT = Symbol('cut');

/** One little scene. Everything it starts can be stopped at once, and everything it draws gets cleaned up. */
export class Play {
  dead = false; private stops = new Set<() => void>(); private undos: (() => void)[] = []; private bits: Phaser.GameObjects.GameObject[] = [];
  constructor(readonly s: Phaser.Scene, readonly cast: Actor[]) { cast.forEach(a => { a.play = this; }); }
  tween(cfg: object): Promise<void> {
    return new Promise((res, rej) => {
      if (this.dead) return rej(CUT);
      const stop = () => { t.remove(); rej(CUT); }, t = this.s.tweens.add({ ...(cfg as Phaser.Types.Tweens.TweenBuilderConfig), onComplete: () => { this.stops.delete(stop); res(); } }); this.stops.add(stop);
    });
  }
  wait(ms: number): Promise<void> {
    return new Promise((res, rej) => { if (this.dead) return rej(CUT); const stop = () => { t.remove(); rej(CUT); }, t = this.s.time.delayedCall(ms, () => { this.stops.delete(stop); res(); }); this.stops.add(stop); });
  }
  /** Somebody else turns up halfway through. */
  join(a: Actor): void { this.cast.push(a); a.play = this; }
  /** Runs every frame until it says true. */
  each(fn: (dt: number) => boolean): Promise<void> {
    return new Promise((res, rej) => { if (this.dead) return rej(CUT); const off = () => { this.s.events.off('update', tick); this.stops.delete(stop); }, stop = () => { off(); rej(CUT); }, tick = (_: number, dt: number) => { if (fn(Math.min(50, dt))) { off(); res(); } }; this.stops.add(stop); this.s.events.on('update', tick); });
  }
  /** Something only this scene needs. It goes away with the scene. */
  prop<T extends Phaser.GameObjects.GameObject>(o: T): T { this.bits.push(o); return o; }
  /** How to put something back (a sled, a picture) when the scene is over, however it ends. */
  undo(fn: () => void): void { this.undos.push(fn); }
  /** Start something without waiting for it. */
  also(p: Promise<unknown>): void { p.catch(e => { if (e !== CUT) throw e; }); }
  cut(): void { this.dead = true; [...this.stops].forEach(f => f()); this.stops.clear(); this.end(); }
  end(): void { this.dead = true; this.undos.forEach(f => f()); this.undos = []; this.bits.forEach(o => { this.s.tweens.killTweensOf(o); o.destroy(); }); this.bits = []; this.cast.forEach(a => { if (a.play === this) a.play = null; }); }
}

export interface Gait { frames: string[]; /** ms per frame */ step: number; /** how high each step bounces, world units */ bounce: number; tilt: number; speed: number }

export class Actor {
  play: Play | null = null; /** What they're saying: it goes where they go, and new words replace old ones. */ words: Phaser.GameObjects.Container | null = null; private said = { x: 0, y: 0 }; x: number; y: number; lift = 0; tilt = 0; left = false; /** 1 is life size; smaller when sitting inside something */ size = 1; /** extra depth, to stand in front of something */ front = 0; private key = ''; private s = 1; private phase = Math.random() * 6;
  readonly sh: Phaser.GameObjects.Image;
  /** Who, their picture on the farm, where home is (world units, feet), and how many world units one pixel of each picture covers. */
  constructor(readonly who: string, readonly img: Phaser.GameObjects.Image, readonly home: { x: number; y: number; key: string }, private scaleOf: (key: string) => number) {
    this.sh = img.getData('sh'); this.x = home.x; this.y = home.y; this.pose(home.key);
  }
  get busy(): boolean { return !!this.play; }
  /** Top of the head, for speech. */
  get top(): number { return this.y - this.lift - this.img.height * this.s * this.size; }
  get hidden(): boolean { return !this.img.visible; }
  set hidden(h: boolean) { this.img.setVisible(!h); this.sh.setVisible(!h); }
  pose(key: string, left = this.left): void {
    this.left = left; if (key !== this.key) { this.key = key; this.img.setTexture(key); this.s = this.scaleOf(key); } this.img.setData('sq', 0);
    const f = FEET[key as keyof typeof FEET]; this.img.setOrigin(f ? (left !== !!f[1] ? 1 - f[0] : f[0]) : .5, .97).setFlipX(left !== !!f?.[1]);
  }
  speak(c: Phaser.GameObjects.Container): void { this.hush(); this.words = c; this.said = { x: this.x, y: this.y }; }
  hush(): void { if (this.words?.active) { this.words.scene.tweens.killTweensOf(this.words); this.words.destroy(); } this.words = null; }
  /** Puts the picture, its shadow and its depth where the actor is. Runs every frame. */
  sync(time: number): void {
    if (!this.img.active) return; const s = this.s * this.size; this.img.setPosition(this.x, this.y - this.lift).setAngle(this.tilt).setDepth(10 + this.y + this.front);
    if (this.words?.active) { const at = this.words.getData('at') as { x: number; y: number }; at.x += this.x - this.said.x; at.y += this.y - this.said.y; } this.said = { x: this.x, y: this.y };
    if (!this.img.getData('sq')) this.img.setScale(s, s * (1 + (this.busy ? 0 : .01 + .01 * Math.sin(time / 290 + this.phase))));
    this.sh.setPosition(this.x, this.y - 4).setAlpha(1 - Math.min(.6, this.lift / 160));
    const w = this.img.height * s * (this.who === 'ryan' || this.who === 'vanessa' ? .5 : 1.3); this.sh.setDisplaySize(w, w * .32);
  }
  /** Straight back home, no walking. For when a scene has to stop. */
  reset(): void { this.x = this.home.x; this.y = this.home.y; this.lift = this.tilt = this.front = 0; this.size = 1; this.hidden = false; this.pose(this.home.key, false); }
  /** Walk (or run) there around the buildings. Hurries while nobody can see. */
  async go(p: Play, to: Pt, g: Gait, boxes: [number, number, number, number][], u: number, seen: (x: number, y: number) => boolean): Promise<void> {
    const way = route([this.x / u, this.y / u], [to[0] / u, to[1] / u], boxes).map(([x, y]) => [x * u, y * u] as Pt); await this.follow(p, way, g, seen);
  }
  /** Walk exactly this line. */
  async follow(p: Play, way: Pt[], g: Gait, seen: (x: number, y: number) => boolean = () => true): Promise<void> {
    let i = 1, t = 0; if (way.length < 2) return;
    await p.each(dt => {
      t += dt; let left = g.speed * dt / 1000 * (seen(this.x, this.y) ? 1 : 4);
      while (left > 0 && i < way.length) { const dx = way[i][0] - this.x, dy = way[i][1] - this.y, d = Math.hypot(dx, dy); if (Math.abs(dx) > 2) this.left = dx < 0; if (d <= left) { [this.x, this.y] = way[i++]; left -= d; } else { this.x += dx / d * left; this.y += dy / d * left; left = 0; } }
      const k = t / g.step; this.pose(g.frames[Math.floor(k) % g.frames.length], this.left); this.lift = Math.abs(Math.sin(k * Math.PI)) * g.bounce; this.tilt = Math.sin(k * Math.PI) * g.tilt; return i >= way.length;
    });
    this.lift = this.tilt = 0;
  }
  /** Little jumps on the spot. */
  async hop(p: Play, n = 2, h = 22, ms = 150): Promise<void> { await p.tween({ targets: this, lift: h, duration: ms, yoyo: true, repeat: n - 1, ease: 'Sine.Out' }); this.lift = 0; }
}
