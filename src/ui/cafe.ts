// Chapter 2 panels: the café order board, gathering for an order, the kitchen, and the market's groceries and upgrades.
import { achieve, button, el, img, playStory, popup, rectOf, refreshPills, talk, toast } from './ui';
import { save, flush, once } from '../systems/save';
import { sfx } from '../systems/audio';
import { BELL, BELL_COINS, FOLKS, INGS, PAL_COINS, RECIPES, SIZES, SKILL_AT, UPGRADES, recipe, type Ing } from '../data/cafe';
import { CAFE_TIPS, STORY } from '../data/story';
import { ORDERS_PER_STAR, SHELF_MAX, bellCount, buy, canCook, canFill, cook, cooked, delivery, fill, fillOrders, fishOK, have, needs, nextPrize, orderCoins, palHearts, pin, shelf, short, skill, tip, tipLeft, wanted, wave, waveLeft, yardBag, yardNow, type Bag, type Order } from '../systems/cafe';
import { owed } from '../systems/progress';

export const folk = (o: Order) => FOLKS.find(f => f.id === o.who)!;
export const bagIcons = (b: Bag, cls = 'goal', sign = '+'): HTMLElement[] => Object.entries(b).map(([i, n]) => { const e = el(cls === 'goal' ? 'div' : 'span', cls, img(INGS[i as Ing].art, '', INGS[i as Ing].name), `${sign}${n}`); e.title = INGS[i as Ing].name; return e; });
const chip = (i: Ing, need: number) => { const ok = have(i) >= need, c = el('span', `chip ${ok ? 'ok' : 'miss'}`, img(INGS[i].art, '', INGS[i].name), ok ? '✓' : `${have(i)}/${need}`); c.title = INGS[i].name; return c; };
const row = (n: number, of: number, art: string) => Array.from({ length: of }, (_, i) => img(art, i < n ? '' : 'off'));
export function pantryStrip(): HTMLElement {
  const kept = (Object.keys(INGS) as Ing[]).filter(i => have(i) > 0 || (i !== 'crab' && i !== 'lemon'));
  const s = el('div', 'pantry', ...kept.map(i => el('span', have(i) ? '' : 'none', img(INGS[i].art), String(have(i))))); s.setAttribute('aria-label', 'Ingredients in the pantry'); return s;
}
const list = (b: Bag): string => Object.entries(b).map(([i, n]) => `${n} ${INGS[i as Ing].name.toLowerCase()}`).join(', ');

/** The stove: cook ahead, and get better at a recipe the more she makes it. */
export function kitchenPopup(onCook?: (id: string) => void): void {
  const box = el('div', 'kitchen'), top = el('div', 'purse'), first = wanted();
  // What the café is waiting for comes first. The order is set once, so rows never jump under her finger while she cooks.
  const known = RECIPES.filter(r => save.recipes.includes(r.id)).sort((a, b) => +!!first[b.id] - +!!first[a.id]);
  const draw = () => {
    const want = wanted(); top.replaceChildren(pantryStrip());
    box.replaceChildren(...known.map(r => {
      const b = button(`btn ${canCook(r.id) ? 'gold' : 'plain'}`, () => {
        const was = skill(r.id); if (!cook(r.id)) { b.classList.remove('oops'); void b.offsetWidth; b.classList.add('oops'); return; }
        sfx.make(); cookedOne(r.id, was); onCook?.(r.id); draw();
      }, 'Cook'); b.dataset.cook = r.id;
      const s = skill(r.id), next = SKILL_AT[s], stars = el('span', 'skill', ...row(s, SKILL_AT.length, 'i_star'));
      const n = want[r.id] ?? 0; return el('div', 'dish', img(r.art), el('div', '', el('b', '', r.name, stars), el('div', 'chips', ...Object.entries(r.needs).map(([i, n]) => chip(i as Ing, n!))), el('small', '', next ? `Cook it ${next - cooked(r.id)} more ${next - cooked(r.id) === 1 ? 'time' : 'times'} for a star. Each star pays 10% more.` : 'Mastered! Pays 30% more.')), el('span', 'stock', n ? el('em', 'needed', n > 1 ? `Recipe needed x${n}` : 'Recipe needed') : null, save.dishes[r.id] ? `${save.dishes[r.id]} made` : ''), b);
    }), ...RECIPES.filter(r => !save.recipes.includes(r.id)).map(r => el('div', 'dish no', img(r.art), el('div', '', el('b', '', '???'), el('small', '', r.how)))));
  };
  popup('Kitchen', { cls: 'wide' }, top, el('div', 'scroll', box)); draw();
}
function cookedOne(id: string, was: number): void { if (skill(id) > was) toast('i_star', `${recipe(id).name}: ${skill(id)} ${skill(id) > 1 ? 'stars' : 'star'}!`, 'It pays 10% more from now on'); if (RECIPES.every(q => cooked(q.id))) achieve('pantry'); }

export interface CafeOn { changed: () => void; gather: (o: Order) => void; kitchen: () => void }
/** The order board. One look says who wants what, what is missing, and what serving it moves along. */
export function cafePopup(on: CafeOn): void {
  fillOrders(); const box = el('div', 'orders'), bar = el('div', 'cafebar'); let fresh = -1;
  const meter = (n: number, of: number) => { const i = el('i'); i.style.transform = `scaleX(${Math.min(1, n / of)})`; return el('span', 'meter', i); };
  const head = () => {
    const got = save.served % ORDERS_PER_STAR, left = ORDERS_PER_STAR - got, p = nextPrize(), n = bellCount();
    bar.replaceChildren(el('div', 'm-star', img('i_star'), el('span', 'grow', `${left} more for a star`, meter(got, ORDERS_PER_STAR))),
      el('div', 'm-prize', img(p.art), el('span', 'grow', p.label, el('small', '', `${p.at - save.served > 0 ? `${p.at - save.served} more` : 'With your next order'}`))),
      el('div', 'm-bell', img('i_coin'), el('span', 'grow', n >= BELL ? 'Supper Bell rung!' : `Supper Bell: ${n} of ${BELL} today`, meter(n, BELL))));
  };
  const draw = () => {
    head(); if (!save.orders.length) { box.replaceChildren(el('p', '', 'Nobody is waiting right now. Somebody will come up the road soon!')); return; }
    box.replaceChildren(...save.orders.map((o, i) => {
      const f = folk(o), can = canFill(o), t = tip(o), mins = Math.ceil(tipLeft(o) / 60_000), size = SIZES[o.size ?? 0].name;
      const b = can ? button('btn gold', () => void serveIt(i), 'Serve', img('i_coin'), String(orderCoins(o) + t)) : button('btn', () => { pin(o); p.close(); on.gather(o); }, 'Gather'); b.dataset[can ? 'serve' : 'gather'] = String(i);
      const w = button('wave', () => { if (waveLeft()) { toast(f.art, `${f.name} just got comfortable`, `You can wave somebody off again in ${Math.ceil(waveLeft() / 60_000)} min`); return; } if (wave(i)) { sfx.swap(); fresh = i; on.changed(); draw(); } }, 'Not today'); w.dataset.wave = String(i); w.setAttribute('aria-label', `Wave ${f.name} off and see who's next`);
      return el('div', `order ${can ? 'can' : ''} ${i === fresh ? 'in' : ''}`, el('div', 'face', img(f.art, 'folk-art'), el('span', 'hearts', ...row(palHearts(o.who), 3, 'i_heart'))),
        el('div', 'body', el('b', '', f.name), o.special ? el('span', 'size day', 'Daily Special: double') : null, size ? el('span', `size ${o.size === 2 ? 'big' : ''}`, o.size === 2 ? 'Big order: counts twice' : size) : null,
          el('div', 'food', ...o.dishes.map(d => img(recipe(d).art, '', recipe(d).name)), ...Object.entries(needs(o)).map(([k, n]) => chip(k as Ing, n!)))),
        w, el('div', 'pay', b, t ? el('span', 'hot', `Hot tip +${t} for ${mins} min`) : el('span', 'cold', can ? 'No rush now' : `Pays ${orderCoins(o)}`)));
    })); fresh = -1;
  };
  const serveIt = async (i: number) => {
    const o = save.orders[i]; if (!o) return; const was = Object.fromEntries(o.dishes.map(d => [d, skill(d)])), r = fill(i); if (!r) return; const f = folk(o);
    fillOrders(); sfx.coin(); refreshPills(); on.changed(); for (const d of Object.keys(was)) cookedOne(d, was[d]);
    toast(f.art, f.thanks[save.served % f.thanks.length], `+${r.coins} coins${r.special ? ', Daily Special' : ''}${r.tip ? `, with a ${r.tip} coin tip` : ''}`);
    if (r.star) { sfx.star(); toast('i_star', 'Chicken Town loves you! +1 star', 'Spend it on the to-do list'); } if (r.prize) toast(r.prize.art, `From the whole town: ${r.prize.label}`, `For ${save.served} orders served`); if (r.bell) toast('i_coin', `Supper Bell! +${BELL_COINS} coins`, 'Three orders in one day');
    if (save.served >= 10) achieve('chef'); if ((save.stats.mac ?? 0) >= 5) achieve('mac'); if (FOLKS.every(q => palHearts(q.id) === 3)) achieve('pals');
    const mac = o.dishes.includes('mac') && once('macjoke');
    if (!r.pal && !r.gift && !mac) { fresh = save.orders.length - 1; draw(); return; }
    p.close(); if (mac) await playStory(STORY.macjoke); if (r.pal) { await playStory([{ lines: [[f.id as 'mayor', f.art, f.pal[r.pal - 1]]] }]); toast('i_heart', `${f.name}: ${r.pal} of 3 hearts`, `+${PAL_COINS[r.pal - 1]} coins`); }
    if (r.gift) { await playStory(STORY[`gift_${r.gift}`]); toast(recipe(r.gift).art, `New recipe: ${recipe(r.gift).name}`, 'Folks can order it now'); }
    if (p.live()) cafePopup(on);
  };
  const k = button('btn plain', () => { p.close(); on.kitchen(); }, img('f_pot'), 'Kitchen'); k.dataset.id = 'kitchen';
  const p = popup('Farm café', { cls: 'wide cafe' }, bar, el('div', 'scroll', box), k); draw(); const home = p.card.ownerDocument.querySelector('.hud');
  p.live = () => !!home?.isConnected; // still on the farm once the talking is done
  if (once('tip_cafe')) void talk(CAFE_TIPS, line => rectOf(['.order .food', '.order .btn', '.cafebar', '.order .hot'][line])(line));
}

/** What to do about an order she can't fill yet: every way to get what is missing, best one first. */
export function gatherPopup(o: Order, on: { harvest: () => void; level?: { name: string; go: () => void }; market: () => void }): void {
  const f = folk(o), miss = short(o), wait = (['dairy', 'mill'] as const).filter(k => save.tasks[k === 'dairy' ? 'goats' : 'mill'] !== undefined && Object.keys(yardBag(k, yardNow(k))).some(i => miss[i as Ing])), some = delivery(o);
  const go = button('btn gold', () => { p.close(); on.harvest(); }, 'Harvest puzzle'); go.dataset.id = 'harvest'; const shop = button('btn plain', () => { p.close(); on.market(); }, 'Groceries'); shop.dataset.id = 'groceries';
  const lvl = on.level && button('btn', () => { p.close(); on.level!.go(); }, on.level.name); if (lvl) lvl.dataset.id = 'level';
  const p = popup(`For ${f.name}`, {}, el('div', 'row', img(f.art, 'hero small-hero'), ...bagIcons(miss, 'goal', '')), el('p', '', 'Win a harvest puzzle and you bring home everything on this list.', on.level ? ` ${on.level.name} earns a star${Object.keys(some).length ? ` and brings ${list(some)}` : ''}.` : ''),
    wait.length ? el('p', 'small', `Psst: ${wait.map(k => (k === 'dairy' ? "Gertrude's pen" : 'the windmill')).join(' and ')} already ${wait.length > 1 ? 'have' : 'has'} some of this. It's down in the lower field.`) : null, el('div', 'row', go, lvl, shop));
}

export function groceries(redraw: () => void): HTMLElement[] {
  return (Object.keys(INGS) as Ing[]).filter(fishOK).map(i => {
    const left = shelf(i), b = button(`btn ${left ? 'gold' : 'plain'}`, () => { if (!shelf(i)) { toast(INGS[i].art, 'Sold out for today', 'Fresh ones tomorrow, or win a puzzle'); return; } if (!buy(i)) { toast('i_coin', 'Not enough coins', 'Serve some orders!'); return; } sfx.coin(); refreshPills(); redraw(); }, ...(left ? [img('i_coin'), String(INGS[i].price)] : ['Sold out'])); b.dataset.grocery = i; b.setAttribute('aria-label', left ? `Buy one ${INGS[i].name} for ${INGS[i].price} coins, ${left} of ${SHELF_MAX} left today` : `${INGS[i].name}: sold out today`);
    return el('div', '', img(INGS[i].art), el('span', '', `${INGS[i].name} (${have(i)})`), b);
  });
}
export function upgrades(redraw: () => void, then: (id: string) => void): HTMLElement[] {
  return UPGRADES.filter(u => (u.id !== 'pen' || save.tasks.goats !== undefined) && (u.id !== 'sails' || save.tasks.mill !== undefined)).map(u => {
    const own = !!save.up[u.id], b = button(`btn ${own ? 'plain' : 'gold'}`, () => {
      if (save.up[u.id]) return; if (save.coins < u.price) { toast('i_coin', `You need ${u.price - save.coins} more coins`, 'Serve some orders!'); return; }
      save.coins -= u.price; save.up[u.id] = 1; owed(); flush(); refreshPills(); sfx.star(); fillOrders(); redraw(); then(u.id);
    }, ...(own ? ['Bought'] : [img('i_coin'), String(u.price)])); b.dataset.up = u.id;
    return el('div', 'up', img(u.art), el('span', '', u.name, el('small', '', u.what)), b);
  });
}
