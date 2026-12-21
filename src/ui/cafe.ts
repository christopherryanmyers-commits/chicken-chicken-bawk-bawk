// Chapter 2 panels: the kitchen, the café order board, and the market's groceries and upgrades.
import { achieve, button, el, img, playStory, popup, refreshPills, toast } from './ui';
import { save, flush, bump, once } from '../systems/save';
import { sfx } from '../systems/audio';
import { FOLKS, INGS, RECIPES, UPGRADES, recipe, type Ing } from '../data/cafe';
import { STORY } from '../data/story';
import { buy, canCook, cook, fillOrders, fishOK, have, orderCoins, ready, serve, slots, ORDERS_PER_STAR } from '../systems/cafe';

const chip = (i: Ing, need: number) => { const ok = have(i) >= need, c = el('span', `chip ${ok ? 'ok' : ''}`, img(INGS[i].art), `${have(i)}/${need}`); c.title = INGS[i].name; return c; };
export function pantryStrip(): HTMLElement {
  const kept = (Object.keys(INGS) as Ing[]).filter(i => have(i) > 0 || ['egg', 'corn', 'apple', 'carrot', 'beet', 'milk', 'flour', 'cheese', 'butter'].includes(i));
  const s = el('div', 'pantry', ...kept.map(i => el('span', have(i) ? '' : 'none', img(INGS[i].art), String(have(i))))); s.setAttribute('aria-label', 'Ingredients in the pantry'); return s;
}
const missing = (id: string): string => Object.entries(recipe(id).needs).filter(([i, n]) => have(i as Ing) < n!).map(([i, n]) => `${n! - have(i as Ing)} ${INGS[i as Ing].name.toLowerCase()}`).join(', ');

/** The stove. Cooking is instant: the fun is in gathering and serving. */
export function kitchenPopup(onCook?: (id: string) => void): void {
  const list = el('div', 'kitchen'), top = el('div', 'purse');
  const draw = () => {
    top.replaceChildren(pantryStrip());
    const known = RECIPES.filter(r => save.recipes.includes(r.id));
    list.replaceChildren(...known.map(r => {
      const b = button(`btn ${canCook(r.id) ? 'gold' : 'plain'}`, () => {
        if (!cook(r.id)) { toast(r.art, `You still need ${missing(r.id)}`, 'Win puzzles, or buy groceries at the market'); return; }
        sfx.make(); bump('cooked'); save.stats[`cook_${r.id}`] = 1; flush(); if (RECIPES.every(q => save.stats[`cook_${q.id}`])) achieve('pantry'); toast(r.art, `${r.name}: ready!`, `${save.dishes[r.id]} waiting in the pantry`); onCook?.(r.id); draw();
      }, 'Cook'); b.dataset.cook = r.id;
      return el('div', 'dish', img(r.art), el('div', '', el('b', '', r.name), el('div', 'chips', ...Object.entries(r.needs).map(([i, n]) => chip(i as Ing, n!)))), el('span', 'stock', save.dishes[r.id] ? `${save.dishes[r.id]} made` : ''), b);
    }), ...RECIPES.filter(r => !save.recipes.includes(r.id)).map(r => el('div', 'dish no', img(r.art), el('div', '', el('b', '', '???'), el('small', '', r.how)))));
  };
  popup('Kitchen', { cls: 'wide' }, top, el('div', 'scroll', list)); draw();
}

/** The order board at the café. Serving gives coins, and every few orders, a star. */
export function cafePopup(on: { served: (i: number, who: string) => void; kitchen: () => void }): void {
  fillOrders(); const list = el('div', 'orders'), info = el('p', 'small');
  const draw = () => {
    const left = ORDERS_PER_STAR - (save.served % ORDERS_PER_STAR);
    info.textContent = `Orders served: ${save.served}. ${left === 1 ? 'One more' : `${left} more`} for a star!`;
    if (!save.orders.length) { list.replaceChildren(el('p', '', 'Nobody is waiting right now. Somebody will come up the road soon!')); return; }
    list.replaceChildren(...save.orders.map((o, i) => {
      const f = FOLKS.find(x => x.id === o.who)!, ok = ready(o), counts: Record<string, number> = {}; o.dishes.forEach(d => { counts[d] = (counts[d] ?? 0) + 1; });
      const b = button(`btn ${ok ? 'gold' : 'plain'}`, () => {
        if (!ready(o)) { toast('f_pot', 'Not cooked yet', 'Tap Kitchen to cook it'); return; }
        const r = serve(i); if (!r) return; sfx.coin(); refreshPills(); on.served(i, r.who);
        toast(f.art, f.thanks[save.served % f.thanks.length], `+${r.coins} coins${r.special ? ' (Daily Special: double!)' : ''}`);
        if (r.star) { sfx.star(); toast('i_star', 'Chicken Town loves you! +1 star', 'Spend it on the to-do list'); }
        if (save.served >= 10) achieve('chef'); if ((save.stats.mac ?? 0) >= 5) achieve('mac');
        const after = async () => { if (o.dishes.includes('mac') && once('macjoke')) await playStory(STORY.macjoke); if (r.gift) { await playStory(STORY[`gift_${r.gift}`]); toast(recipe(r.gift).art, `New recipe: ${recipe(r.gift).name}`, "It's in your memory book and the kitchen"); } };
        p.close(); void after(); fillOrders();
      }, ok ? 'Serve' : 'Not ready', img('i_coin'), String(orderCoins(o))); b.dataset.serve = String(i);
      return el('div', `order ${o.special ? 'special' : ''}`, img(f.art, 'folk'), el('div', '', el('b', '', f.name), o.special ? el('small', 'tag', 'Daily Special: pays double') : el('small', '', f.hi[(save.served + i) % f.hi.length])),
        el('div', 'chips', ...Object.entries(counts).map(([d, n]) => el('span', `chip ${(save.dishes[d] ?? 0) >= n ? 'ok' : ''}`, img(recipe(d).art), `${Math.min(save.dishes[d] ?? 0, n)}/${n}`))), b);
    }));
  };
  const k = button('btn', () => { p.close(); on.kitchen(); }, img('f_pot'), 'Kitchen'); k.dataset.id = 'kitchen';
  const p = popup('Farm café', { cls: 'wide' }, info, el('div', 'scroll', list), k); draw();
  if (slots() > save.orders.length) fillOrders();
}

export function groceries(redraw: () => void): HTMLElement[] {
  return (Object.keys(INGS) as Ing[]).filter(fishOK).map(i => {
    const b = button('btn gold', () => { if (!buy(i)) { toast('i_coin', 'Not enough coins', 'Serve some orders!'); return; } sfx.coin(); refreshPills(); redraw(); }, img('i_coin'), String(INGS[i].price)); b.dataset.grocery = i; b.setAttribute('aria-label', `Buy one ${INGS[i].name} for ${INGS[i].price} coins`);
    return el('div', '', img(INGS[i].art), el('span', '', `${INGS[i].name} (${have(i)})`), b);
  });
}
export function upgrades(redraw: () => void, then: (id: string) => void): HTMLElement[] {
  return UPGRADES.map(u => {
    const own = !!save.up[u.id], b = button(`btn ${own ? 'plain' : 'gold'}`, () => {
      if (own) return; if (save.coins < u.price) { toast('i_coin', `You need ${u.price - save.coins} more coins`, 'Serve some orders!'); return; }
      save.coins -= u.price; save.up[u.id] = 1; if (u.id === 'fish' && !save.recipes.includes('crab')) save.recipes.push('crab'); flush(); refreshPills(); sfx.star(); fillOrders(); redraw(); then(u.id);
    }, ...(own ? ['Bought'] : [img('i_coin'), String(u.price)])); b.dataset.up = u.id;
    return el('div', 'up', img(u.art), el('span', '', u.name, el('small', '', u.what)), b);
  });
}
