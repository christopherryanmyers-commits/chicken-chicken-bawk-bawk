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

/** Speech bubble in the world. Every sound in the game gets one of these. */
export function bubble(s: Phaser.Scene, x: number, y: number, text: string, ms = 1500, size = 26, wrap = 330, /** Clear space kept at the top of the screen. */ roof = 14): Phaser.GameObjects.Container {
  const t = s.add.text(0, 0, text, { fontFamily: 'Grandstander Variable', fontStyle: '700', fontSize: `${size}px`, color: '#4a2230', align: 'center', wordWrap: { width: wrap }, resolution: view.S }).setOrigin(.5);
  // Words stay the same size on screen however far the camera is zoomed: k is one screen unit, in world units.
  const cam = s.cameras.main, k = view.S / cam.zoom, w = t.width + 34, h = t.height + 20, g = s.add.graphics();
  g.fillStyle(0x4a2230, .22).fillRoundedRect(-w / 2 + 2, -h / 2 + 6, w, h, 20);
  g.fillStyle(0xffffff).fillRoundedRect(-w / 2, -h / 2, w, h, 20);
  // Keep the whole bubble on screen; the tail still points at whoever is talking.
  const mx = cam.scrollX + cam.width / 2, my = cam.scrollY + cam.height / 2, hw = cam.width / cam.zoom / 2, hh = cam.height / cam.zoom / 2, edge = (v: number, lo: number, hi: number) => lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v));
  const bx = edge(x, mx - hw + (w / 2 + 14 + view.safe.l) * k, mx + hw - (w / 2 + 14 + view.safe.r) * k), by = edge(y - h / 2 * k, my - hh + (h / 2 + roof + view.safe.t) * k, my + hh - (h / 2 + 20) * k), tip = edge((x - bx) / k, -w / 2 + 30, w / 2 - 30);
  g.fillTriangle(tip - 11, h / 2 - 2, tip + 11, h / 2 - 2, tip + 2, h / 2 + 16);
  const c = s.add.container(bx, by, [g, t]).setDepth(5000).setScale(0);
  s.tweens.add({ targets: c, scale: k, duration: 220, ease: 'Back.Out' });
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
