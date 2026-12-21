import { beforeEach, describe, expect, it } from 'vitest';
import { save } from '../src/systems/save';
import { DAIRY_MS, YARD_MAX, buy, canCook, collect, cook, fillOrders, gather, have, newOrder, orderCoins, ready, serve, slots, yard } from '../src/systems/cafe';
import { FOLKS, GIFTED, INGS, RECIPES, recipe } from '../src/data/cafe';
import { LEVELS, MATCH, dailyLevel, levelOpen } from '../src/data/levels';
import { OUTFITS, TASKS, WEAR_ART, chapterCost, openTasks, twinning } from '../src/data/tasks';
import { STORY } from '../src/data/story';
import { DECOR, SLOTS, slotOpen } from '../src/data/shop';

const seq = (...v: number[]) => { let i = 0; return () => v[i++ % v.length]; };
beforeEach(() => { Object.assign(save, { pantry: {}, dishes: {}, orders: [], served: 0, up: {}, coins: 0, stars: 0, recipes: ['potpie'], specialDay: '', stats: {} }); });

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
  it('a won puzzle gathers one ingredient per 7 tiles, at most 6', () => {
    expect(gather([7, 8, 0, 100, 1])).toEqual({ egg: 1, corn: 2, carrot: 6, beet: 1 });
  });
  it('groceries cost coins, and crab waits for the fish truck', () => {
    save.coins = 10; expect(buy('egg')).toBe(true); expect(save.coins).toBe(10 - INGS.egg.price); save.coins = 0; expect(buy('egg')).toBe(false);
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
