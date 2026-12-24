// One place that knows about screen size, pixel density and the notch.
// The world is always 750 units tall; width follows the phone.
import Phaser from 'phaser';
export const H = 750;
export const view = { W: 1334, S: 1, dpr: 1, safe: { l: 0, r: 0, t: 0, b: 0 } };
let probe: HTMLElement;
export function measure(): void {
  if (!probe) { probe = document.createElement('div'); probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)'; document.body.append(probe); }
  const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight), u = h / H, cs = getComputedStyle(probe);
  view.dpr = Math.min(window.devicePixelRatio || 1, 3); view.S = h * view.dpr / H; view.W = w / u;
  view.safe = { l: parseFloat(cs.paddingLeft) / u, r: parseFloat(cs.paddingRight) / u, t: parseFloat(cs.paddingTop) / u, b: parseFloat(cs.paddingBottom) / u };
  // 1rem = 16 design units, held back on narrow (tablet / desktop window) shapes so panels always fit.
  document.documentElement.style.fontSize = `${Math.min(h / H, w / 1120) * 16}px`;
}
export function fitCamera(s: Phaser.Scene): void { s.cameras.main.setZoom(view.S); }
/** Swipes that start in this strip (about 30 screen points) belong to the iPhone: they pull down notifications. Nothing she swipes may live there. */
export const edgeTop = (): number => Math.max(view.safe.t, 30 * H / Math.max(1, innerHeight));
/** Where a DOM element sits, in this scene's world units. */
export function domToWorld(s: Phaser.Scene, el: Element): { x: number; y: number } { const r = el.getBoundingClientRect(); const p = s.cameras.main.getWorldPoint((r.left + r.width / 2) * view.dpr, (r.top + r.height / 2) * view.dpr); return { x: p.x, y: p.y }; }
export function worldToDom(s: Phaser.Scene, x: number, y: number): { x: number; y: number } { const c = s.cameras.main, v = c.worldView; return { x: (x - v.x) * c.zoom / view.dpr, y: (y - v.y) * c.zoom / view.dpr }; }
export const tween = (s: Phaser.Scene, cfg: object): Promise<void> => new Promise(res => { s.tweens.add({ ...(cfg as Phaser.Types.Tweens.TweenBuilderConfig), onComplete: () => res() }); });
export const wait = (s: Phaser.Scene, ms: number): Promise<void> => new Promise(res => { s.time.delayedCall(ms, () => res()); });

export interface Rect { l: number; t: number; r: number; b: number }
const over = (a: Rect, b: Rect): number => Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) * Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
/** Buttons and counters on screen right now, in screen points. Measured a few times a second, and only while somebody is talking. */
let hudAt = 0, hudBoxes: Rect[] = [];
function hud(): Rect[] {
  if (performance.now() - hudAt > 200) { hudAt = performance.now(); hudBoxes = [...document.querySelectorAll<HTMLElement>('.hud .pill,.hud .btn,.hud .round,.hud .todo,.hud .ticket,.hud .banner,.hud .tray,.placing')].map(e => e.getBoundingClientRect()).filter(q => q.width > 0).map(q => ({ l: q.left - 4, t: q.top - 4, r: q.right + 4, b: q.bottom + 4 })); }
  return hudBoxes;
}
/** Speech bubble in the world. Every sound in the game gets one of these.
 *  It finds itself a clear place (on screen, off the buttons, off everybody's face) and keeps finding one while people and the camera move.
 *  To move the speaker, move its `at`. faces: world boxes no words may cover. */
export function bubble(s: Phaser.Scene, x: number, y: number, text: string, ms = 1500, size = 26, wrap = 330, /** Clear space kept at the top of the screen. */ roof = 14, faces?: () => Rect[]): Phaser.GameObjects.Container {
  const t = s.add.text(0, 0, text, { fontFamily: 'Grandstander Variable', fontStyle: '700', fontSize: `${size}px`, color: '#4a2230', align: 'center', wordWrap: { width: wrap }, resolution: view.S }).setOrigin(.5);
  const w = t.width + 34, h = t.height + 20, g = s.add.graphics(), tail = s.add.graphics(), cam = s.cameras.main, at = { x, y, up: 0 };
  g.fillStyle(0x4a2230, .22).fillRoundedRect(-w / 2 + 2, -h / 2 + 6, w, h, 20);
  g.fillStyle(0xffffff).fillRoundedRect(-w / 2, -h / 2, w, h, 20);
  tail.fillStyle(0xffffff).fillTriangle(-11, h / 2 - 2, 11, h / 2 - 2, 2, h / 2 + 16);
  // Places to try, in screen units from the top of the speaker's head: straight above first, then higher, then to one side.
  const beside = w / 2 + 62, spots: [number, number][] = [[0, 0], [0, 45], [0, 90], [0, 140], ...[.3, .5].flatMap(q => [[-q * w, 0], [q * w, 0], [-q * w, 60], [q * w, 60]] as [number, number][]), [-beside, -h / 2 - 24], [beside, -h / 2 - 24], [-beside, 40], [beside, 40], ...[-1.1, -.8, .8, 1.1].flatMap(q => [[q * w, 0], [q * w, 60]] as [number, number][])];
  const edge = (v: number, lo: number, hi: number) => lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)); let now = 0;
  const c = s.add.container(x, y, [g, t, tail]).setDepth(5000).setScale(0).setName('bubble').setData('at', at);
  const settle = (dt: number) => {
    // Words stay the same size on screen however far the camera is zoomed: k is one screen unit, in world units.
    const k = view.S / cam.zoom, mx = cam.scrollX + cam.width / 2, my = cam.scrollY + cam.height / 2, hw = cam.width / cam.zoom / 2, hh = cam.height / cam.zoom / 2, z = cam.zoom / view.dpr;
    const place = ([dx, up]: [number, number]): [number, number] => [edge(at.x + dx * k, mx - hw + (w / 2 + 14 + view.safe.l) * k, mx + hw - (w / 2 + 14 + view.safe.r) * k), edge(at.y - (at.up + up + h / 2) * k, my - hh + (h / 2 + roof + view.safe.t) * k, my + hh - (h / 2 + 20) * k)];
    const mates = s.children.list.filter(o => o.name === 'bubble' && o !== c && o.active && s.children.getIndex(o) < s.children.getIndex(c)).map(o => { const q = o as Phaser.GameObjects.Container, m = q.list[1] as Phaser.GameObjects.Text, a = (m.width + 40) / 2 * k, b = (m.height + 26) / 2 * k; return { l: q.x - a, r: q.x + a, t: q.y - b, b: q.y + b }; });
    const keep: [Rect, number][] = [...hud().map(q => [{ l: mx - hw + q.l / z, r: mx - hw + q.r / z, t: my - hh + q.t / z, b: my - hh + q.b / z }, 4] as [Rect, number]), ...mates.map(q => [q, 5] as [Rect, number]), ...(faces?.() ?? []).map(q => [q, 3] as [Rect, number]), [{ l: at.x - 34, r: at.x + 34, t: at.y + 8, b: at.y + 60 }, 3]];
    const cost = (q: [number, number]) => { const [px, py] = place(q), b = { l: px - w / 2 * k, r: px + w / 2 * k, t: py - h / 2 * k, b: py + h / 2 * k }; let n = Math.abs(px - at.x) / k * .35 + Math.max(0, at.y / k - at.up - h / 2 - py / k) * .8; for (const [r, m] of keep) { const o = over(b, r); if (o > 0) n += m * (60 + 600 * o / Math.max(1, Math.min((r.r - r.l) * (r.b - r.t), w * h * k * k))); } return n; };
    // Stay put unless somewhere else is clearly better, so words don't jitter.
    let best = now, least = cost(spots[now]) - (dt ? 60 : 0); spots.forEach((q, i) => { const n = cost(q); if (n < least) { least = n; best = i; } }); now = best;
    const [px, py] = place(spots[now]), e = dt ? 1 - Math.exp(-dt / 70) : 1; // Slide there, but never past the edge of the screen, even while the camera is moving.
    c.x = edge(c.x + (px - c.x) * e, mx - hw + (w / 2 + 14 + view.safe.l) * k, mx + hw - (w / 2 + 14 + view.safe.r) * k); c.y = edge(c.y + (py - c.y) * e, my - hh + (h / 2 + roof + view.safe.t) * k, my + hh - (h / 2 + 20) * k);
    const low = c.y + h / 2 * k > at.y + 12 * k; tail.setVisible(!low).setX(edge((at.x - c.x) / k, -w / 2 + 30, w / 2 - 30));
  };
  settle(0); const tick = (_: number, dt: number) => { if (c.active) settle(Math.min(50, dt)); }; s.events.on('postupdate', tick); c.once('destroy', () => s.events.off('postupdate', tick));
  s.tweens.add({ targets: c, scale: view.S / cam.zoom, duration: 220, ease: 'Back.Out' });
  s.tweens.add({ targets: c, alpha: 0, delay: ms, duration: 220, onComplete: () => c.destroy() });
  return c;
}
/** How tall a bubble with these words will be, tail included. */
export function bubbleTall(s: Phaser.Scene, text: string, size = 26, wrap = 330): number { const t = s.add.text(0, 0, text, { fontFamily: 'Grandstander Variable', fontStyle: '700', fontSize: `${size}px`, wordWrap: { width: wrap } }), h = t.height + 20; t.destroy(); return h; }
/** Soft procedural textures shared by every scene. */
export function makeTextures(s: Phaser.Scene): void {
  const mk = (k: string, w: number, h: number, fn: (g: CanvasRenderingContext2D) => void) => { if (s.textures.exists(k)) return; const t = s.textures.createCanvas(k, w, h)!; fn(t.getContext()); t.refresh(); };
  const radial = (g: CanvasRenderingContext2D, n: number, stops: [number, string][]) => { const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); stops.forEach(([o, c]) => r.addColorStop(o, c)); g.fillStyle = r; g.fillRect(0, 0, n, n); };
  mk('fx_dot', 64, 64, g => radial(g, 64, [[0, 'rgba(255,255,255,1)'], [.45, 'rgba(255,255,255,.9)'], [1, 'rgba(255,255,255,0)']]));
  mk('fx_glow', 256, 256, g => radial(g, 256, [[0, 'rgba(255,255,255,.85)'], [1, 'rgba(255,255,255,0)']]));
  mk('fx_shadow', 128, 128, g => radial(g, 128, [[0, 'rgba(52,48,92,.42)'], [.6, 'rgba(52,48,92,.24)'], [1, 'rgba(52,48,92,0)']]));
  mk('fx_streak', 256, 48, g => { const l = g.createLinearGradient(0, 0, 256, 0); l.addColorStop(0, 'rgba(255,255,255,0)'); l.addColorStop(.8, 'rgba(255,244,190,.95)'); l.addColorStop(1, 'rgba(255,255,255,1)'); g.fillStyle = l; g.beginPath(); g.ellipse(128, 24, 128, 18, 0, 0, 7); g.fill(); });
  mk('fx_confetti', 20, 12, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 20, 12); });
  mk('fx_ring', 256, 256, g => { g.strokeStyle = 'rgba(255,240,180,.95)'; g.lineWidth = 16; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke(); });
  mk('fx_spark', 48, 48, g => { g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, r = i % 2 ? 6 : 23; g.lineTo(24 + Math.cos(a) * r, 24 + Math.sin(a) * r); } g.fill(); });
}
export function snowfall(s: Phaser.Scene, x: number, y: number, w: number, h: number, n = 70, depth = 4000): void {
  const flakes = Array.from({ length: n }, () => { const k = Math.random(); return { o: s.add.image(x + Math.random() * w, y + Math.random() * h, 'fx_dot').setScale(.06 + k * .14).setAlpha(.45 + k * .4).setDepth(depth), v: 22 + k * 46, p: Math.random() * 7 }; });
  const tick = (t: number, dt: number) => { for (const f of flakes) { f.o.y += f.v * dt / 1000; f.o.x += Math.sin(t / 1400 + f.p) * .4; if (f.o.y > y + h) { f.o.y = y - 10; f.o.x = x + Math.random() * w; } } };
  s.events.on('update', tick); s.events.once('shutdown', () => s.events.off('update', tick));
}
