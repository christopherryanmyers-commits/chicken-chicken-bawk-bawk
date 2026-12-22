// The café's rules: pantry, cooking, orders, regulars, dairy and mill. No drawing here, so it can be tested on its own.
//
// The loop: an order asks for something, a puzzle brings home exactly what is missing, the order pays, and paying orders
// move three things at once (a star, the next town prize, a heart from that customer). See docs/BUILD_RULES.md.
import { save, flush, today, type Booster } from './save';
export { ORDERS_PER_STAR } from '../data/cafe';
import { BELL, BELL_COINS, ENCORE, FOLKS, GIFTED, INGS, ORDERS_PER_STAR, PAL_AT, PAL_COINS, RECIPES, SIZES, SKILL_AT, TILE_ING, TRACK, recipe, type Ing, type Prize } from '../data/cafe';

export type Order = (typeof save.orders)[number];
export type Bag = Partial<Record<Ing, number>>;
export const DAIRY_MS = 18 * 60_000, MILL_MS = 15 * 60_000, YARD_MAX = 6, SHELF_MAX = 3, WAVE_MS = 10 * 60_000, AWAY_MS = 30 * 60_000;
const pick = <T,>(a: T[], r: () => number): T => a[Math.floor(r() * a.length)];
const total = (b: Bag): number => Object.values(b).reduce((n, v) => n + v!, 0);

// ---------- pantry and stove ----------
export const have = (i: Ing): number => save.pantry[i] ?? 0;
export function add(i: Ing, n: number): void { save.pantry[i] = Math.max(0, have(i) + n); }
export const canCook = (id: string): boolean => Object.entries(recipe(id).needs).every(([i, n]) => have(i as Ing) >= n!);
export function cook(id: string): boolean {
  if (!save.recipes.includes(id) || !canCook(id)) return false;
  for (const [i, n] of Object.entries(recipe(id).needs)) add(i as Ing, -n!);
  save.dishes[id] = (save.dishes[id] ?? 0) + 1; save.stats[`cook_${id}`] = cooked(id) + 1; save.stats.cooked = (save.stats.cooked ?? 0) + 1; flush(); return true;
}
export const cooked = (id: string): number => save.stats[`cook_${id}`] ?? 0;
export const skill = (id: string): number => SKILL_AT.filter(n => cooked(id) >= n).length;
export const isCrop = (i: Ing): boolean => TILE_ING.includes(i);
/** What a won match-3 puzzle gathers: one crop for every 10 tiles of that kind, up to 4 each. */
export function gather(cleared: number[]): Bag {
  const got: Bag = {}, extra = save.up.basket ? 1 : 0;
  TILE_ING.forEach((i, c) => { const n = Math.min(4, Math.ceil((cleared[c] ?? 0) / 10)); if (n) got[i] = n + extra; });
  return got;
}
export function receive(got: Bag): void { for (const [i, n] of Object.entries(got)) add(i as Ing, n!); flush(); }
export const plus = (a: Bag, b: Bag): Bag => { const o: Bag = { ...a }; for (const [i, n] of Object.entries(b)) o[i as Ing] = (o[i as Ing] ?? 0) + n!; return o; };

// ---------- orders ----------
export const slots = (): number => (save.up.board ? 4 : 3);
export const menu = (): string[] => RECIPES.filter(r => save.recipes.includes(r.id)).map(r => r.id);
/** Coins for the food alone. */
export function orderCoins(o: Order): number { return Math.round(o.dishes.reduce((n, d) => n + recipe(d).coins * (1 + skill(d) * .1), 0) * (save.up.menu ? 1.25 : 1) * (o.size === 2 ? 1.25 : 1) * (o.special ? 2 : 1)); }
export const tipLeft = (o: Order, now = Date.now()): number => (o.at === undefined ? 0 : Math.max(0, Math.min(o.at, now) + SIZES[o.size ?? 0].tip * 60_000 - now));
/** Serving while the order is fresh pays half again. Late is never punished: the customer waits, only the tip cools off. */
export const tip = (o: Order, now = Date.now()): number => (tipLeft(o, now) > 0 ? Math.round(orderCoins(o) * .5) : 0);
/** Dishes still to cook for this order, once the ones already made are handed over. */
export function toCook(o: Order): string[] { const left = { ...save.dishes }; return o.dishes.filter(d => { if ((left[d] ?? 0) > 0) { left[d]--; return false; } return true; }); }
/** How many of each dish the whole board still needs cooked, after what is already made. */
export function wanted(): Record<string, number> { const n: Record<string, number> = {}; for (const d of save.orders.flatMap(o => o.dishes)) n[d] = (n[d] ?? 0) + 1; for (const d of Object.keys(n)) if ((n[d] -= save.dishes[d] ?? 0) <= 0) delete n[d]; return n; }
/** Every ingredient this order still needs from the pantry. */
export function needs(o: Order): Bag { return toCook(o).reduce<Bag>((b, d) => plus(b, recipe(d).needs), {}); }
/** The part of that the pantry does not have. */
export function short(o: Order): Bag { const out: Bag = {}; for (const [i, n] of Object.entries(needs(o))) { const m = n! - have(i as Ing); if (m > 0) out[i as Ing] = m; } return out; }
export const ready = (o: Order): boolean => toCook(o).length === 0;
export const canFill = (o: Order): boolean => !total(short(o));

/** size 0 is a quick bite she can nearly make already, 1 is a customer's favorite, 2 is a big order. */
export function newOrder(r: () => number = Math.random, size = 0): Order | null {
  const can = menu(); if (!can.length) return null;
  const waiting = save.orders.map(o => o.who), folk = pick(FOLKS.filter(f => !waiting.includes(f.id)), r); if (!folk) return null;
  const onBoard = new Set(save.orders.flatMap(o => o.dishes)), fresh = can.filter(d => !onBoard.has(d)), pool = fresh.length ? fresh : can, liked = pool.filter(d => folk.likes.includes(d));
  const gap = (d: string) => total(short({ who: '', dishes: [d] })), easy = [...pool].sort((a, b) => gap(a) - gap(b)).slice(0, 2);
  const first = size === 0 ? pick(easy, r) : liked.length ? pick(liked, r) : pick(pool, r), others = can.filter(d => d !== first), twice = folk.id === 'peeps';
  const dishes = [first]; if (twice) dishes.push(first); if (size === 2 && others.length) { dishes.push(pick(others, r)); if (dishes.length < 3 && others.length > 1) dishes.push(pick(others.filter(d => d !== dishes[1]), r)); }
  return { id: save.ticket++, who: folk.id, dishes, size, at: Date.now() };
}
/** Keep the board full with one quick bite, one regular and one big order, and once a day mark one as the Daily Special. */
export function fillOrders(r: () => number = Math.random): boolean {
  let changed = false; const known = save.orders.filter(o => FOLKS.some(f => f.id === o.who) && Array.isArray(o.dishes) && o.dishes.length > 0 && o.dishes.every(d => save.recipes.includes(d)));
  if (known.length !== save.orders.length) { save.orders = known; changed = true; }
  for (const o of save.orders) if (o.id === undefined) { o.id = save.ticket++; o.size = Math.min(2, o.dishes.length - 1); o.at = Date.now(); changed = true; } // from before tickets had sizes
  while (save.orders.length < slots()) {
    const big = save.served >= 3 && menu().length > 2, want = [0, 1, big ? 2 : 1, 1]; for (const o of save.orders) { const i = want.indexOf(o.size ?? 0); if (i >= 0) want.splice(i, 1); }
    const o = newOrder(r, want[0] ?? 1); if (!o) break; save.orders.push(o); changed = true;
  }
  if (save.specialDay !== today() && save.orders.length && !save.orders.some(o => o.special)) { const small = save.orders.filter(o => o.size !== 2), from = small.length ? small : save.orders; from[Math.floor(r() * from.length)].special = true; changed = true; } // a big order already pays extra
  if (changed) flush(); return changed;
}
/** Coming back after a while: everyone's order is fresh again, so being away never costs a tip. */
export function welcomeBack(now = Date.now()): void { if (now - save.hereAt > AWAY_MS || save.hereAt > now) for (const o of save.orders) o.at = now; save.hereAt = now; flush(); }
/** The order she is working on: the one she picked, or else the closest to done. */
export function focus(): Order | undefined { return save.orders.find(o => o.id === save.pin) ?? [...save.orders].sort((a, b) => total(short(a)) - total(short(b)))[0]; }
export function pin(o: Order): void { save.pin = o.id ?? 0; flush(); }
/** What a win brings on top of the crops. A story puzzle brings two missing pantry goods; a harvest puzzle finishes the whole list. */
export function delivery(o: Order | undefined, whole = false): Bag {
  const out: Bag = {}, miss = Object.entries(o ? short(o) : {}) as [Ing, number][]; let room = whole ? Infinity : 2;
  for (const [i, n] of miss) { if (!whole && isCrop(i)) continue; const k = Math.min(n, room); if (k > 0) { out[i] = k; room -= k; } }
  if (!total(out) && !miss.length) for (const i of (['flour', 'milk', 'butter', 'cheese'] as Ing[]).sort((a, b) => have(a) - have(b)).slice(0, 2)) out[i] = 1;
  return out;
}
/** Wave a customer off and somebody else walks up. */
export const waveLeft = (now = Date.now()): number => Math.max(0, Math.min(save.waveAt, now) + WAVE_MS - now);
export function wave(i: number, r: () => number = Math.random, now = Date.now()): boolean {
  const o = save.orders[i]; if (!o || waveLeft(now)) return false; const next = newOrder(r, o.size ?? 0); if (!next) return false;
  next.special = o.special; save.orders[i] = next; save.waveAt = now; flush(); return true;
}

// ---------- what serving earns ----------
export const prizeAt = (i: number): [number, Prize] => TRACK[i] ?? [TRACK[TRACK.length - 1][0] + 6 * (i - TRACK.length + 1), ENCORE[(i - TRACK.length) % ENCORE.length]];
/** The next thing the town is going to give her, recipe or prize, whichever comes first. */
export function nextPrize(): { at: number; label: string; art: string } {
  const [at, p] = prizeAt(save.track), g = GIFTED.find(([, id]) => !save.recipes.includes(id)); return g && g[0] <= at ? { at: g[0], label: 'A new recipe', art: recipe(g[1]).art } : { at, label: p.label, art: p.art };
}
export function give(p: Prize): void { save.coins += p.coins ?? 0; save.gold += p.gold ?? 0; for (const b of ['spatula', 'mitt', 'ball'] as Booster[]) save.boosters[b] += p[b] ?? 0; }
export const palHearts = (who: string): number => PAL_AT.filter(n => (save.pals[who] ?? 0) >= n).length;
export const bellCount = (): number => (save.bell.day === today() ? save.bell.n : 0);
export interface Served { coins: number; tip: number; star: boolean; gift: string | null; prize: Prize | null; pal: number; bell: boolean; who: string; special: boolean }
export function serve(i: number): Served | null {
  const o = save.orders[i]; if (!o || !ready(o)) return null;
  const extra = tip(o), coins = orderCoins(o) + extra, before = save.served, hearts = palHearts(o.who);
  o.dishes.forEach(d => { save.dishes[d]--; }); save.coins += coins; save.orders.splice(i, 1); save.served += o.size === 2 ? 2 : 1; if (save.pin === o.id) save.pin = 0;
  if (o.special) save.specialDay = today(); save.stats.mac = (save.stats.mac ?? 0) + o.dishes.filter(d => d === 'mac').length;
  const star = Math.floor(save.served / ORDERS_PER_STAR) > Math.floor(before / ORDERS_PER_STAR); if (star) save.stars++;
  const g = GIFTED.find(([n, id]) => save.served >= n && !save.recipes.includes(id)); if (g) save.recipes.push(g[1]);
  let prize: Prize | null = null; const [at, p] = prizeAt(save.track); if (save.served >= at) { prize = p; give(p); save.track++; }
  save.pals[o.who] = (save.pals[o.who] ?? 0) + 1; const pal = palHearts(o.who) > hearts ? palHearts(o.who) : 0; if (pal) save.coins += PAL_COINS[pal - 1];
  save.bell = { day: today(), n: bellCount() + 1 }; const bell = save.bell.n === BELL; if (bell) save.coins += BELL_COINS;
  flush(); return { coins, tip: extra, star, gift: g?.[1] ?? null, prize, pal, bell, who: o.who, special: !!o.special };
}
/** Cook whatever the order still needs and hand it over in one go. */
export function fill(i: number): Served | null { const o = save.orders[i]; if (!o || !canFill(o)) return null; for (const d of toCook(o)) if (!cook(d)) return null; return serve(i); }

// ---------- goat pen, windmill, groceries ----------
export type Yard = 'dairy' | 'mill';
export const yardMs = (k: Yard): number => (k === 'dairy' ? DAIRY_MS * (save.up.pen ? .7 : 1) : MILL_MS * (save.up.sails ? .7 : 1));
export const yardMax = (k: Yard): number => (save.up[k === 'dairy' ? 'pen' : 'sails'] ? 10 : YARD_MAX);
/** Gertrude and the windmill fill up on their own, like the nest. */
export function yard(at: number, ms: number, now = Date.now(), max = YARD_MAX): number { return Math.min(max, Math.floor((Math.max(0, now - Math.min(at, now))) / ms)); }
export function yardNow(k: Yard, now = Date.now()): number { const key = k === 'dairy' ? 'dairyAt' : 'millAt'; if (save[key] > now) save[key] = now; /* the phone's clock went backwards */ return yard(save[key], yardMs(k), now, yardMax(k)); }
export function yardBag(k: Yard, n: number): Bag { return !n ? {} : k === 'dairy' ? { milk: n, cheese: Math.ceil(n / 2), butter: Math.ceil(n / 3) } : { flour: n }; }
export function collect(k: Yard, now = Date.now()): Bag {
  const n = yardNow(k, now), key = k === 'dairy' ? 'dairyAt' : 'millAt'; if (!n) return {};
  save[key] = n >= yardMax(k) ? now : save[key] + n * yardMs(k); const got = yardBag(k, n); receive(got); return got;
}
/** The market stocks a few of each ingredient a day, enough to finish a recipe but not to skip the puzzles. */
export const shelf = (i: Ing): number => SHELF_MAX - (save.shelf.day === today() ? save.shelf.n[i] ?? 0 : 0);
export function buy(i: Ing): boolean {
  const c = INGS[i].price; if (save.coins < c || shelf(i) <= 0) return false; if (save.shelf.day !== today()) save.shelf = { day: today(), n: {} };
  save.shelf.n[i] = (save.shelf.n[i] ?? 0) + 1; save.coins -= c; add(i, 1); flush(); return true;
}
export const fishOK = (i: Ing): boolean => (i !== 'crab' && i !== 'lemon') || !!save.up.fish;
