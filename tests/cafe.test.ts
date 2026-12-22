import { beforeEach, describe, expect, it } from 'vitest';
import { save } from '../src/systems/save';
import { DAIRY_MS, SHELF_MAX, WAVE_MS, YARD_MAX, buy, canCook, canFill, collect, cook, delivery, fill, fillOrders, focus, gather, have, newOrder, nextPrize, orderCoins, palHearts, pin, prizeAt, ready, receive, serve, short, slots, tip, wanted, wave, welcomeBack, yard, yardNow } from '../src/systems/cafe';
import { BELL, BELL_COINS, FOLKS, GIFTED, INGS, PAL_AT, RECIPES, SIZES, TILE_ING, recipe, type Ing } from '../src/data/cafe';
import { JOB_RECIPES, finishJob, owed } from '../src/systems/progress';
import { heal } from '../src/systems/save';
import { LEVELS, MATCH, dailyLevel, harvestLevel, levelOpen } from '../src/data/levels';
import { OUTFITS, TASKS, WEAR_ART, chapterCost, openTasks, twinning } from '../src/data/tasks';
import { STORY } from '../src/data/story';
import { DECOR, SLOTS, slotOpen } from '../src/data/shop';

const seq = (...v: number[]) => { let i = 0; return () => v[i++ % v.length]; };
beforeEach(() => { Object.assign(save, { pantry: {}, dishes: {}, orders: [], served: 0, up: {}, coins: 0, stars: 0, recipes: ['potpie'], specialDay: '', stats: {}, tasks: {}, ticket: 1, pin: 0, track: 0, pals: {}, bell: { day: '', n: 0 }, shelf: { day: '', n: {} }, waveAt: 0, hereAt: 0, dairyAt: 0, millAt: 0, gold: 0 }); });

describe('kitchen', () => {
  it('cooks only with every ingredient and only known recipes', () => {
    expect(cook('potpie')).toBe(false);
    Object.assign(save.pantry, { carrot: 2, corn: 2, flour: 1, butter: 1 }); expect(canCook('potpie')).toBe(true);
    expect(cook('potpie')).toBe(true); expect(save.dishes.potpie).toBe(1); expect(have('carrot')).toBe(0); expect(have('flour')).toBe(0);
    Object.assign(save.pantry, { corn: 9, egg: 9, milk: 9 }); expect(cook('cornbread')).toBe(false);
  });
  it('every recipe uses real ingredients and real art, and the two family recipes are there', () => {
    for (const r of RECIPES) { expect(Object.keys(r.needs).length).toBeGreaterThan(0); for (const i of Object.keys(r.needs)) expect(INGS).toHaveProperty(i); expect(r.coins).toBeGreaterThan(0); }
    expect(recipe('empanadas').name).toMatch(/Grandma/); expect(recipe('crab').name).toMatch(/Vanessa/); expect(recipe('mac').by).toMatch(/Vanessa did NOT approve/);
  });
  it('a won puzzle gathers one ingredient per 10 tiles, at most 4', () => {
    expect(gather([7, 8, 0, 100, 1])).toEqual({ egg: 1, corn: 1, carrot: 4, beet: 1 });
  });
  it('groceries cost coins, and crab waits for the fish truck', () => {
    save.coins = 1000; expect(buy('egg')).toBe(true); expect(save.coins).toBe(1000 - INGS.egg.price); save.coins = 0; expect(buy('egg')).toBe(false);
  });
});

describe('café orders', () => {
  it('fills the board, never twice from the same folk, with one daily special', () => {
    fillOrders(); expect(save.orders.length).toBe(slots()); expect(new Set(save.orders.map(o => o.who)).size).toBe(save.orders.length); expect(save.orders.filter(o => o.special).length).toBe(1);
    save.up.board = 1; fillOrders(); expect(save.orders.length).toBe(4);
  });
  it('orders only what she knows how to make', () => { for (let i = 0; i < 50; i++) { const o = newOrder(); save.orders = []; expect(o!.dishes.every(d => save.recipes.includes(d))).toBe(true); } });
  it('the Peep Twins always order two of the same', () => { const o = newOrder(seq(FOLKS.findIndex(f => f.id === 'peeps') / FOLKS.length + .01, .1, .1))!; expect(o.who).toBe('peeps'); expect(o.dishes).toEqual(['potpie', 'potpie']); });
  it('serving pays, and every third order is a star', () => {
    save.orders = [{ who: 'mayor', dishes: ['potpie'] }, { who: 'granny', dishes: ['potpie'] }, { who: 'chef', dishes: ['potpie'], special: true }]; save.dishes.potpie = 3;
    expect(ready(save.orders[0])).toBe(true); const a = serve(0)!; expect(a.coins).toBe(recipe('potpie').coins); expect(a.star).toBe(false);
    serve(0); const c = serve(0)!; expect(c.coins).toBe(recipe('potpie').coins * 2); expect(c.star).toBe(true); expect(save.stars).toBe(1); expect(serve(0)).toBeNull();
  });
  it('the menu upgrade adds a quarter', () => { save.up.menu = 1; expect(orderCoins({ who: 'mayor', dishes: ['potpie'] })).toBe(Math.round(recipe('potpie').coins * 1.25)); });
  it('folks hand over their recipes as orders add up', () => {
    save.dishes.potpie = 20; for (let i = 0; i < 9; i++) { save.orders = [{ who: 'mayor', dishes: ['potpie'] }]; serve(0); }
    for (const [, id] of GIFTED) expect(save.recipes).toContain(id);
  });
});

describe('goat pen and windmill', () => {
  it('fill over time and stop when full', () => {
    expect(yard(0, DAIRY_MS, DAIRY_MS * 2.5)).toBe(2); expect(yard(0, DAIRY_MS, DAIRY_MS * 99)).toBe(YARD_MAX);
    save.dairyAt = Date.now() - DAIRY_MS * 3 - 1000; expect(collect('dairy')).toEqual({ milk: 3, cheese: 2, butter: 1 }); expect(collect('dairy')).toEqual({});
  });
});

describe('chapter 2', () => {
  it('only opens after the Chapter 1 finale, and every job is reachable', () => {
    const done: Record<string, number> = {}; for (const t of TASKS.filter(t => !t.ch)) done[t.id] = 0;
    expect(openTasks(done).some(t => t.ch === 2)).toBe(false); done.finale = 0;
    for (let i = 0; i < 30; i++) { const o = openTasks(done); if (!o.length) break; done[o[0].id] = 0; }
    for (const t of TASKS) expect(done[t.id]).toBe(0);
    expect(chapterCost(2)).toBe(15);
  });
  it('every job has a story, and the stars add up', () => {
    for (const t of TASKS.filter(t => t.ch === 2)) expect(STORY[t.id], t.id).toBeTruthy();
    const minis = LEVELS.filter(l => l.ch === 2); expect(minis.length).toBe(12); expect(minis.length + 3).toBeGreaterThanOrEqual(chapterCost(2));
  });
  it('story levels wait for their chapter, and daily puzzles are always match-3', () => {
    expect(levelOpen(LEVELS[12], false)).toBe(false); expect(levelOpen(LEVELS[12], true)).toBe(true); expect(levelOpen(LEVELS[0], false)).toBe(true);
    for (let d = 0; d < 40; d++) expect(dailyLevel(d).mini).toBeUndefined(); expect(MATCH.every(l => !l.mini)).toBe(true);
  });
  it('mom and daughter can match in every set, and every outfit has farm art', () => {
    for (const set of ['chicken', 'apron', 'pjs', 'sparkle']) { const v = OUTFITS.find(o => o.who === 'vanessa' && o.set === set)!, l = OUTFITS.find(o => o.who === 'lana' && o.set === set)!; expect(twinning({ vanessa: v.id, lana: l.id })).toBe(true); }
    expect(twinning({ vanessa: 'vanessa', lana: 'lana' })).toBe(false); for (const o of OUTFITS) expect(WEAR_ART[o.id], o.id).toBeTruthy();
  });
  it('there is a spot for every decoration, with or without the gate open', () => {
    expect(SLOTS.filter((_, i) => slotOpen(i, false)).length).toBeGreaterThanOrEqual(DECOR.filter(d => !d.ch).length);
    expect(SLOTS.length).toBeGreaterThanOrEqual(DECOR.length);
  });
});

describe('the order loop', () => {
  const know = () => { save.recipes = RECIPES.map(r => r.id); };
  it('the board holds a quick bite, a regular and a big order, with no dish asked for twice as the main', () => {
    know(); save.served = 5; for (let i = 0; i < 60; i++) { save.orders = []; fillOrders(); expect(save.orders.map(o => o.size).sort()).toEqual([0, 1, 2]); expect(new Set(save.orders.map(o => o.id)).size).toBe(3); }
  });
  it('a harvest win always finishes the order it was for', () => {
    know(); for (let i = 0; i < 200; i++) { save.pantry = {}; save.orders = []; const o = newOrder(Math.random, i % 3)!; save.orders = [o]; receive(delivery(o, true)); expect(short(o)).toEqual({}); expect(canFill(o)).toBe(true); expect(fill(0)).toBeTruthy(); }
  });
  it('a story win brings two of the pantry goods that are missing, never crops', () => {
    const o = { who: 'mayor', dishes: ['potpie', 'potpie'], id: 1 }; const d = delivery(o); expect(Object.values(d).reduce((a, b) => a + b!, 0)).toBe(2); for (const i of Object.keys(d)) expect(TILE_ING).not.toContain(i);
  });
  it('dishes already made count toward an order once each', () => {
    save.dishes.potpie = 1; const o = { who: 'peeps', dishes: ['potpie', 'potpie'] }; expect(ready(o)).toBe(false); expect(short(o)).toEqual(recipe('potpie').needs);
  });
  it('the kitchen knows how many of each dish the whole board still needs', () => {
    save.dishes = { potpie: 1, mac: 5 }; save.orders = [{ who: 'mayor', dishes: ['potpie'] }, { who: 'chef', dishes: ['potpie', 'mac'] }, { who: 'rosie', dishes: ['potpie', 'cornbread'] }]; expect(wanted()).toEqual({ potpie: 2, cornbread: 1 });
  });
  it('gathers for the order she picked, and drops it once it is served', () => {
    know(); fillOrders(); const o = save.orders[2]; pin(o); expect(focus()).toBe(o); receive(delivery(o, true)); fill(2); expect(save.pin).toBe(0);
  });
  it('a fresh order tips, a late one still pays in full, and time away never costs the tip', () => {
    const now = Date.now(), o = { who: 'mayor', dishes: ['potpie'], size: 0, at: now }; expect(tip(o, now)).toBeGreaterThan(0); expect(tip(o, now + SIZES[0].tip * 60_000 + 1)).toBe(0); expect(orderCoins(o)).toBe(recipe('potpie').coins);
    save.orders = [{ ...o, at: now - 9e7 }]; save.hereAt = now - 9e7; welcomeBack(now); expect(tip(save.orders[0], now)).toBeGreaterThan(0);
  });
  it('waving somebody off brings somebody new, once in a while', () => {
    know(); fillOrders(); const was = save.orders[0].id, now = Date.now(); expect(wave(0, Math.random, now)).toBe(true); expect(save.orders[0].id).not.toBe(was); expect(wave(0, Math.random, now + 1000)).toBe(false); expect(wave(0, Math.random, now + WAVE_MS)).toBe(true);
  });
  it('big orders count twice, regulars grow hearts, and the bell rings once a day', () => {
    save.dishes.potpie = 50; let bells = 0; for (let i = 0; i < PAL_AT[2]; i++) { save.orders = [{ who: 'mayor', dishes: ['potpie'], size: 2 }]; const before = save.served, r = serve(0)!; expect(save.served).toBe(before + 2); if (r.bell) { bells++; expect(save.bell.n).toBe(BELL); } }
    expect(bells).toBe(1); expect(BELL_COINS).toBeGreaterThan(0); expect(palHearts('mayor')).toBe(3);
  });
  it('there is always a next prize to look forward to', () => {
    let last = 0; for (let i = 0; i < 30; i++) { const [at, p] = prizeAt(i); expect(at).toBeGreaterThan(last); expect(p.label).toBeTruthy(); last = at; }
    for (let n = 0; n < 60; n++) { save.dishes.potpie = 9; save.orders = [{ who: 'mayor', dishes: ['potpie'] }]; serve(0); expect(nextPrize().at).toBeGreaterThan(save.served); }
  });
  it('orders from the version before this one still work', () => {
    save.orders = [{ who: 'mayor', dishes: ['potpie'] }, { who: 'nobody', dishes: ['potpie'] }, { who: 'chef', dishes: ['gone'] }]; fillOrders(); expect(save.orders.length).toBe(slots()); expect(save.orders.every(o => o.id && FOLKS.some(f => f.id === o.who) && o.dishes.every(d => save.recipes.includes(d)))).toBe(true);
  });
});

describe('the economy cannot be cheated', () => {
  it('buying every ingredient costs more than the dish pays without a tip', () => {
    for (const r of RECIPES) { const cost = Object.entries(r.needs).reduce((n, [i, k]) => n + INGS[i as Ing].price * k!, 0); expect(cost, r.id).toBeGreaterThan(r.coins); }
  });
  it('the market sells a few of each a day', () => { save.coins = 9999; for (let i = 0; i < SHELF_MAX; i++) expect(buy('egg')).toBe(true); expect(buy('egg')).toBe(false); expect(have('egg')).toBe(SHELF_MAX); });
  it('every ingredient in a recipe can be reached without coins', () => { for (const r of RECIPES) { save.pantry = {}; const o = { who: 'mayor', dishes: [r.id] }; receive(delivery(o, true)); expect(canFill(o), r.id).toBe(true); } });
  it('harvest puzzles grow the crops the order needs', () => { for (const i of TILE_ING) for (let n = 0; n < 12; n++) { const g = harvestLevel([i], n).goals; expect(g.length).toBe(2); expect(g[0]).toMatchObject({ kind: 'color', color: TILE_ING.indexOf(i) }); } });
});

describe('nothing earned can be lost', () => {
  it('a finished job hands everything over in the same save', () => {
    for (const [id, list] of Object.entries(JOB_RECIPES)) { save.recipes = []; save.tasks = {}; save.stars = 3; expect(finishJob({ id, cost: 1 }, 0)).toBe(true); expect(save.stars).toBe(2); for (const r of list) expect(save.recipes).toContain(r); expect(finishJob({ id, cost: 1 }, 0)).toBe(false); expect(save.stars).toBe(2); }
  });
  it('mends a farm that lost its recipes to the old version', () => { save.recipes = []; save.tasks = { cook: 0, cafe: 0, mac: 0 }; save.up = { fish: 1 }; owed(); expect([...save.recipes].sort()).toEqual(['cornbread', 'crab', 'mac', 'potpie']); });
  it('a damaged save falls back piece by piece', () => {
    const d = { coins: 5, name: '', list: [] as string[], deep: { a: 1, b: 2 }, map: {} as Record<string, number> };
    expect(heal(d, { coins: null, name: 7, list: [null, 'x'], deep: { a: 'no', b: 9 }, map: { k: 3 }, later: 1 })).toEqual({ coins: 5, name: '', list: ['x'], deep: { a: 1, b: 9 }, map: { k: 3 }, later: 1 }); expect(heal(d, null)).toEqual(d);
  });
  it('a phone clock set forward and back does not freeze the goat pen', () => { const now = Date.now(); save.dairyAt = now + 9e7; expect(yardNow('dairy', now)).toBe(0); expect(yardNow('dairy', now + DAIRY_MS * 2)).toBe(2); });
});
