// Everything the game remembers. Lives only on this phone.
export const MAX_LIVES = 5, LIFE_MS = 20 * 60_000, EGG_MS = 15 * 60_000, NEST_MAX = 8;
const KEY = 'ccbb_save_v2', OLD = 'ccbb_save_v1';
export type Booster = 'spatula' | 'mitt' | 'ball';
export interface Save {
  v: 2; stars: number; coins: number; lives: number; livesAt: number; level: number; streak: number;
  tasks: Record<string, number>; boosters: Record<Booster, number>;
  eggs: number; nestAt: number; gold: number; recipes: string[]; scraps: number;
  seen: Record<string, 1>; ach: Record<string, 1>; stats: Record<string, number>;
  /** Shop: decoration id -> spot it stands on, hen id -> the name she gave it */ decor: Record<string, number>; hens: Record<string, string>;
  /** Chapter 2: ingredients, cooked dishes, café orders, market upgrades, the goat pen and windmill timers */
  pantry: Partial<Record<string, number>>; dishes: Record<string, number>; orders: { who: string; dishes: string[]; special?: boolean; /** ticket number, size (0 quick, 1 regular, 2 big), when the hot tip started */ id?: number; size?: number; at?: number }[]; served: number; up: Record<string, 1>; dairyAt: number; millAt: number; specialDay: string;
  /** Café loop: next ticket number, the order she is gathering for, town prizes given, visits per customer, today's Supper Bell and grocery shelves, last time a customer was waved off, last time she was here */
  ticket: number; pin: number; track: number; pals: Record<string, number>; bell: { day: string; n: number }; shelf: { day: string; n: Record<string, number> }; waveAt: number; hereAt: number;
  giftDay: string; giftCount: number; puzzleDay: string;
  wear: { ryan: string; vanessa: string; lana: string }; music: boolean; sfx: boolean;
}
const fresh = (): Save => ({
  v: 2, stars: 0, coins: 100, lives: MAX_LIVES, livesAt: 0, level: 1, streak: 0, tasks: {}, boosters: { spatula: 2, mitt: 2, ball: 1 },
  eggs: 0, nestAt: Date.now() - EGG_MS * 3, gold: 0, recipes: [], scraps: 0, seen: {}, ach: {}, stats: {}, decor: {}, hens: {}, pantry: {}, dishes: {}, orders: [], served: 0, up: {}, dairyAt: 0, millAt: 0, specialDay: '', ticket: 1, pin: 0, track: 0, pals: {}, bell: { day: '', n: 0 }, shelf: { day: '', n: {} }, waveAt: 0, hereAt: 0, giftDay: '', giftCount: 0, puzzleDay: '',
  wear: { ryan: 'ryan', vanessa: 'vanessa', lana: 'lana' }, music: true, sfx: true,
});
/** Lay a stored save over a fresh one. Anything missing, or the wrong kind of thing, falls back to the fresh value instead of breaking a screen later. */
export function heal(base: any, got: any): any {
  if (Array.isArray(base)) return Array.isArray(got) ? got.filter(x => x !== null && x !== undefined) : base;
  if (base && typeof base === 'object') { if (!got || typeof got !== 'object' || Array.isArray(got)) return base; const out: any = { ...got }; for (const k of Object.keys(base)) out[k] = heal(base[k], got[k]); return out; }
  if (typeof base === 'number') return typeof got === 'number' && Number.isFinite(got) ? got : base;
  return typeof got === typeof base ? got : base;
}
function load(): Save {
  const d = fresh();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return heal(d, JSON.parse(raw)) as Save;
    const old = JSON.parse(localStorage.getItem(OLD) ?? 'null');
    if (old) { d.coins += Math.min(500, Number(old.coins) || 0); d.eggs = Math.min(50, Number(old.eggs) || 0); }
  } catch { /* damaged save: start clean rather than crash */ }
  return d;
}
export const save = load();
export function flush(): void { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* storage full or blocked */ } }
export function resetSave(): void { const keep = { music: save.music, sfx: save.sfx }; Object.keys(save).forEach(k => delete (save as any)[k]); Object.assign(save, fresh(), keep); flush(); }
export const once = (k: string): boolean => { if (save.seen[k]) return false; save.seen[k] = 1; flush(); return true; };
export const bump = (k: string, n = 1): number => { save.stats[k] = (save.stats[k] ?? 0) + n; flush(); return save.stats[k]; };

/** Catch lives up with the clock. Returns ms until the next one (0 when full). */
export function tickLives(now = Date.now()): number {
  if (save.lives >= MAX_LIVES) return 0;
  if (!save.livesAt || save.livesAt > now) save.livesAt = now; // clock went backwards
  const gained = Math.floor((now - save.livesAt) / LIFE_MS);
  if (gained > 0) { save.lives = Math.min(MAX_LIVES, save.lives + gained); save.livesAt += gained * LIFE_MS; flush(); }
  return save.lives >= MAX_LIVES ? 0 : LIFE_MS - (now - save.livesAt);
}
export function loseLife(): void { tickLives(); if (save.lives === MAX_LIVES) save.livesAt = Date.now(); save.lives = Math.max(0, save.lives - 1); flush(); }
export function nestEggs(now = Date.now()): number { if (save.nestAt > now) save.nestAt = now; return Math.min(NEST_MAX, Math.floor((now - save.nestAt) / EGG_MS)); }
export function today(d = new Date()): string { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
export function dayNumber(d = new Date()): number { return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); }
