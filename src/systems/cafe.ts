// The café's rules: pantry, cooking, orders, dairy and mill. No drawing here, so it can be tested on its own.
import { save, flush, today } from './save';
export { ORDERS_PER_STAR } from '../data/cafe';
import { FOLKS, GIFTED, INGS, ORDERS_PER_STAR, RECIPES, recipe, TILE_ING, type Ing } from '../data/cafe';

export interface Order { who: string; dishes: string[]; special?: boolean }
export const DAIRY_MS = 18 * 60_000, MILL_MS = 15 * 60_000, YARD_MAX = 6;
const pick = <T,>(a: T[], r: () => number): T => a[Math.floor(r() * a.length)];

export const have = (i: Ing): number => save.pantry[i] ?? 0;
export function add(i: Ing, n: number): void { save.pantry[i] = Math.max(0, have(i) + n); }
export const canCook = (id: string): boolean => Object.entries(recipe(id).needs).every(([i, n]) => have(i as Ing) >= n!);
export function cook(id: string): boolean {
  if (!save.recipes.includes(id) || !canCook(id)) return false;
  for (const [i, n] of Object.entries(recipe(id).needs)) add(i as Ing, -n!);
  save.dishes[id] = (save.dishes[id] ?? 0) + 1; flush(); return true;
}
/** What a won match-3 puzzle gathers: one ingredient for every 7 tiles of that kind, up to 6 each. */
export function gather(cleared: number[]): Partial<Record<Ing, number>> {
  const got: Partial<Record<Ing, number>> = {};
  TILE_ING.forEach((i, c) => { const n = Math.min(6, Math.ceil((cleared[c] ?? 0) / 7)); if (n) got[i] = n; });
  return got;
}
export function receive(got: Partial<Record<Ing, number>>): void { for (const [i, n] of Object.entries(got)) add(i as Ing, n!); flush(); }

export const slots = (): number => (save.up.board ? 4 : 3);
export const menu = (): string[] => RECIPES.filter(r => save.recipes.includes(r.id)).map(r => r.id);
export function orderCoins(o: Order): number { return Math.round(o.dishes.reduce((n, d) => n + recipe(d).coins, 0) * (save.up.menu ? 1.25 : 1) * (o.special ? 2 : 1)); }
export function newOrder(r: () => number = Math.random): Order | null {
  const can = menu(); if (!can.length) return null;
  const waiting = save.orders.map(o => o.who), folk = pick(FOLKS.filter(f => !waiting.includes(f.id)), r); if (!folk) return null;
  const liked = folk.likes.filter(d => can.includes(d)), first = liked.length && r() < .75 ? pick(liked, r) : pick(can, r);
  const dishes = [first]; if (folk.id === 'peeps') dishes.push(first); else if (save.served >= 3 && can.length > 1 && r() < .35) dishes.push(pick(can.filter(d => d !== first), r));
  return { who: folk.id, dishes };
}
/** Keep the board full, and once a day mark one order as the Daily Special. */
export function fillOrders(r: () => number = Math.random): boolean {
  let changed = false;
  while (save.orders.length < slots()) { const o = newOrder(r); if (!o) break; save.orders.push(o); changed = true; }
  if (save.specialDay !== today() && save.orders.length && !save.orders.some(o => o.special)) { save.orders[Math.floor(r() * save.orders.length)].special = true; changed = true; }
  if (changed) flush(); return changed;
}
export const ready = (o: Order): boolean => { const need: Record<string, number> = {}; o.dishes.forEach(d => { need[d] = (need[d] ?? 0) + 1; }); return Object.entries(need).every(([d, n]) => (save.dishes[d] ?? 0) >= n); };
export interface Served { coins: number; star: boolean; gift: string | null; who: string; special: boolean }
export function serve(i: number): Served | null {
  const o = save.orders[i]; if (!o || !ready(o)) return null;
  o.dishes.forEach(d => { save.dishes[d]--; }); const coins = orderCoins(o); save.coins += coins; save.orders.splice(i, 1); save.served++;
  if (o.special) save.specialDay = today(); save.stats.mac = (save.stats.mac ?? 0) + o.dishes.filter(d => d === 'mac').length;
  const star = save.served % ORDERS_PER_STAR === 0; if (star) save.stars++;
  const g = GIFTED.find(([n, id]) => save.served >= n && !save.recipes.includes(id)); if (g) save.recipes.push(g[1]);
  flush(); return { coins, star, gift: g?.[1] ?? null, who: o.who, special: !!o.special };
}
/** Gertrude and the windmill fill up on their own, like the nest. */
export function yard(at: number, ms: number, now = Date.now()): number { return Math.min(YARD_MAX, Math.floor((Math.max(0, now - Math.min(at, now))) / ms)); }
export function collect(kind: 'dairy' | 'mill', now = Date.now()): Partial<Record<Ing, number>> {
  const key = kind === 'dairy' ? 'dairyAt' : 'millAt', ms = kind === 'dairy' ? DAIRY_MS : MILL_MS, n = yard(save[key], ms, now); if (!n) return {};
  save[key] = n >= YARD_MAX ? now : save[key] + n * ms;
  const got: Partial<Record<Ing, number>> = kind === 'dairy' ? { milk: n, cheese: Math.ceil(n / 2), butter: Math.ceil(n / 3) } : { flour: n };
  receive(got); return got;
}
export function buy(i: Ing, n = 1): boolean { const c = INGS[i].price * n; if (save.coins < c) return false; save.coins -= c; add(i, n); flush(); return true; }
export const fishOK = (i: Ing): boolean => (i !== 'crab' && i !== 'lemon') || !!save.up.fish;
