// The little scenes the family plays out on the farm. Each one is a list of steps for real characters: they come over, do it, and go home.
import Phaser from 'phaser';
import { type Actor, type Gait, type Play } from '../systems/actors';
import { sfx } from '../systems/audio';
import { WEAR_ART } from '../data/tasks';
import { save } from '../systems/save';

export interface FarmHen { o: Phaser.GameObjects.Image; size: number; mode: string; t: number; tx: number; ty: number; v?: number }
/** What a scene may ask of the farm. */
export interface Farm {
  scene: Phaser.Scene; U: number; hens: FarmHen[];
  actor(who: string): Actor | undefined;
  /** Walks an actor somewhere (world units), round the buildings. */
  go(p: Play, a: Actor, x: number, y: number, g: Gait): Promise<void>;
  /** How long that walk is, in world units. */
  far(a: Actor, x: number, y: number): number;
  /** A picture at its proper size, feet at x, y. */
  pic(key: string, x: number, y: number): Phaser.GameObjects.Image; look(x: number, y: number): boolean; /** The lantern's light, if there is one. */ glow(): Phaser.GameObjects.Image | undefined;
  /** Nothing solid there, and still on the map. */
  free(x: number, y: number, but?: Phaser.GameObjects.Image): boolean;
  /** Camera follows this until she touches the screen. */
  film(at: () => [number, number, number]): void; cutTo(): void;
  say(a: Actor, text: string, ms: number): void; caw(h: FarmHen, text: string, ms: number): void; /** The nearest open bit of path, with nobody standing in the way. */ rest(a: Actor): [number, number];
  poof(x: number, y: number, r: number): void; stars(x: number, y: number): void;
  scatter(ms: number): void;
}

const WALK = (who: string): Gait => ({ frames: [`${who}_w0`, `${who}_w1`], step: 210, bounce: 5, tilt: 1.5, speed: 340 });
const RUN: Gait = { frames: ['sam_run0', 'sam_run1'], step: 135, bounce: 12, tilt: 3, speed: 440 }, TROT: Gait = { frames: ['sam_trot', 'sam_point'], step: 190, bounce: 5, tilt: 1, speed: 260 };
const ACE: Gait = { frames: ['ace_3', 'ace_2'], step: 170, bounce: 14, tilt: 4, speed: 400 };
const CRAWL: Record<string, string> = { lana: 'lana_4', farmer: 'lanaout_c', pink: 'lanaout_5', lapron: 'lapron_c', lpjs: 'lpjs_c', lsparkle: 'lsparkle_c' };
export const crawl = (speed = 210): Gait => ({ frames: [CRAWL[save.wear.lana] ?? 'lana_4'], step: 230, bounce: 4, tilt: 4, speed });
const wear = (id: string, i: 0 | 1, fb: string): string => WEAR_ART[id]?.[i] ?? fb;

async function home(f: Farm, p: Play, a: Actor, g: Gait): Promise<void> { await f.go(p, a, a.home.x, a.home.y, g); a.reset(); }
/** Where the marshmallow and the flame are in each outfit's pictures: sketch units ahead of his feet, and up. */
const TIP: Record<string, [number, number, number, number]> = { ryan: [34, 59, 27, 64], ryancow: [33, 56, 27, 64], rcook: [33, 57, 27, 62], rbow: [30, 43, 21, 62] };
/** Endings take turns, so she sees them all. */
const turns: Record<string, number> = {}; const turn = (id: string, n: number): number => { const k = turns[id] ?? 0; turns[id] = k + 1; return k % n; };

/** Ryan comes over with a marshmallow. It goes the way it always goes. */
export async function campfire(f: Farm, p: Play, fire: Phaser.GameObjects.Image): Promise<void> {
  const { U } = f, ryan = f.actor('ryan')!, who = save.wear.ryan, fx = fire.x, fy = fire.y, side = (d: number): [number, number] => [fx - d * 35 * U, fy - 7 * U];
  // Stand on whichever side is free, and closer.
  const d = [1, -1].map(k => ({ k, c: (f.free(...side(k), fire) ? 0 : 1e5) + f.far(ryan, ...side(k)) })).sort((a, b) => a.c - b.c)[0].k;
  f.film(() => [fx, fy - 30 * U, 1.7]);
  await f.go(p, ryan, ...side(d), WALK(who)); ryan.pose(`${who}_roast`, d < 0); await ryan.hop(p, 1, 10, 110); f.say(ryan, 'The secret is patience.', 1700);

  // Somebody smells marshmallow and is already on the way while it toasts.
  const spot: [number, number] = f.free(fx + d * 46 * U, fy + 3 * U, fire) ? [fx + d * 46 * U, fy + 3 * U] : [fx + d * 6 * U, fy + 24 * U];
  const ace = f.actor('ace'), lana = f.actor('lana'), end = turn('fire', 3), guest = end === 0 && ace && !ace.busy ? ace : end === 1 && lana && !lana.busy && f.far(lana, ...spot) < 1100 ? lana : null;
  const coming = guest ? (async () => { p.join(guest); await f.go(p, guest, ...spot, guest === ace ? ACE : crawl()); guest.pose(guest === ace ? 'ace_1' : wear(save.wear.lana, 0, 'lana_0'), guest === ace && d > 0); })() : Promise.resolve(); p.also(coming);
  p.also(p.tween({ targets: ryan, tilt: { from: -2, to: 2 }, duration: 420, yoyo: true, repeat: 1, ease: 'Sine.InOut' })); await p.wait(2100);

  // Whoosh.
  const t = TIP[who] ?? TIP.ryan, at = (x: number, y: number): [number, number] => [ryan.x + (ryan.left ? -1 : 1) * x * U, ryan.y - ryan.lift - y * U], tip = () => at(t[2], t[3]);
  const flames = p.prop(f.scene.add.particles(0, 0, 'fx_spark', { lifespan: 600, speedY: { min: -170, max: -60 }, speedX: { min: -40, max: 40 }, scale: { start: .5, end: 0 }, frequency: 45, tint: [0xffb54a, 0xff6a2a, 0xffe08a] })).setDepth(4000); flames.setPosition(...tip());
  ryan.tilt = 0; ryan.pose(`${who}_fire`, d < 0); sfx.boom(); flames.explode(16); flames.start(); let on = true; p.also(p.each(() => { flames.setPosition(...tip()); return !on; }));
  f.say(ryan, "Perfectly golden. Okay. It's on fire.", 2500); await ryan.hop(p, 3, 26, 130);
  for (const k of [-1, 1, -1]) { ryan.pose(`${who}_fire`, k * d < 0); p.also(ryan.hop(p, 1, 16, 110)); await p.tween({ targets: ryan, x: side(d)[0] + (k < 0 ? -d * 16 * U : 0), duration: 280, ease: 'Sine.InOut' }); }
  ryan.pose(`${who}_fire`, d < 0); await p.wait(350); on = false; flames.stop(); f.poof(...tip(), 26); sfx.ice(); ryan.pose(`${who}_roast`, d < 0); const burnt = p.prop(f.scene.add.image(...at(t[0], t[1]), 'fx_dot')).setTint(0x3a2419).setScale(.44).setDepth(ryan.img.depth + 1);
  await p.wait(250); f.say(ryan, '*pfffff*', 900); await p.wait(1000); await coming;

  if (guest === ace && ace) {
    f.say(ace, '*sniff sniff* (Are you gonna eat that?)', 1500); sfx.woof(); await p.wait(1600);
    ryan.pose(wear(who, 0, 'ryan_0')); const m = burnt.setDepth(4001), x0 = m.x, y0 = m.y, c = { t: 0 };
    p.also(p.tween({ targets: c, t: 1, duration: 420, onUpdate: () => m.setPosition(x0 + (ace.x - x0) * c.t, y0 + (ace.top + 14 - y0) * c.t - Math.sin(c.t * Math.PI) * 90) })); await p.wait(200); await ace.hop(p, 1, 60, 200); m.setVisible(false); sfx.make();
    f.say(ace, '*GULP* (Perfectly golden.)', 1800); await p.wait(1500); ryan.pose(wear(who, 1, 'ryan_4')); await p.wait(700);
  } else if (guest === lana && lana) {
    lana.pose(wear(save.wear.lana, 1, 'lana_2')); sfx.giggle(); f.say(lana, 'BAWK! Again! Again!', 1600); await lana.hop(p, 3, 16, 130); await p.wait(700);
    burnt.setVisible(false); ryan.pose(wear(who, 0, 'ryan_0')); f.say(ryan, "We don't have to tell Mommy.", 2000); await p.wait(2100);
  } else { burnt.setVisible(false); ryan.pose(wear(who, 1, 'ryan_4')); f.say(ryan, 'Extra crispy. Just how I like it.', 2000); await ryan.hop(p, 1, 14, 130); await p.wait(1700); }
  f.cutTo(); await Promise.all([home(f, p, ryan, WALK(who)), guest && (p.wait(300).then(() => home(f, p, guest, guest === ace ? ACE : crawl())))]);
}

/** Sam was asleep. Somebody said chickens. */
export async function chase(f: Farm, p: Play, sam: Actor, first: FarmHen, asleep: boolean): Promise<void> {
  const { U } = f; f.film(() => [sam.x, sam.y - 24 * U, 1.75]);
  if (asleep) {
    await p.wait(550); sam.pose('sam_wake'); await sam.hop(p, 1, 8, 90); f.say(sam, '*sniff sniff*', 1000); await p.wait(1050);
    sam.pose('sam_stretch'); await p.wait(520); sam.pose('sam_point', first.o.x < sam.x); await sam.hop(p, 1, 16, 110); f.say(sam, '(Chickens!)', 1000); await p.wait(700);
  }
  sfx.woof(); f.scatter(20_000); f.film(() => [sam.x, sam.y - 20 * U, 1.25]); let after: FarmHen = first;
  for (let i = 0; i < 5; i++) {
    if (i === 1) { f.say(sam, '*WOOF WOOF!* (I just wanna say hi!)', 1700); sfx.woof(); } if (i === 3) { f.say(sam, '(Wait up!)', 1200); sfx.bawk(); }
    await f.go(p, sam, after.o.x, after.o.y + 6, { ...RUN, speed: RUN.speed + i * 15 }); f.poof(sam.x, sam.y - 10, 24); if (i % 2) sfx.bawk();
    const far = (h: FarmHen) => Math.hypot(h.o.x - sam.x, h.o.y - sam.y); after = f.hens.filter(h => h !== after && far(h) > 120).sort((a, b) => far(a) - far(b))[0] ?? after;
  }
  // Worn out. He stops where she can see him, and then the chicken comes to him.
  await f.go(p, sam, ...f.rest(sam), { ...TROT, speed: 320 }); f.scatter(0); sam.pose('sam_3', false); f.film(() => [sam.x, sam.y - 24 * U, 1.75]); await sam.hop(p, 1, 10, 110); f.say(sam, '*pant pant pant*', 1500);
  const near = [...f.hens].sort((a, b) => Math.hypot(a.o.x - sam.x, a.o.y - sam.y) - Math.hypot(b.o.x - sam.x, b.o.y - sam.y))[0];
  if (near) {
    const s = near.o.x < sam.x ? -1 : 1; near.mode = 'walk'; near.v = 190; near.t = 9000; near.tx = sam.x + s * 34 * U; near.ty = sam.y + 4; let ms = 0; await p.each(dt => (ms += dt) > 3200 || Math.hypot(near.o.x - near.tx, near.o.y - near.ty) < 6);
    near.v = undefined; near.mode = 'idle'; near.t = 2600; near.o.setAngle(0).setFlipX(s > 0); await p.wait(300); sfx.bawk(); sam.hush(); f.caw(near, 'Bawk. (Hi.)', 1300); await p.wait(1350); f.say(sam, '(BEST. DAY. EVER.)', 1500); await sam.hop(p, 3, 18, 130); await p.wait(700);
  }
  if (!asleep) { f.cutTo(); await f.go(p, sam, sam.home.x, sam.home.y, RUN); return; }
  f.film(() => [sam.x, sam.y - 24 * U, 1.5]); await f.go(p, sam, sam.home.x, sam.home.y, TROT);
  for (let i = 0; i < 3; i++) { const l = i % 2 === 0; sam.pose('sam_trot', l); p.also(sam.hop(p, 1, 5, 120)); await p.tween({ targets: sam, x: sam.home.x + (l ? -9 : 9) * U, duration: 330, ease: 'Sine.InOut' }); }
  sam.x = sam.home.x; sam.pose('sam_wake', false); await p.wait(500); sam.reset(); f.say(sam, 'Zzzzz...', 1400); await p.wait(900); f.cutTo();
}

/** Lana leads every chicken once around the yard, single file. */
export async function parade(f: Farm, p: Play): Promise<void> {
  const { U } = f, lana = f.actor('lana')!, line = f.hens.slice(0, 9), trail: [number, number][] = []; sfx.giggle(); f.say(lana, 'BAWK! Follow me, everybody!', 2200); f.film(() => [lana.x, lana.y - 20 * U, 1.15]);
  const place = () => line.forEach((b, i) => { const q = trail[Math.max(0, trail.length - 1 - (i + 1) * 62)] ?? [lana.x - (i + 1) * 62, lana.y]; b.mode = 'walk'; b.t = 9000; b.v = 230; [b.tx, b.ty] = q; });
  // The line starts out behind her; from then on everyone steps where she stepped.
  for (let i = 620; i > 0; i--) trail.push([lana.x - i, lana.y + 6]); let lx = lana.x, ly = lana.y, on = true; place(); await p.wait(2400);
  p.also(p.each(() => { const n = Math.floor(Math.hypot(lana.x - lx, lana.y - ly)); for (let i = 1; i <= n; i++) trail.push([lx + (lana.x - lx) * i / n, ly + (lana.y - ly) * i / n]); if (n) { lx = lana.x; ly = lana.y; } place(); return !on; }));
  try { const g = crawl(125); await f.go(p, lana, 525 * U, 304 * U, g); await f.go(p, lana, 446 * U, 326 * U, g); await f.go(p, lana, lana.home.x, lana.home.y, g); }
  finally { on = false; line.forEach(b => { b.v = undefined; b.mode = 'idle'; b.t = 900; }); }
  lana.reset(); lana.pose(wear(save.wear.lana, 1, 'lana_2')); sfx.bawk(); f.say(lana, '*proud little chicken noises*', 1800); await lana.hop(p, 3, 14, 140); await p.wait(900); f.cutTo();
}

// ---------- everything else on the farm ----------
type Img = Phaser.GameObjects.Image;
const gait = (a: Actor): Gait => a.who === 'ace' ? ACE : a.who === 'sam' ? TROT : a.who === 'lana' ? crawl(260) : WALK(save.wear[a.who as 'ryan' | 'vanessa']);
/** Their outfit's picture for a pose: sit, push, throw, splat, yay. */
const as = (who: 'ryan' | 'vanessa', pose: string): string => `${save.wear[who]}_${pose}`;
const calm = (a: Actor): string => a.home.key, glad = (a: Actor): string => a.who === 'ace' ? 'ace_1' : a.who === 'vanessa' ? as('vanessa', 'yay') : wear(save.wear[a.who as 'ryan'], 1, a.home.key);
const spare = (f: Farm, who: string): Actor | null => { const a = f.actor(who); return a && !a.busy ? a : null; };
/** One person talks at a time, so nothing overlaps. */
async function line(f: Farm, p: Play, a: Actor, text: string, ms = 1700, up = 0): Promise<void> { p.cast.forEach(b => b.hush()); f.say(a, text, ms); if (a.words) (a.words.getData('at') as { up: number }).up = up; await p.wait(ms + 60); }
async function homeAll(f: Farm, p: Play, cast: (Actor | null)[]): Promise<void> { f.cutTo(); await Promise.all(cast.filter((a): a is Actor => !!a).map((a, i) => p.wait(i * 220).then(() => home(f, p, a, gait(a))))); }
function hearts(f: Farm, p: Play, x: number, y: number, n = 3): void { for (let i = 0; i < n; i++) { const h = p.prop(f.scene.add.image(x + (i - (n - 1) / 2) * 34, y, 'i_heart')).setDepth(4900).setScale(0); p.also(p.wait(i * 170).then(() => p.tween({ targets: h, y: y - 110 - i * 22, scale: { from: .1, to: .26 }, alpha: { from: 1, to: 0 }, duration: 1500, ease: 'Sine.Out' }))); } }
/** Bits flying off something: straw, petals, seeds, snow. */
function burst(f: Farm, p: Play, x: number, y: number, tint: number[], n = 22, up = 230): void { const e = p.prop(f.scene.add.particles(x, y, 'fx_dot', { lifespan: 800, speedX: { min: -170, max: 170 }, speedY: { min: -up, max: -up * .25 }, gravityY: 520, scale: { min: .1, max: .24 }, alpha: { start: 1, end: 0 }, emitting: false, tint })).setDepth(4000); e.explode(n); }
const STRAW = [0xe9b949, 0xf6d777, 0xc9952e], SNOWY = [0xffffff, 0xd5e4f7, 0xb9cfec];
/** A snowball, start to finish. */
async function toss(f: Farm, p: Play, from: [number, number], to: () => [number, number], high = 90, ms = 560): Promise<void> {
  const b = p.prop(f.scene.add.container(from[0], from[1], [f.scene.add.image(0, 0, 'fx_dot').setTint(0x86a3cc).setScale(.62), f.scene.add.image(-1, -2, 'fx_dot').setTint(0xffffff).setScale(.5)])).setDepth(4000), c = { t: 0 };
  await p.tween({ targets: c, t: 1, duration: ms, onUpdate: () => { const [x, y] = to(); b.setPosition(from[0] + (x - from[0]) * c.t, from[1] + (y - from[1]) * c.t - Math.sin(c.t * Math.PI) * high); } }); b.setVisible(false);
}
/** Hop from here to there in one jump. */
async function leap(p: Play, a: Actor, x: number, y: number, lift: number, high = 70, ms = 380): Promise<void> { const c = { t: 0 }, x0 = a.x, y0 = a.y, l0 = a.lift; a.left = x < x0; await p.tween({ targets: c, t: 1, duration: ms, onUpdate: () => { a.x = x0 + (x - x0) * c.t; a.y = y0 + (y - y0) * c.t; a.lift = l0 + (lift - l0) * c.t + Math.sin(c.t * Math.PI) * high; } }); }
/** Which side of something to stand on: whichever is free, and closer. */
function side(f: Farm, a: Actor, o: Img, d: number, dy: number): 1 | -1 { const c = (k: number) => (f.free(o.x + k * d, o.y + dy, o) ? 0 : 1e5) + f.far(a, o.x + k * d, o.y + dy); return c(-1) <= c(1) ? -1 : 1; }

async function bench(f: Farm, p: Play, o: Img): Promise<void> {
  const { U } = f, ryan = f.actor('ryan')!, van = f.actor('vanessa')!, y = o.y + 2 * U, end = turn('bench', 2); f.film(() => [o.x, o.y - 30 * U, 1.8]);
  const sit = async (a: Actor, x: number, key: string) => { await f.go(p, a, x, y, gait(a)); a.pose(key, false); await a.hop(p, 1, 8, 90); a.lift = 3 * U; };
  await Promise.all([sit(ryan, o.x - 16 * U, as('ryan', 'sit')), sit(van, o.x + 16 * U, as('vanessa', 'sit'))]);
  await line(f, p, ryan, 'Saved you a seat.', 1500); await line(f, p, van, 'Listen. Nobody needs anything.', 1900);
  p.also(p.tween({ targets: ryan, tilt: 5, duration: 600, ease: 'Sine.InOut' })); await p.tween({ targets: van, tilt: -6, x: van.x - U, duration: 600, ease: 'Sine.InOut' }); hearts(f, p, o.x, van.top); await p.wait(1300);
  const lana = spare(f, 'lana');
  if (end === 0 && lana) {
    p.join(lana); await f.go(p, lana, o.x, o.y + 7 * U, crawl(300)); lana.pose(calm(lana)); await line(f, p, lana, 'BAWK! (Scoot over.)', 1500);
    p.also(p.tween({ targets: ryan, tilt: -3, x: o.x - 20 * U, duration: 260, ease: 'Back.Out' })); p.also(p.tween({ targets: van, tilt: 3, x: o.x + 20 * U, duration: 260, ease: 'Back.Out' })); lana.size = .84; await leap(p, lana, o.x, o.y + 3 * U, 14 * U, 50, 320); lana.pose(glad(lana)); sfx.giggle(); hearts(f, p, o.x, ryan.top, 5);
    await line(f, p, van, 'Room for two. Or three.', 2200); await p.wait(300);
  } else { await line(f, p, ryan, 'We have four whole minutes.', 1700); sfx.bawk(); await line(f, p, van, "*distant BAWK* ...Or that.", 2000); }
  for (const a of p.cast) { a.lift = a.tilt = 0; a.size = 1; a.y = o.y + 3 * U; } await homeAll(f, p, [...p.cast]);
}

async function swing(f: Farm, p: Play, o: Img): Promise<void> {
  const { U } = f, lana = f.actor('lana')!, ryan = f.actor('ryan')!, w = o.displayWidth, h = o.displayHeight, px = o.x - .165 * w, py = o.y - .49 * h, long = .27 * h, rx = Math.max(22 * U, px - 46 * U), end = turn('swing', 2);
  f.film(() => [px + 10 * U, o.y - 42 * U, 1.55]); await Promise.all([f.go(p, lana, px, o.y + 5 * U, crawl(300)), f.go(p, ryan, rx, o.y + 5 * U, gait(ryan))]); ryan.pose(as('ryan', 'push'), false); lana.pose(calm(lana)); f.say(lana, 'BAWK! (Me first!)', 1200); await p.wait(700);
  o.setTexture('s_swing0'); p.undo(() => { if (o.active) o.setTexture('s_swing'); }); const tire = p.prop(f.scene.add.image(px, py, 's_tire')).setOrigin(.335, .48).setScale(o.scaleX).setDepth(o.depth + 1);
  lana.size = .74; await leap(p, lana, px, o.y + 2 * U, 12 * U, 50, 330); lana.pose(glad(lana));
  let amp = 6, t = 0, on = true; const seat = () => { const a = amp * Math.sin(t), r = a * Math.PI / 180, q = long + 9 * U; tire.setAngle(-a); lana.x = px + Math.sin(r) * q; lana.lift = o.y + 2 * U - (py + Math.cos(r) * q); lana.tilt = -a; };
  const ride = p.each(dt => { t += dt / 1000 * 4.4; seat(); return !on; }); p.also(ride); let deep = 0;
  // One push each time she comes back to him, a bit harder every time.
  for (const [a, words] of [[15, 'Wheeee!'], [24, 'Higher!'], [33, 'HIGHER!'], [42, '']] as [number, string][]) {
    await p.each(() => Math.sin(t) < -.93 && t - deep > 4); deep = t; p.also(p.tween({ targets: ryan, x: rx + 7 * U, duration: 150, yoyo: true, ease: 'Sine.Out' })); { const c = { v: amp }; p.also(p.tween({ targets: c, v: a, duration: 420, onUpdate: () => { amp = c.v; } })); } sfx.giggle(); if (words) f.say(lana, words, 1000);
  }
  await p.wait(250);
  if (end === 0) {
    f.say(ryan, "Okay, that's high en...", 1100); await p.each(() => Math.sin(t) < -.9 && t - deep > 4); sfx.boom(); f.poof(ryan.x + 14 * U, ryan.y - 36 * U, 24); ryan.pose(calm(ryan)); p.also(p.tween({ targets: ryan, tilt: -84, x: Math.max(26 * U, rx - 14 * U), duration: 260, ease: 'Quad.In' })); { const c = { v: amp }; p.also(p.tween({ targets: c, v: 7, duration: 1100, onUpdate: () => { amp = c.v; } })); }
    await p.wait(280); burst(f, p, ryan.x, ryan.y, SNOWY); await line(f, p, lana, 'BAWK! Daddy fell down!', 1700); await p.tween({ targets: ryan, tilt: 0, duration: 320, ease: 'Back.Out' }); on = false; await ride; await line(f, p, ryan, "I'm good. I meant to do that.", 1800);
  } else {
    await p.each(() => Math.sin(t) > .9); on = false; await ride; p.also(p.tween({ targets: tire, angle: { from: tire.angle, to: 0 }, duration: 900, ease: 'Elastic.Out' })); f.say(lana, 'I can FLYYY!', 1100); lana.tilt = 0; lana.size = 1; p.also(p.tween({ targets: lana, tilt: 360, duration: 640 })); await leap(p, lana, px + 46 * U, o.y + 7 * U, 0, 120, 640); lana.tilt = 0; burst(f, p, lana.x, lana.y, SNOWY, 30); lana.pose(calm(lana)); await p.wait(350);
    lana.pose(glad(lana)); await line(f, p, lana, '*proud little bawk*', 1500); ryan.pose(calm(ryan)); await line(f, p, ryan, 'Do NOT tell your mother.', 1700);
  }
  lana.lift = lana.tilt = 0; lana.size = 1; lana.y = o.y + 6 * U; tire.setAngle(0); await homeAll(f, p, [lana, ryan]);
}

async function sled(f: Farm, p: Play, o: Img): Promise<void> {
  const { U } = f, van = f.actor('vanessa')!, lana = f.actor('lana')!, x0 = o.x, sh = o.getData('sh') as Img, flip = o.flipX, end = turn('sled', 2);
  // Whichever way has the longer clear run.
  const run = (d: number) => { let k = 0; while (k < 150 && f.free(x0 + d * (k + 45) * U, o.y, o)) k += 10; return k; }, l = run(-1), r = run(1), d = l >= r ? -1 : 1, far = Math.max(40, l, r) * U;
  p.undo(() => { if (o.active) { o.setX(x0).setFlipX(flip).setAngle(0); sh.setX(x0); } }); f.film(() => [o.x, o.y - 34 * U, 1.45]);
  await Promise.all([f.go(p, van, x0 - d * 8 * U, o.y + 5 * U, gait(van)), f.go(p, lana, x0 + d * 16 * U, o.y + 5 * U, crawl(300))]); o.setFlipX(d > 0);
  const aboard = (who: Actor[]) => { if (who.includes(van)) { van.x = o.x - d * 7 * U; van.y = o.y + 2; van.lift = 15 * U; } if (who.includes(lana)) { lana.x = o.x + d * 13 * U; lana.y = o.y + 4; lana.lift = 15 * U; } sh.setX(o.x); };
  van.pose(as('vanessa', 'sit'), d < 0); await leap(p, van, x0 - d * 7 * U, o.y + 2, 15 * U, 30, 260); van.pose(as('vanessa', 'sit'), d < 0); lana.size = .86; await leap(p, lana, x0 + d * 13 * U, o.y + 4, 15 * U, 40, 280); lana.pose(calm(lana), d < 0);
  await line(f, p, van, 'Hold on tight. Three, two...', 1500); f.say(lana, 'BAWK!', 700); await p.tween({ targets: o, x: x0 - d * 7 * U, duration: 320, ease: 'Sine.Out', onUpdate: () => aboard([van, lana]) });
  lana.pose(glad(lana), d < 0); van.pose(as('vanessa', 'yay'), d < 0); f.say(van, 'WHEEEEEE!', 1300); sfx.giggle(); let puff = 0;
  await p.tween({ targets: o, x: x0 + d * far, duration: 900 + far * 2.4, ease: 'Quad.In', onUpdate: () => { aboard([van, lana]); if (++puff % 7 === 0) burst(f, p, o.x - d * 22 * U, o.y, SNOWY, 4, 120); } });
  if (end === 0) {
    sfx.boom(); burst(f, p, o.x + d * 26 * U, o.y, SNOWY, 40, 330); p.also(p.tween({ targets: o, angle: d * 9, duration: 120, yoyo: true })); const fly = (a: Actor, x: number, y: number, ms: number) => { p.also(p.tween({ targets: a, tilt: d * 360, duration: ms })); return leap(p, a, x, y, 0, 100, ms); }, clamp = (x: number) => Math.max(24 * U, Math.min(876 * U, x));
    lana.size = 1; await Promise.all([fly(van, clamp(o.x + d * 32 * U), o.y + 12 * U, 620), fly(lana, clamp(o.x + d * 60 * U), o.y + 8 * U, 700)]); van.tilt = lana.tilt = 0; burst(f, p, van.x, van.y, SNOWY); burst(f, p, lana.x, lana.y, SNOWY); van.pose(as('vanessa', 'sit'), d > 0); lana.pose(calm(lana)); await p.wait(500);
    lana.pose(glad(lana)); await line(f, p, lana, 'AGAIN!', 1200); await line(f, p, van, 'Mommy needs a second.', 1800);
  } else { await line(f, p, van, 'We stopped. We actually stopped!', 1700); lana.pose(calm(lana)); p.also(p.tween({ targets: lana, tilt: d * 80, duration: 420, ease: 'Quad.In' })); await leap(p, lana, o.x + d * 34 * U, o.y + 9 * U, 0, 24, 460); burst(f, p, lana.x, lana.y, SNOWY); await line(f, p, lana, '*plop*', 1000); lana.tilt = 0; await line(f, p, van, 'So close.', 1200); }
  // Vanessa pulls it back, and guess who rides.
  van.lift = van.tilt = 0; lana.size = .86; const back = x0 + (o.x > x0 ? -1 : 1) * 30 * U; await van.follow(p, [[van.x, van.y], [o.x - d * 30 * U, o.y + 5 * U]], gait(van)); await leap(p, lana, o.x, o.y + 4, 15 * U, 40, 300); lana.pose(calm(lana), d > 0); o.setFlipX(d < 0); let on = true;
  p.also(p.each(() => { if (on) { o.x = d > 0 ? Math.max(x0, van.x + 30 * U) : Math.min(x0, van.x - 30 * U); lana.x = o.x; lana.y = o.y + 4; lana.lift = 15 * U; sh.setX(o.x); } return !on; })); await van.follow(p, [[van.x, van.y], [back, o.y + 5 * U]], { ...gait(van), speed: 260 }); on = false; o.x = x0; sh.setX(x0); o.setFlipX(flip);
  lana.size = 1; await leap(p, lana, x0, o.y + 7 * U, 0, 30, 240); await homeAll(f, p, [van, lana]);
}

async function fort(f: Farm, p: Play, o: Img): Promise<void> {
  const { U } = f, lana = f.actor('lana')!, ryan = f.actor('ryan')!, d = side(f, ryan, o, 84 * U, 8 * U), rx = o.x + d * 84 * U, ry = o.y + 8 * U, hy = o.y - 20 * U, end = turn('fort', 2), ace = end === 1 ? spare(f, 'ace') : null;
  f.film(() => [o.x + d * 38 * U, o.y - 32 * U, 1.5]); await f.go(p, lana, o.x + d * 4 * U, hy, crawl(320)); lana.pose(calm(lana), d < 0); lana.size = .86; lana.lift = -16 * U; f.say(lana, '*giggle giggle*', 1300); sfx.giggle();
  await f.go(p, ryan, rx, ry, gait(ryan)); ryan.pose(calm(ryan), d > 0); await line(f, p, ryan, 'Lana? Where did you go?', 1500);
  const up = async () => { lana.pose(glad(lana), d < 0); await p.tween({ targets: lana, lift: 11 * U, duration: 170, ease: 'Back.Out' }); }, duck = () => p.tween({ targets: lana, lift: -16 * U, duration: 200, ease: 'Sine.In' }), face = (): [number, number] => [ryan.x, ryan.y - 48 * U], lob = async () => { await up(); await toss(f, p, [lana.x, lana.top + 20], face); f.poof(...face(), 24); sfx.ice(); ryan.pose(as('ryan', 'splat')); p.also(ryan.hop(p, 1, 16, 90)); };
  await lob(); p.also(duck()); await line(f, p, ryan, 'HEY! Who threw that?!', 1600); f.say(lana, '*giggle*', 900); await p.wait(700);
  ryan.pose(as('ryan', 'throw'), d > 0); await line(f, p, ryan, 'Oh, it is ON.', 1300); lana.hush(); const hand = (): [number, number] => [ryan.x + d * 24 * U, ryan.y - 54 * U];
  if (ace) {
    p.join(ace); const ax = o.x + d * 32 * U; await f.go(p, ace, ax, o.y + 12 * U, { ...ACE, speed: 520 }); ace.pose('ace_1', d < 0); p.also(p.wait(230).then(() => ace.hop(p, 1, 74, 260))); await toss(f, p, hand(), () => [ace.x, ace.top + 24], 60, 520); sfx.make(); burst(f, p, ace.x, ace.top + 20, SNOWY); await p.wait(300);
    ryan.pose(calm(ryan), d > 0); await line(f, p, ace, '*CHOMP* (Got it!)', 1500); await up(); await line(f, p, lana, 'BAWK! Good boy, Ace!', 1500);
  } else {
    await toss(f, p, hand(), () => [o.x + d * 14 * U, o.y - 30 * U], 70, 520); sfx.ice(); burst(f, p, o.x + d * 14 * U, o.y - 30 * U, SNOWY, 26); p.also(p.tween({ targets: o, angle: { from: -1.5, to: 1.5 }, duration: 60, yoyo: true, repeat: 2, onComplete: () => o.setAngle(0) })); p.undo(() => { if (o.active) o.setAngle(0); }); await p.wait(250); await up(); await line(f, p, lana, 'MISSED!', 1000);
    for (let i = 0; i < 3; i++) { await lob(); await p.wait(120); } await line(f, p, ryan, 'Okay! I give up! You win!', 1700); lana.pose(glad(lana)); sfx.bawk(); f.say(lana, '*victory bawk*', 1300); await p.tween({ targets: lana, lift: 20 * U, duration: 130, yoyo: true, repeat: 2, ease: 'Sine.Out' }); await p.wait(500);
  }
  lana.lift = 0; lana.size = 1; await homeAll(f, p, [ryan, lana, ace]);
}

async function hay(f: Farm, p: Play, o: Img): Promise<void> {
  const { U } = f, ace = f.actor('ace')!, h = o.displayHeight, d = side(f, ace, o, 62 * U, 3 * U), end = turn('hay', 2), top = o.y - h * .6; f.film(() => [o.x + d * 12 * U, o.y - 34 * U, 1.7]);
  await f.go(p, ace, o.x + d * 62 * U, o.y + 3 * U, ACE); ace.pose('ace_1', d > 0); f.say(ace, '(Is that... HAY?)', 1200); await p.wait(900); p.also(p.tween({ targets: ace, tilt: { from: -5, to: 5 }, duration: 80, yoyo: true, repeat: 3 })); await p.wait(650); ace.tilt = 0;
  sfx.woof(); await ace.follow(p, [[ace.x, ace.y], [o.x + d * 42 * U, o.y + 3 * U]], { ...ACE, speed: 560 }); ace.pose('ace_3', d > 0); await leap(p, ace, o.x, o.y + 2, h * .55, 120, 520); ace.hidden = true; sfx.boom(); burst(f, p, o.x, top, STRAW, 46, 380); p.undo(() => { if (o.active) o.setAngle(0); });
  const shake = () => p.tween({ targets: o, angle: { from: -2, to: 2 }, duration: 70, yoyo: true, repeat: 3, onComplete: () => o.setAngle(0) }); await shake(); await p.wait(600); burst(f, p, o.x, top, STRAW, 14); await shake(); await p.wait(300);
  // Out of the top, wearing it.
  ace.hidden = false; ace.sh.setVisible(false); ace.pose('ace_pop', false); ace.y = o.y - 4; ace.lift = h * .5; burst(f, p, o.x, o.y - h, STRAW, 30, 300); sfx.make(); await p.tween({ targets: ace, lift: h * .8, duration: 240, ease: 'Back.Out' }); await line(f, p, ace, '*WOOF!* (Best. Pile. Ever.)', 1800);
  if (end === 1) { await p.tween({ targets: ace, lift: h * .5, duration: 200 }); ace.hidden = true; await shake(); await p.wait(500); ace.hidden = false; ace.sh.setVisible(false); await p.tween({ targets: ace, lift: h * .8, duration: 200, ease: 'Back.Out' }); burst(f, p, o.x, o.y - h, STRAW, 20); await line(f, p, ace, "(Found Ryan's other sock!)", 1700); }
  ace.sh.setVisible(true); ace.pose('ace_hay', d > 0); ace.y = o.y + 4; await leap(p, ace, o.x + d * 50 * U, o.y + 6 * U, 0, 60, 420); ace.pose('ace_hay', false); await line(f, p, ace, '(How do I look?)', 1500);
  ace.pose('ace_shake', d > 0); sfx.woof(); for (let i = 0; i < 4; i++) { burst(f, p, ace.x, ace.y - 22 * U, STRAW, 12, 260); await p.tween({ targets: ace, tilt: { from: -5, to: 5 }, duration: 75, yoyo: true, repeat: 1 }); } ace.tilt = 0; await p.wait(250); await homeAll(f, p, [ace]);
}

async function doghouse(f: Farm, p: Play, o: Img): Promise<void> {
  const { U } = f, sam = f.actor('sam')!, dx = o.x - .12 * o.displayWidth, step = .16 * o.displayHeight, k = .66, taken = turn('doghouse', 2) === 1; f.film(() => [o.x, o.y - 26 * U, 1.9]);
  // Somebody got here first.
  const pip = taken ? p.prop(f.pic('piper_head', dx, o.y + 1 - step)).setDepth(o.depth + 1) : null; if (pip) pip.setScale(pip.scaleX * k);
  sam.pose('sam_wake'); await sam.hop(p, 1, 8, 90); await f.go(p, sam, dx - (taken ? 34 * U : 0), o.y + 7 * U, TROT);
  if (pip) {
    sam.pose('sam_sulk', true); await line(f, p, sam, "(That's my house.)", 1500); const says = async (t: string, ms: number) => { sam.hush(); f.caw({ o: pip, size: pip.displayHeight, mode: '', t: 0, tx: 0, ty: 0 }, t, ms); await p.wait(ms + 60); };
    sfx.bark(); p.also(p.tween({ targets: pip, y: pip.y - 6, duration: 120, yoyo: true, repeat: 1 })); await says("Piper: \"It's MY house now.\"", 1900); sam.pose('sam_sulk', false); await line(f, p, sam, '(Every single time.)', 1600); await p.wait(300); await says('Piper: "...It smells like dog in here."', 1900);
    // Off she goes.
    pip.setTexture('piper_1').setScale(36 * U / pip.height).setPosition(dx, o.y + 5 * U).setDepth(10 + o.y + 5 * U).setFlipX(false); sfx.bark(); f.poof(dx, o.y - 8 * U, 22); const away = dx - 900; p.also(p.tween({ targets: pip, y: pip.y - 14, duration: 130, yoyo: true, repeat: 9 })); await p.tween({ targets: pip, x: away, alpha: { from: 1, to: 0, delay: 900, duration: 400 }, duration: 1300 }); await f.go(p, sam, dx, o.y + 7 * U, TROT);
  }
  await leap(p, sam, dx, o.y + 3, step, 26, 260); sam.hidden = true; p.also(p.tween({ targets: o, angle: { from: -1, to: 1 }, duration: 70, yoyo: true, repeat: 2, onComplete: () => o.setAngle(0) })); p.undo(() => { if (o.active) o.setAngle(0); }); await p.wait(550);
  sam.hidden = false; sam.sh.setVisible(false); sam.size = k; sam.x = dx; sam.y = o.y + 2; sam.lift = step - 6; sam.pose('sam_head', false); await p.tween({ targets: sam, lift: step + 2, duration: 220, ease: 'Back.Out' }); await line(f, p, sam, '(Home sweet home.)', 1500);
  for (let i = 0; i < 2; i++) { f.say(sam, i ? '*snore*' : 'Zzzzz...', 1400); await p.tween({ targets: sam, size: k * 1.05, duration: 700, yoyo: true, ease: 'Sine.InOut' }); } await p.wait(200);
  sam.size = 1; sam.sh.setVisible(true); sam.pose('sam_stretch', false); await leap(p, sam, dx, o.y + 7 * U, 0, 20, 240); await p.wait(450); await homeAll(f, p, [sam]);
}

async function scope(f: Farm, p: Play, o: Img): Promise<void> {
  const { U, scene } = f, van = f.actor('vanessa')!, ryan = f.actor('ryan')!, end = turn('scope', 2), low = o.y > 190 * U, hx = low ? o.x : o.x + (o.x < 450 * U ? 118 : -118) * U, hy = low ? o.y - 138 * U : 84 * U; f.film(() => [low ? o.x : (o.x + hx) / 2, o.y - 88 * U, 1.2]);
  await Promise.all([f.go(p, van, o.x - 38 * U, o.y + 3 * U, gait(van)), f.go(p, ryan, o.x + 40 * U, o.y + 3 * U, gait(ryan))]); van.pose(as('vanessa', 'w1'), false); ryan.pose(calm(ryan), true); await van.hop(p, 1, 6, 90);
  // The sky goes dark behind them, not on them.
  const sky = p.prop(scene.add.rectangle(o.x, hy, 6000, 6000, 0x0d1633, 0)).setDepth(5400), d0 = o.depth; van.front = ryan.front = 5500; o.setDepth(5500 + o.y); p.undo(() => { if (o.active) o.setDepth(d0); }); await p.tween({ targets: sky, fillAlpha: .8, duration: 600 });
  const talk = async (a: Actor, t: string, ms: number) => { const w = line(f, p, a, t, ms); a.words?.setDepth(9000); await w; };
  if (end === 0) { await talk(van, 'Ooh. Is that one a planet?', 1700); await talk(ryan, "That's an airplane.", 1500); } else { await talk(ryan, 'See that one? The Big Chicken.', 1900); await talk(van, 'You mean the Big Dipper.', 1700); await talk(ryan, 'I know what I said.', 1500); }
  const st: Img[] = []; for (let i = 0; i < 34; i++) { const t = i / 34 * Math.PI * 2, x = 16 * Math.sin(t) ** 3, y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)), s = p.prop(scene.add.image(hx + x * 6.6, hy + y * 5.8, 'fx_spark')).setDepth(5401).setScale(0).setTint(0xfff1b0); st.push(s); p.also(p.wait(i * 40).then(() => p.tween({ targets: s, scale: .55, duration: 300, ease: 'Back.Out' }))); }
  await p.wait(1500); p.also(p.tween({ targets: st, alpha: .55, duration: 260, yoyo: true, repeat: 5 })); van.pose(as('vanessa', 'yay')); await talk(van, 'Look! The stars made a heart!', 1900); await talk(ryan, 'I called ahead.', 1700); await p.wait(200);
  p.also(p.tween({ targets: st, alpha: 0, duration: 500 })); await p.tween({ targets: sky, fillAlpha: 0, duration: 600 }); van.front = ryan.front = 0; o.setDepth(d0); await homeAll(f, p, [van, ryan]);
}

/** Whoever is around comes to dance. */
async function dance(f: Farm, p: Play, o: Img): Promise<void> {
  const { U } = f, end = turn('stage', 2), all = [f.actor('ryan')!, f.actor('lana')!]; for (const w of ['vanessa', 'ace']) { const a = spare(f, w); if (a) { p.join(a); all.push(a); } } f.film(() => [o.x, o.y - 48 * U, 1.45]);
  const at: Record<string, number> = { ryan: -34, vanessa: 28, lana: -4, ace: 50 }, y = (a: Actor) => o.y + (a.who === 'lana' || a.who === 'ace' ? 4 : 2) * U, up = (a: Actor) => (a.who === 'lana' || a.who === 'ace' ? 22 : 28) * U, k = .78;
  await Promise.all(all.map(async a => { await f.go(p, a, o.x + at[a.who] * U, o.y + 7 * U, gait(a)); a.size = k; await leap(p, a, o.x + at[a.who] * U, y(a), up(a), 40, 300); a.pose(calm(a), false); }));
  const glitter = p.prop(f.scene.add.particles(o.x, o.y - 84 * U, 'fx_spark', { lifespan: 1100, speedX: { min: -190, max: 190 }, speedY: { min: 20, max: 170 }, scale: { start: .32, end: 0 }, frequency: 60, tint: [0xffd35c, 0xff8f7a, 0x8fd6ff, 0xffffff] })).setDepth(o.depth + 600); await line(f, p, all[0], 'Everybody ready? Chicken wings!', 1500); f.say(all[1], '*BAWK BAWK BAWK BAWK!*', 1500); if (all[1].words) all[1].words.y -= 52 * U;
  for (let b = 0; b < 16; b++) { sfx.cluck([0, 0, 2, 4, 4, 2, 0, -3][b % 8]); const l = b % 2 === 0, big = b % 4 === 3; all.forEach((a, i) => { a.pose(big ? glad(a) : a.who === 'ace' ? 'ace_2' : calm(a), a.who === 'ace' ? i % 2 === 0 !== l : l); a.tilt = l ? -8 : 8; const c = { v: 0 }, x = o.x + at[a.who] * U; p.also(p.tween({ targets: c, v: Math.PI, duration: 300, onUpdate: () => { a.lift = up(a) + Math.sin(c.v) * (big ? 34 : 14); a.x = x + (b % 8 < 4 ? 1 : -1) * Math.sin(c.v) * 10; } })); }); await p.wait(330); }
  all.forEach(a => { a.tilt = 0; a.lift = up(a); a.pose(glad(a), false); }); glitter.explode(40); glitter.stop(); f.stars(o.x, o.y - 70 * U);
  if (end === 0) { const r = all[0]; f.say(r, 'And the big finish!', 1000); for (let i = 0; i < 6; i++) { r.pose(calm(r), i % 2 === 0); await p.wait(120); } r.pose(calm(r)); await p.tween({ targets: r, tilt: -86, duration: 260, ease: 'Quad.In' }); sfx.boom(); await line(f, p, r, '...Nobody saw that.', 1700); r.tilt = 0; } else { await line(f, p, all[1], '*BAWK!* (One more song!)', 1600, 44 * U); await line(f, p, all[0], 'My knees say no.', 1500); }
  for (const a of all) { a.size = 1; p.also(leap(p, a, a.x, o.y + 7 * U, 0, 24, 260)); } await p.wait(290); await homeAll(f, p, all);
}

/** Lana's stand. Everybody gets a turn as the customer. */
async function cocoa(f: Farm, p: Play, o: Img): Promise<void> {
  const { U } = f, lana = f.actor('lana')!, order = ['ryan', 'vanessa', 'ace'], t0 = turn('cocoa', 3), c = order.map((_, i) => spare(f, order[(t0 + i) % 3])).find(a => a)!; if (!c) { await line(f, p, lana, 'BAWK?', 900); return; } p.join(c); f.film(() => [o.x, o.y - 30 * U, 1.7]);
  await Promise.all([f.go(p, lana, o.x - 12 * U, o.y + 5 * U, crawl(320)).then(() => lana.pose(glad(lana), false)), f.go(p, c, o.x + 46 * U, o.y + 5 * U, gait(c)).then(() => c.pose(c.who === 'ace' ? 'ace_0' : calm(c), true))]); sfx.giggle(); await line(f, p, lana, 'Hot cocoa! Payment in hugs!', 1800);
  await line(f, p, c, { ryan: 'One, please. Extra marshmallows.', vanessa: 'One for the hardest working mommy?', ace: '(One bowl, please.)' }[c.who]!, 1800);
  const g = p.prop(f.scene.add.graphics()).setDepth(4100); g.fillStyle(0x6b3a2a).fillRoundedRect(-13, -15, 26, 28, 6).lineStyle(5, 0x4a2230).strokeCircle(16, -1, 8); g.fillStyle(0xe05a4a).fillRoundedRect(-11, -12, 22, 23, 5).fillStyle(0x5a3020).fillEllipse(0, -12, 21, 7).fillStyle(0xffffff).fillCircle(-4, -14, 4).fillCircle(4, -13, 4);
  const to = (): [number, number] => [c.x - 14 * U, c.y - (c.who === 'ace' ? 20 : 34) * U], q = { t: 0 }, sx = o.x + 6 * U, sy = o.y - 20 * U; p.also(lana.hop(p, 1, 14, 130)); await p.tween({ targets: q, t: 1, duration: 620, ease: 'Sine.InOut', onUpdate: () => { const [x, y] = to(); g.setPosition(sx + (x - sx) * q.t, sy + (y - sy) * q.t - Math.sin(q.t * Math.PI) * 26); } });
  await line(f, p, c, c.who === 'ace' ? '*slurp slurp slurp*' : '*slurrrp* Ahh.', 1500); g.setVisible(false); c.pose(glad(c), true); await p.wait(250); await line(f, p, lana, "That'll be one hug.", 1300);
  c.pose(c.who === 'ace' ? 'ace_1' : c.who === 'ryan' ? as('ryan', 'push') : as('vanessa', 'w1'), true); await p.tween({ targets: c, x: o.x + 13 * U, y: o.y + 7 * U, duration: 420, ease: 'Sine.InOut' }); hearts(f, p, (c.x + lana.x) / 2, c.top, 4); sfx.star(); p.also(p.tween({ targets: c, tilt: -7, duration: 300, yoyo: true, hold: 700 })); await p.tween({ targets: lana, tilt: 7, duration: 300, yoyo: true, hold: 700 });
  if (c.who === 'ryan') { c.pose(calm(c), true); await line(f, p, c, 'Can I buy ten more?', 1500); } else if (c.who === 'vanessa') { c.pose(calm(c), true); await line(f, p, c, 'Best cocoa in Chicken Town.', 1700); } else { p.also(c.hop(p, 3, 16, 120)); await line(f, p, lana, 'BAWK! Ace licked me!', 1500); } await homeAll(f, p, [c, lana]);
}

// ---------- small moments ----------
async function tree(f: Farm, p: Play, o: Img): Promise<void> {
  const { U } = f, van = f.actor('vanessa')!; f.film(() => [o.x, o.y - 46 * U, 1.6]); await f.go(p, van, o.x - 38 * U, o.y + 4 * U, gait(van)); van.pose(calm(van)); p.undo(() => { if (o.active) o.setAngle(0); }); await line(f, p, van, 'Is it crooked?', 1300);
  for (const [a, t] of [[-4, '...Now it is.'], [3, 'Other way.'], [0, 'Perfect.']] as [number, string][]) { van.pose(as('vanessa', 'w1'), false); await p.tween({ targets: o, angle: a, duration: 260, ease: 'Back.Out' }); burst(f, p, o.x, o.y - 70 * U, SNOWY, 8, 60); if (!a) { van.pose(as('vanessa', 'yay')); f.stars(o.x, o.y - o.displayHeight); sfx.star(); } await line(f, p, van, t, 1150); } await homeAll(f, p, [van]);
}
async function arch(f: Farm, p: Play, o: Img): Promise<void> {
  const { U } = f, ryan = f.actor('ryan')!, van = f.actor('vanessa')!; f.film(() => [o.x, o.y - 38 * U, 1.75]); await Promise.all([f.go(p, ryan, o.x - 19 * U, o.y + 3 * U, gait(ryan)), f.go(p, van, o.x + 19 * U, o.y + 3 * U, gait(van))]); ryan.pose(as('ryan', 'w1'), false); van.pose(as('vanessa', 'w1'), true);
  await line(f, p, van, "There's no mistletoe up there.", 1800); await line(f, p, ryan, 'Says who?', 1100); p.also(p.tween({ targets: ryan, tilt: 6, x: ryan.x + 6 * U, duration: 380, yoyo: true, hold: 900, ease: 'Sine.InOut' })); p.also(p.tween({ targets: van, tilt: -6, x: van.x - 6 * U, duration: 380, yoyo: true, hold: 900, ease: 'Sine.InOut' })); await p.wait(400); hearts(f, p, o.x, van.top, 5); sfx.star(); f.say(van, '*smooch*', 1000); await p.wait(1700); await homeAll(f, p, [ryan, van]);
}
async function lantern(f: Farm, p: Play, o: Img): Promise<void> {
  const { U } = f, ryan = f.actor('ryan')!, d = side(f, ryan, o, 34 * U, 4 * U), g = f.glow(); f.film(() => [o.x, o.y - 36 * U, 1.7]); p.undo(() => { if (g?.active) g.setVisible(true); if (o.active) o.clearTint().setAngle(0); });
  const dark = (y: boolean) => { g?.setVisible(!y); if (y) o.setTint(0x9a96b8); else o.clearTint(); }; for (const y of [true, false, true]) { dark(y); await p.wait(130); } await f.go(p, ryan, o.x + d * 34 * U, o.y + 4 * U, gait(ryan)); ryan.pose(calm(ryan), d > 0); await line(f, p, ryan, "Hang on. I'm a professional.", 1700);
  for (let i = 0; i < 2; i++) { ryan.pose(as('ryan', 'push'), d > 0); sfx.tap(); await p.tween({ targets: o, angle: -d * 3, duration: 90, yoyo: true }); await p.wait(260); } dark(false); f.stars(o.x, o.y - o.displayHeight * .6); sfx.star(); ryan.pose(glad(ryan), d > 0); await line(f, p, ryan, 'I hit it. That fixed it.', 1700); await homeAll(f, p, [ryan]);
}
async function cart(f: Farm, p: Play, o: Img): Promise<void> {
  const { U } = f, van = f.actor('vanessa')!, d = side(f, van, o, 44 * U, 4 * U); f.film(() => [o.x, o.y - 34 * U, 1.75]); await f.go(p, van, o.x + d * 44 * U, o.y + 4 * U, gait(van)); van.pose(as('vanessa', 'w1'), d > 0); p.also(p.tween({ targets: van, tilt: -d * 9, duration: 420, yoyo: true, hold: 900, ease: 'Sine.InOut' })); await line(f, p, van, '*sniiiff* Smells like spring.', 1800);
  van.pose(calm(van), d > 0); await line(f, p, van, 'Ah... ahh...', 1000); van.pose(as('vanessa', 'yay'), d > 0); burst(f, p, o.x, o.y - 38 * U, [0xd8362f, 0xf4b52e, 0xfff3d0, 0xff8f7a], 46, 380); sfx.boom(); p.also(van.hop(p, 1, 20, 100)); await line(f, p, van, '...CHOO!', 1200); van.pose(calm(van), d > 0); await line(f, p, van, 'Worth it.', 1200); await homeAll(f, p, [van]);
}
/** Real cardinals, who land, eat and do not like dogs. */
async function feeder(f: Farm, p: Play, o: Img): Promise<void> {
  const { U } = f, van = f.actor('vanessa')!, d = side(f, van, o, 46 * U, 4 * U), end = turn('feeder', 2), ace = end === 0 ? spare(f, 'ace') : null; f.film(() => [o.x, o.y - 42 * U, 1.7]);
  const fly = async (b: Img, x: number, y: number, ms: number) => { b.setFlipX(x < b.x); let t = 0, on = true; p.also(p.each(dt => { t += dt; if (on) b.setTexture(t % 200 < 100 ? 'bird_up' : 'bird_down'); return !on; })); await p.tween({ targets: b, x, y, duration: ms, ease: 'Sine.InOut' }); on = false; b.setTexture('bird_sit'); };
  const birds = [-1, 1, 1].map((k, i) => p.prop(f.pic('bird_sit', o.x + k * (170 + i * 20) * U, o.y - (120 + i * 18) * U)).setDepth(o.depth + 2).setVisible(false)), roof: [number, number][] = [[-13, 56], [12, 58], [27, 46]]; await f.go(p, van, o.x + d * 46 * U, o.y + 4 * U, gait(van)); van.pose(calm(van), d > 0); f.say(van, 'Shhh. Here they come.', 1700);
  await Promise.all(birds.map((b, i) => p.wait(i * 330).then(() => fly(b.setVisible(true), o.x + roof[i][0] * U, o.y - roof[i][1] * U, 1300)))); birds.forEach(b => b.setFlipX(b.x > o.x)); sfx.peep(); for (let n = 0; n < 6; n++) { birds[n % 3].setTexture(n % 2 ? 'bird_sit' : 'bird_peck'); await p.wait(200); } birds.forEach(b => b.setTexture('bird_sit'));
  const off = () => Promise.all(birds.map((b, i) => fly(b, o.x + (i - 1 || .6) * 260 * U, o.y - (150 + i * 20) * U, 1200).then(() => b.setVisible(false))));
  if (ace) { p.join(ace); await f.go(p, ace, o.x - d * 44 * U, o.y + 8 * U, { ...ACE, speed: 520 }); ace.pose('ace_1', d < 0); sfx.woof(); f.say(ace, '*WOOF!* (BIRDS! HI BIRDS!)', 1500); p.also(ace.hop(p, 2, 26, 130)); await off(); await line(f, p, van, 'ACE.', 1100); ace.pose('ace_0', d < 0); await line(f, p, ace, '(They had to go home, I guess.)', 1800); }
  else { await fly(birds[0], van.x, van.top + 6 * U, 700); birds[0].setDepth(4200); sfx.peep(); await p.wait(500); await line(f, p, van, '...Is it on my head?', 1700, 16 * U); await line(f, p, van, "Nobody move. I'm a princess.", 1900, 16 * U); await off(); } await homeAll(f, p, [van, ace]);
}
async function barn(f: Farm, p: Play, o: Img): Promise<void> {
  const { U } = f, ryan = f.actor('ryan')!, end = turn('barn', 2); f.film(() => [o.x - 24 * U, o.y - 46 * U, 1.45]); await f.go(p, ryan, o.x - 50 * U, o.y + 9 * U, gait(ryan)); ryan.pose(as('ryan', 'push'), false); p.undo(() => { if (o.active) o.setAngle(0); });
  for (let i = 0; i < 2; i++) { sfx.tap(); await p.tween({ targets: ryan, x: ryan.x + 4 * U, duration: 80, yoyo: true }); } await line(f, p, ryan, '*knock knock*', 1000); await p.wait(300); ryan.hush(); p.also(p.tween({ targets: o, angle: { from: -.7, to: .7 }, duration: 80, yoyo: true, repeat: 3, onComplete: () => o.setAngle(0) })); sfx.howl(); const c = { o, size: o.displayHeight * .62, mode: '', t: 0, tx: 0, ty: 0 }; f.caw(c, end ? '*...bawk?*' : '*MOOOOO!*', 1400); await p.wait(1450);
  ryan.pose(calm(ryan), false); await line(f, p, ryan, end ? "Wrong house, buddy. Coop's over there." : "We don't have a cow.", 1700); if (!end) { await p.wait(350); await line(f, p, ryan, '...Do we have a cow?', 1600); } await homeAll(f, p, [ryan]);
}
/** Vanessa throws feed and every chicken nearby comes running. */
async function coop(f: Farm, p: Play, o: Img): Promise<void> {
  const { U } = f, van = f.actor('vanessa')!, x = o.x + 46 * U, y = o.y + 13 * U; f.film(() => [o.x + 14 * U, o.y - 24 * U, 1.6]); await f.go(p, van, x, y, gait(van)); van.pose(calm(van), true); f.say(van, 'Chicken, chicken, chicken!', 1500); const seeds = [0xe9b949, 0xc9952e, 0xf6e2a0]; await p.wait(500); burst(f, p, x - 16 * U, y - 22 * U, seeds, 24, 180); p.also(van.hop(p, 1, 10, 110));
  const flock = [...f.hens].sort((a, b) => Math.hypot(a.o.x - x, a.o.y - y) - Math.hypot(b.o.x - x, b.o.y - y)).slice(0, 5); p.undo(() => flock.forEach(h => { h.v = undefined; h.mode = 'idle'; h.t = 800; }));
  flock.forEach((h, i) => { h.mode = 'walk'; h.t = 9000; h.v = 250; h.tx = x - (24 + (i % 3) * 17) * U; h.ty = y + (4 + Math.floor(i / 3) * 11 + (i % 2) * 3) * U; }); let ms = 0; await p.each(dt => (ms += dt) > 3600 || flock.every(h => Math.hypot(h.o.x - h.tx, h.o.y - h.ty) < 8)); sfx.bawk(); van.hush();
  flock.forEach(h => { h.v = undefined; h.mode = 'peck'; h.t = 2600; }); f.caw([...flock].sort((a, b) => a.o.x - b.o.x)[0], '(Snacks!)', 1300); await p.wait(1700); burst(f, p, x - 16 * U, y - 22 * U, seeds, 18, 160); await line(f, p, van, "One at a time, ladies.", 1700); await homeAll(f, p, [van]);
}

/** Everything on the farm that gets the family going. need: who has to be free for it. */
export const MOMENTS: Record<string, { need: string[]; play: (f: Farm, p: Play, o: Img) => Promise<void> }> = {
  fire: { need: ['ryan'], play: campfire }, bench: { need: ['ryan', 'vanessa'], play: bench }, swing: { need: ['lana', 'ryan'], play: swing }, sled: { need: ['vanessa', 'lana'], play: sled }, fort: { need: ['lana', 'ryan'], play: fort }, hay: { need: ['ace'], play: hay },
  doghouse: { need: ['sam'], play: doghouse }, scope: { need: ['vanessa', 'ryan'], play: scope }, stage: { need: ['ryan', 'lana'], play: dance }, cocoa: { need: ['lana'], play: cocoa }, tree: { need: ['vanessa'], play: tree }, arch: { need: ['ryan', 'vanessa'], play: arch },
  lantern: { need: ['ryan'], play: lantern }, cart: { need: ['vanessa'], play: cart }, feeder: { need: ['vanessa'], play: feeder }, barn: { need: ['ryan'], play: barn }, coop: { need: ['vanessa'], play: coop },
};
