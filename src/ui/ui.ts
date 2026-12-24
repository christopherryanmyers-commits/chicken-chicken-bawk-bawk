// Menus, panels and dialogue are plain HTML above the canvas: crisp text on every screen, easy to test.
import './style.css';
import { save, flush, tickLives, MAX_LIVES, today, bump, resetSave, type Booster } from '../systems/save';
import { sfx, applyVolume, unlockAudio } from '../systems/audio';
import { ACHIEVEMENTS, GIFTS, OUTFITS, RECIPES, openTasks, type Task, chapter, chapterCost, chapterTasks, twinning } from '../data/tasks';
import { DECOR, NOTE, SHOP_HENS, SLOTS, slotOpen, type ShopHen } from '../data/shop';
import { groceries, upgrades } from './cafe';
import { LOW_WHO, NAMES, type Line, type Scene } from '../data/story';
import type { Goal } from '../match/engine';

export const root = (): HTMLElement => document.getElementById('ui')!;
export const art = (n: string): string => `./art/${n}.webp`;
type Kid = Node | string | null | undefined | false;
export function el(tag: string, cls = '', ...kids: Kid[]): HTMLElement { const e = document.createElement(tag); if (cls) e.className = cls; kids.forEach(k => { if (k) e.append(k); }); return e; }
export function img(n: string, cls = '', alt = ''): HTMLImageElement { const i = document.createElement('img'); i.src = art(n); i.alt = alt; i.className = cls; i.draggable = false; return i; }
export function button(cls: string, on: () => void, ...kids: Kid[]): HTMLButtonElement {
  const b = el('button', cls, ...kids) as HTMLButtonElement; b.type = 'button';
  b.addEventListener('click', e => { e.stopPropagation(); unlockAudio(); sfx.tap(); on(); }); return b;
}
let hud: HTMLElement | null = null;
export function setHud(...kids: Kid[]): HTMLElement { hud?.remove(); hud = el('div', 'hud', ...kids); root().prepend(hud); return hud; }
export function clearUi(): void { hud?.remove(); hud = null; root().replaceChildren(); }

export function popup(title: string, opts: { close?: () => void; noClose?: boolean; cls?: string }, ...kids: Kid[]): { close: () => void; card: HTMLElement; live: () => boolean } {
  const card = el('div', `card ${opts.cls ?? ''}`, title && el('h2', '', title), ...kids), v = el('div', 'veil', card);
  let open = true; const shut = () => { if (!open) return; open = false; v.remove(); };
  card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', title || 'Memory book');
  if (!opts.noClose) { const x = button('x', () => { shut(); opts.close?.(); }, '✕'); x.setAttribute('aria-label', 'Close'); card.append(x); }
  root().append(v); return { close: shut, card, live: () => open };
}
const toasts: [string, string, string][] = []; let toasting = false;
export function toast(icon: string, title: string, sub = ''): void {
  toasts.push([icon, title, sub]); if (toasting) return; toasting = true;
  const next = () => {
    if (root().querySelector('.story')) { setTimeout(next, 250); return; } // never on top of somebody talking
    const t = toasts.shift(); if (!t) { toasting = false; return; } const n = el('div', 'toast', img(t[0]), el('div', '', t[1], t[2] && el('small', '', t[2]))); document.body.querySelector('#ui')!.append(n); sfx.coin(); const ms = toasts.length ? 1700 : 3200; n.style.animationDuration = `${ms}ms`; setTimeout(() => { n.remove(); next(); }, ms); }; // a queue moves along
  next();
}
export function achieve(id: string): void {
  const a = ACHIEVEMENTS.find(x => x.id === id); if (!a || save.ach[id]) return;
  save.ach[id] = 1; save.coins += a.coins; flush(); toast('i_star', a.name, `${a.how} (+${a.coins} coins)`); refreshPills();
}

// ---------- pills ----------
const pillEls: Record<string, HTMLElement> = {}; const shown: Record<string, string> = {};
export function pills(): HTMLElement {
  const mk = (k: string, icon: string, label: string) => { const t = el('span'); pillEls[k] = t; delete shown[k]; const p = el('div', 'pill', img(icon), t); p.dataset.pill = k; p.setAttribute('aria-label', label); return p; };
  const w = el('div', 'pills', mk('lives', 'i_heart', 'Hearts'), mk('coins', 'i_coin', 'Coins'), mk('stars', 'i_star', 'Stars')); refreshPills(); return w;
}
export function refreshPills(): void {
  const ms = tickLives(), set = (k: string, html: string) => { const t = pillEls[k]; if (!t || shown[k] === html) return; const pop = shown[k] !== undefined && k !== 'lives'; shown[k] = html; t.innerHTML = html; if (pop) { t.parentElement!.classList.remove('bump'); void t.offsetWidth; t.parentElement!.classList.add('bump'); } };
  set('lives', save.lives >= MAX_LIVES ? `${save.lives}<small>Full</small>` : `${save.lives}<small>${clock(ms)}</small>`); set('coins', String(save.coins)); set('stars', String(save.stars));
}
export const clock = (ms: number): string => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
setInterval(refreshPills, 1000);

// ---------- story ----------
const VOICE: Record<string, () => void> = { lana: sfx.giggle, ace: sfx.woof, sam: sfx.woof, piper: sfx.bark };
/** What a line is about, in screen pixels. The words, the speaker and the target may never overlap: see place(). */
export type Look = (line: number) => { left: number; top: number; right: number; bottom: number } | null | undefined;
export const rectOf = (...sel: string[]): Look => () => { const r = sel.flatMap(q => [...document.querySelectorAll(q)]).map(e => e.getBoundingClientRect()); return r.length ? { left: Math.min(...r.map(q => q.left)), top: Math.min(...r.map(q => q.top)), right: Math.max(...r.map(q => q.right)), bottom: Math.max(...r.map(q => q.bottom)) } : null; };
/** look: points each line at something on screen. coach: the speaker is a small portrait inside the box, for explaining a busy screen. */
export function playStory(scenes: Scene[], opts: { look?: Look; coach?: boolean } = {}): Promise<void> {
  return new Promise(done => {
    const wrap = el('div', 'story'), bg = el('div', 'bg'), stage = el('div'), say = el('div', 'say'); let si = 0, li = -1, side = 'r', last = '', born = 0, who = '';
    let pic: HTMLImageElement | null = null, low = false, exit: (() => Promise<unknown>) | null = null, leaving = false;
    const finish = () => { clearInterval(watch); removeEventListener('resize', aim); wrap.remove(); done(); };
    const skip = button('btn plain skip', finish, 'Skip'), spot = el('div', 'spot'); wrap.append(bg, spot, stage, say, skip); let target: ReturnType<Look> = null, count = -1;
    /** Nobody may ever hide behind the words: long, low poses stand on top of the text box, everyone else fits in the side column. */
    const place = () => {
      if (!target) { size(); return; }
      // Try every arrangement, most characterful first, and take the first one that leaves the target completely clear.
      const t = target, box = (e: HTMLElement) => ({ left: e.offsetLeft, top: e.offsetTop, right: e.offsetLeft + e.offsetWidth, bottom: e.offsetTop + e.offsetHeight }), cover = (r: ReturnType<typeof box>, pad = 0) => Math.max(0, Math.min(r.right, t.right) - Math.max(r.left, t.left)) * Math.max(0, Math.min(r.bottom, t.bottom) - Math.max(r.top - pad, t.top));
      const was = side, flip = side === 'l' ? 'r' : 'l', ways: [string, boolean, boolean][] = [...(opts.coach ? [] : [[was, false, false], [flip, false, false], [was, true, false], [flip, true, false]] as [string, boolean, boolean][]), [was, false, true], [was, true, true]];
      const set = ([s, high, coach]: [string, boolean, boolean]) => { if (who !== 'narrator') { wrap.classList.remove('l', 'r'); wrap.classList.add(s); } wrap.classList.toggle('high', high); wrap.classList.toggle('coach', coach && !!pic); if (pic) { pic.classList.remove('l', 'r'); pic.classList.add(s); } size(); };
      // Off the screen counts against an arrangement just like covering something does.
      const off = (r: ReturnType<typeof box>) => { const area = (r.right - r.left) * (r.bottom - r.top), seen = Math.max(0, Math.min(r.right, innerWidth) - Math.max(r.left, 0)) * Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)); return Math.max(0, area - seen - 40) * 4; };
      let best = ways[0], least = Infinity; for (const w of ways) { set(w); const c = cover(box(say), 22) + off(box(say)) + (pic ? cover(box(pic)) + off(box(pic)) : 0); if (c < least - 1) { least = c; best = w; } if (c <= 0) break; } set(best); side = best[0];
    };
    const size = () => {
      const p = pic; if (!p?.naturalWidth) return; if (wrap.classList.contains('coach')) { p.style.height = ''; p.style.bottom = ''; p.style.visibility = ''; wrap.classList.remove('over'); return; } const rem = parseFloat(getComputedStyle(document.documentElement).fontSize), a = p.naturalWidth / p.naturalHeight, over = a > 1.5 && !wrap.classList.contains('high'); // with the words at the top there is no room to stand on them
      wrap.classList.toggle('over', over);
      if (over) { const box = say.getBoundingClientRect(), floor = innerHeight - box.top + 1.6 * rem, h = Math.min(24 * rem, innerHeight - floor - 4.4 * rem, innerWidth * .6 / a); p.style.height = `${h}px`; p.style.bottom = `${floor}px`; }
      else { p.style.height = `${Math.min(low ? 21 : 31, 23.6 / a)}rem`; p.style.bottom = ''; }
      p.style.visibility = '';
    };
    /** Run in, snatch the prop where it lies, and bolt on the next tap. */
    const grab = (p: HTMLImageElement, prop: HTMLImageElement) => {
      let held = false; const ready = (async () => {
        await p.decode().catch(() => {}); place(); sfx.page(); await p.animate([{ transform: `translateX(${innerWidth}px)` }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.2,.8,.3,1)' }).finished.catch(() => {});
        const r = p.getBoundingClientRect(), from = prop.getBoundingClientRect(), h = r.height * .42, w = h * prop.naturalWidth / prop.naturalHeight, x = r.left + r.width * .1 - w, y = r.top + r.height * .4 - h * .5;
        prop.style.cssText = `animation:none;margin:0;left:${x}px;top:${y}px;height:${h}px;transform:rotate(-12deg)`; held = true; sfx.swap();
        await prop.animate([{ left: `${from.left}px`, top: `${from.top}px`, height: `${from.height}px`, transform: 'none' }, {}], { duration: 240, easing: 'ease-in' }).finished.catch(() => {});
      })();
      exit = async () => { await ready; if (!held) return; sfx.bark(); const off = { transform: `translateX(${-innerWidth * 1.1}px)` }, o = { duration: 620, easing: 'cubic-bezier(.5,0,.8,.5)', fill: 'forwards' as const }; say.style.opacity = '0'; await Promise.all([p.animate([{}, off], o).finished, prop.animate([{}, { transform: `${off.transform} rotate(-12deg)` }], o).finished].map(q => q.catch(() => {}))); say.style.opacity = ''; };
    };
    const show = () => {
      const sc = scenes[si], [w, pose, text, act] = sc.lines[li]; who = w; count++;
      if (li === 0) { bg.style.backgroundImage = sc.bg ? `url(${art('bg_' + sc.bg)})` : 'none'; bg.style.animation = 'none'; void bg.offsetWidth; bg.style.animation = ''; }
      if (who !== last) side = side === 'l' ? 'r' : 'l'; last = who;
      wrap.className = `story ${who === 'narrator' ? 'narr' : side}`; exit = null;
      low = LOW_WHO.includes(w);
      const prop = sc.prop ? img(sc.prop, 'prop') : null; stage.replaceChildren(); if (prop) stage.append(prop);
      say.replaceChildren(el('span', '', text)); if (NAMES[w]) say.prepend(el('b', '', NAMES[w]));
      pic = pose ? img(pose, `who ${side} ${act ? 'act' : ''}`) : null;
      if (pic) { const p = pic; p.style.visibility = 'hidden'; p.addEventListener('load', () => { if (p === pic) place(); }); stage.append(p); if (p.complete) place(); if (act === 'grab' && prop) grab(p, prop); }
      aim();
      born = Date.now(); VOICE[w]?.();
    };
    /** Light up what this line is about and dim the rest. */
    const aim = () => {
      const t = scenes[si].bg ? null : opts.look?.(count); target = t && t.right > t.left && t.right > 0 && t.bottom > 0 && t.left < innerWidth && t.top < innerHeight ? t : null; wrap.classList.toggle('aimed', !!target);
      if (target) Object.assign(spot.style, { left: `${target.left - 6}px`, top: `${target.top - 6}px`, width: `${target.right - target.left + 12}px`, height: `${target.bottom - target.top + 12}px` });
      place();
    };
    const next = () => { li++; if (li >= scenes[si].lines.length) { si++; li = 0; } if (si >= scenes.length) return finish(); show(); };
    wrap.addEventListener('click', () => { if (leaving || Date.now() - born < 180) return; if (!exit) { sfx.page(); return next(); } leaving = true; void exit().then(() => { leaving = false; if (wrap.isConnected) next(); }); });
    // Things move while people talk: cards pop open, the camera settles. Keep the light on the target.
    const watch = setInterval(() => { const t = scenes[si]?.bg ? null : opts.look?.(count), o = target; if ((!!t !== !!o) || (t && o && Math.abs(t.left - o.left) + Math.abs(t.top - o.top) + Math.abs(t.right - o.right) + Math.abs(t.bottom - o.bottom) > 3)) aim(); }, 120);
    addEventListener('resize', aim); root().append(wrap); next();
  });
}
export const talk = (lines: Line[], look?: Look, coach = true): Promise<void> => playStory([{ lines }], look ? { look, coach } : {});

// ---------- popups ----------
export function goalIcon(g: Goal): string { return g.kind === 'color' ? `t${g.color}` : g.kind === 'crate' ? 'b_crate' : g.kind === 'chick' ? 'b_cage' : 'snowtile'; }
export function goalImg(g: Goal): HTMLImageElement { const i = img(goalIcon(g)); if (g.kind === 'snow') i.src = './snowtile.svg'; return i; }
export function tasksPopup(go: (t: Task, pick: number) => void, play: () => void): void {
  const open = openTasks(save.tasks), ch = chapter(save.tasks), all = chapterCost(ch), spent = chapterTasks(ch).filter(t => save.tasks[t.id] !== undefined).reduce((n, t) => n + t.cost, 0);
  const fill = el('i'); fill.style.transform = `scaleX(${spent / all})`;
  const list = open.map(t => el('div', 'task', img(t.icon), el('span', '', t.title), button(`btn ${save.stars >= t.cost ? '' : 'plain'}`, () => {
    if (save.stars < t.cost) { p.close(); const q = popup('Not enough stars yet', {}, img('i_star', 'hero'), el('p', '', `You need ${t.cost} ${t.cost > 1 ? 'stars' : 'star'} for this one. ${save.tasks.cafe !== undefined ? 'Win a puzzle, or serve three orders at the café.' : 'Win a puzzle to earn a star!'}`), button('btn gold', () => { q.close(); play(); }, 'Play a puzzle')); return; }
    p.close(); if (t.pick) pickPopup(t, i => go(t, i)); else go(t, 0);
  }, img('i_star'), String(t.cost))));
  const p = popup('Farm to-do list', {}, el('div', 'bar', fill, el('b', '', `Chapter ${ch}: ${Math.round(spent / all * 100)}%`)), ...(list.length ? list : [img('lana_2', 'hero'), el('p', '', "That's everything for now! Chapter 3 is on the way. Until then, Chicken Town is still hungry! Keep the café busy and play the Daily Scramble.")]));
}
function pickPopup(t: Task, cb: (i: number) => void): void {
  const p = popup('Pick your favorite', {}, el('p', '', "This one's staying on the farm, so pick the one you love."), el('div', 'pick', ...t.pick!.map((o, i) => button('', () => { p.close(); cb(i); }, img(o.art), o.name))));
}
export function giftReady(): boolean { return save.giftDay !== today(); }
export function giftPopup(): void {
  const ready = giftReady(), n = save.giftCount % 7, at = ready ? n : (n + 6) % 7;
  const cells = GIFTS.map((g, i) => el('div', i < at || (!ready && i === at) ? 'done' : i === at ? 'now' : '', `Gift ${i + 1}`, img(g.art), g.label));
  const p = popup('Daily gift', {}, el('div', 'gift', ...cells), ready ? button('btn gold', () => {
    if (!giftReady()) return; const g = GIFTS[n]; save.giftDay = today(); save.giftCount++;
    save.coins += g.coins ?? 0; save.gold += g.gold ?? 0; if (g.lives) save.lives = MAX_LIVES;
    (['spatula', 'mitt', 'ball'] as Booster[]).forEach(b => { save.boosters[b] += g[b] ?? 0; }); flush(); refreshPills(); sfx.win(); p.close(); toast(g.art, g.label, 'Love, everybody on the farm'); document.querySelector('[data-id=gift] .dot')?.remove();
    if (save.giftCount >= 7) achieve('gifts');
  }, 'Open it!') : el('p', '', "That's it for today! Come back tomorrow for the next one. If you miss a day, it'll wait for you."));
}
const CALM = 60;
export function heartsPopup(then?: () => void): void {
  const full = save.lives >= MAX_LIVES;
  const p = popup('Hearts', {}, img('i_heart', 'hero'), el('p', '', full ? "You've got all five hearts. Go get 'em!" : save.lives ? `You have ${save.lives} left. A new one grows back every 20 minutes.` : "You're all out! A new one grows back every 20 minutes."),
    !full && button('btn gold', () => { if (save.coins < CALM) return toast('i_coin', 'Not enough coins', 'Win puzzles or sell some eggs'); save.coins -= CALM; save.lives = MAX_LIVES; flush(); refreshPills(); sfx.star(); p.close(); then?.(); }, 'Refill all', img('i_coin'), String(CALM)));
}
/** A web page cannot switch off the iPhone's own edge swipes. Guided Access can, and it is built into every iPhone. */
export function edgePopup(): void {
  const p = popup('Stop the pull-down', { cls: 'steps' }, el('p', '', "If you swipe from the very top of the screen, your iPhone opens notifications. Only the iPhone can turn that off, and it's easy:"),
    el('ol', '', el('li', '', 'Open iPhone Settings, Accessibility, Guided Access. Turn it on.'), el('li', '', 'Come back to the farm and triple-click the side button.'), el('li', '', 'Tap Start. Triple-click again when you want out.')), button('btn gold', () => p.close(), 'Got it'));
}
export function settingsPopup(): void {
  const t = (k: 'music' | 'sfx', name: string) => { const b = button('btn', () => { save[k] = !save[k]; flush(); applyVolume(); draw(); }); const draw = () => { b.className = `btn ${save[k] ? '' : 'plain'}`; b.textContent = `${name}: ${save[k] ? 'on' : 'off'}`; }; draw(); return b; };
  const p = popup('Settings', {}, el('div', 'row', t('music', 'Music'), t('sfx', 'Sounds')), el('p', '', "You won't miss anything with the sound off, because every sound has a speech bubble too. Your farm is only saved on this phone."),
    matchMedia('(pointer: coarse)').matches && button('btn', () => { p.close(); edgePopup(); }, 'Notifications keep popping down?'),
    button('btn plain', () => { p.close(); const q = popup('Start over?', {}, img('piper_0', 'hero'), el('p', '', "This wipes out the whole farm, all your stars and the memory book. You can't get it back."), el('div', 'row', button('btn', () => q.close(), 'Keep my farm'), button('btn red', () => { resetSave(); location.reload(); }, 'Erase it'))); }, 'Start over'));
}
export function bookPopup(onWear: () => void): void {
  const page = el('div', 'page'), has = (n?: string) => !n || save.tasks[n] !== undefined;
  const photo = (a: string, name: string, sub: string, ok: boolean) => el('div', `photo ${ok ? '' : 'no'}`, el('div', '', img(a)), ok ? name : '???', el('small', '', sub));
  const tabs: [string, () => Kid[]][] = [
    ['Family', () => [el('h2', '', 'The whole flock'), el('div', 'scroll', el('div', 'photos',
      photo('vanessa_2', 'Vanessa', 'Runs the place', true), photo('ryan_2', 'Ryan', 'In charge of butter', true), photo('lana_1', 'Lana', 'Just a little chicken', true), photo('piper_0', 'Piper', 'Not a fan of fences', true),
      photo('ace_1', 'Ace', 'Ball? Ball.', has('drift')), photo('sam_3', 'Sam', 'Would never. Probably.', has('cook')), photo('hen0', 'Henrietta', 'Always overdressed', has('coop')), photo('hen1', 'Professor Cluck', 'Read a book once', has('coop')),
      photo('hen7', 'Hennifer', 'Always cold', has('coop')), photo('hen6', 'Sir Crows-a-Lot', 'Not a morning person', has('barn')), photo('hen8', 'Goldie Hen', 'Thinks she\'s famous', has('hunt')), photo('hen2', 'Nugget', 'Doesn\'t get the joke', has('hunt')), ...SHOP_HENS.filter(h => save.hens[h.id]).map(h => photo(`hen${h.a}`, save.hens[h.id], 'Named by you', true))))]],
    ['Outfits', () => [el('h2', '', 'Tap an outfit to put it on'), el('div', 'scroll', el('div', 'photos', ...OUTFITS.map(o => { const ok = has(o.need), on = save.wear[o.who] === o.id; const b = photo(o.art, o.name, ok ? (on ? 'Wearing it' : '') : o.hint!, ok); if (on) b.classList.add('on'); if (ok) { b.classList.add('block'); b.addEventListener('click', () => { save.wear[o.who] = o.id; flush(); sfx.make(); onWear(); if (twinning(save.wear)) achieve('twins'); draw(1); }); } return b; })))]],
    ['Recipes', () => [el('h2', '', 'Family recipe box'), (save.recipes.length ? el('div', 'scroll recipes', ...RECIPES.filter(r => save.recipes.includes(r.id)).map(r => el('div', 'recipe', img(r.art), el('div', '', el('h3', '', r.name), el('small', '', `From ${r.by}`), el('ol', '', ...r.steps.map(s => el('li', '', s))), el('small', '', r.note))))) : el('div', '', img('i_pie', 'hero'), el('p', '', "It's empty for now. Get the stove working and you'll have your first recipe.")))]],
    ['Awards', () => [el('h2', '', `Awards: ${Object.keys(save.ach).length} of ${ACHIEVEMENTS.length}`), el('div', 'scroll', el('div', 'ach', ...ACHIEVEMENTS.map(a => el('div', save.ach[a.id] ? '' : 'no', img('i_star'), a.secret && !save.ach[a.id] ? el('span', '', 'Secret award', el('small', '', 'Vanessa might say something about it')) : el('span', '', a.name, el('small', '', a.how))))))]],
    ['The letter', () => [el('h2', '', 'Piper has your letter'), img(save.scraps ? 'i_scrap' : 'i_letter', 'hero'), el('p', '', save.scraps >= 2 ? "Two pieces down! Piper brought the second one herself, on New Year's Eve. The rest of the letter is still out there somewhere past Chicken Town." : save.scraps ? "You found the first piece! It's just a corner, but the seal's still on it. The rest is buried somewhere on the farm." : "Ryan wrote you a letter, and Piper's got it. Keep fixing up the farm. She's bound to slip up sooner or later."), el('p', '', save.decor.statue === undefined ? `Golden eggs: ${save.gold}. The farm shop takes them!` : `Golden eggs: ${save.gold}`)]],
  ];
  const btns = tabs.map(([n], i) => button('', () => draw(i), n));
  const draw = (i: number) => { btns.forEach((b, k) => b.classList.toggle('on', k === i)); page.replaceChildren(...(tabs[i][1]().filter(Boolean) as Node[])); };
  popup('', { cls: 'book' }, el('div', 'tabs', ...btns), page); draw(0);
}
/** Decorations, hens and (once the market is open) egg sales. A new decoration already has a spot, so closing the game here never loses it. */
export function shopPopup(on: { place: (id: string) => void; hen: (id: string, fresh: boolean) => void; upgraded?: (id: string) => void }, start = 0): void {
  let tab = start; const cafe = save.tasks.cafe !== undefined, tabs = el('div', 'row shoptabs');
  const market = save.tasks.market !== undefined, top = el('div', 'purse'), grid = el('div', 'shop'); save.seen.shop = 1; flush(); document.querySelector('[data-id=shop] .dot')?.remove();
  const pay = (price: number, gold = false): boolean => {
    const have = gold ? save.gold : save.coins; if (have < price) { const n = price - have; toast(gold ? 'i_gold' : 'i_coin', gold ? `You need ${n} more golden ${n > 1 ? 'eggs' : 'egg'}` : `You need ${n} more ${n > 1 ? 'coins' : 'coin'}`, gold ? 'They turn up in the story and in daily gifts' : 'Win puzzles or sell some eggs'); return false; }
    if (gold) save.gold -= price; else save.coins -= price; return true;
  };
  const tile = (id: string, pic: string, name: string, price: number, gold: boolean, own: string | false, go: () => void) => { const b = button(`btn ${own ? 'plain' : 'gold'}`, go, ...(own ? [own] : [img(gold ? 'i_gold' : 'i_coin'), String(price)])); b.dataset.buy = id; b.setAttribute('aria-label', own ? `${own} ${name}` : `Buy ${name} for ${price} ${gold ? 'golden eggs' : 'coins'}`); return el('div', '', img(pic), el('span', '', name), b); };
  const draw = () => {
    const sell = save.eggs * 4;
    tabs.replaceChildren(...(cafe ? ['Farm shop', 'Groceries', 'Upgrades'].map((n, i) => { const b = button(`btn ${tab === i ? 'gold' : 'plain'}`, () => { tab = i; draw(); }, n); b.dataset.tab = String(i); return b; }) : []));
    if (tab === 1) { top.replaceChildren(el('span', '', img('i_coin'), String(save.coins)), el('small', '', 'Missing one little thing? Three of each, fresh every day.')); grid.replaceChildren(...groceries(draw)); return; }
    if (tab === 2) { top.replaceChildren(el('span', '', img('i_coin'), String(save.coins)), el('small', '', 'Upgrades for the café. Each one is for keeps.')); grid.replaceChildren(...upgrades(draw, id => on.upgraded?.(id))); return; }
    top.replaceChildren(el('span', '', img('i_coin'), String(save.coins)), el('span', '', img('i_gold'), String(save.gold)), ...(market ? [save.eggs ? (() => { const b = button('btn', () => { if (!save.eggs) return; const c = save.eggs * 4; save.eggs = 0; save.coins += c; bump('sold'); flush(); refreshPills(); toast('i_coin', `Sold! +${c} coins`); draw(); }, `Sell ${save.eggs} ${save.eggs > 1 ? 'eggs' : 'egg'} for`, img('i_coin'), String(sell)); b.dataset.id = 'sell'; return b; })() : el('small', '', 'No eggs to sell right now')] : [el('small', '', 'Reopen the market stall to sell eggs here')]));
    grid.replaceChildren(...DECOR.filter(d => !d.ch || save.tasks.gate !== undefined).map(d => tile(d.id, d.art, d.name, d.price, !!d.gold, save.decor[d.id] !== undefined && 'Move', () => {
      if (save.decor[d.id] === undefined) {
        if (!pay(d.price, d.gold)) return; const used = Object.values(save.decor); save.decor[d.id] = SLOTS.findIndex((_, i) => !used.includes(i) && slotOpen(i, save.tasks.gate !== undefined)); flush(); refreshPills(); sfx.make();
        if (DECOR.every(q => q.gold || q.ch || save.decor[q.id] !== undefined)) achieve('decor');
      }
      p.close(); on.place(d.id);
    })), ...SHOP_HENS.map(h => tile(h.id, `hen${h.a}`, save.hens[h.id] ?? h.kind, h.price, false, !!save.hens[h.id] && 'Rename', () => {
      const fresh = !save.hens[h.id]; if (fresh) { if (!pay(h.price)) return; save.hens[h.id] = h.names[0]; flush(); refreshPills(); sfx.bawk(); if (SHOP_HENS.every(q => save.hens[q.id])) achieve('flock'); }
      p.close(); namePopup(h, () => on.hen(h.id, fresh));
    })));
  };
  const p = popup(cafe ? 'Market' : 'Farm shop', { cls: 'wide' }, tabs, top, el('div', 'scroll', grid)); draw();
}
function namePopup(h: ShopHen, done: () => void): void {
  const input = document.createElement('input'); input.className = 'block'; input.maxLength = 18; input.autocomplete = 'off'; input.setAttribute('autocapitalize', 'words'); input.spellcheck = false; input.value = save.hens[h.id]; input.setAttribute('aria-label', "Your hen's name");
  let over = false; const finish = () => { if (over) return; over = true; const n = input.value.replace(/\s+/g, ' ').trim(); if (n) save.hens[h.id] = n; flush(); input.blur(); scrollTo(0, 0); p.close(); done(); };
  const ok = button('btn gold', finish, "That's the one!"); ok.dataset.id = 'named'; const form = el('form', 'row', input, ok); form.addEventListener('submit', e => { e.preventDefault(); finish(); });
  // The card sits at the top so the phone keyboard never covers it.
  const p = popup('What should we call her?', { cls: 'name', close: finish }, el('div', 'row', img(`hen${h.a}`), el('div', '', form, el('div', 'row ideas', ...h.names.map(n => button('', () => { input.value = n; }, n)))))); p.card.parentElement!.classList.add('high');
}
export function notePopup(): void { const p = popup(NOTE.title, { cls: 'note' }, el('div', 'scroll', ...NOTE.lines.map(l => el('p', '', l)), el('p', 'from', NOTE.from)), button('btn gold', () => p.close(), 'Aww')); }

// ---------- full screen ----------
const standalone = (): boolean => matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || (navigator as any).standalone === true;
export const iphone = (): boolean => /iPhone|iPod/.test(navigator.userAgent);
/** Phones and tablets whose browser allows it go full screen on Play. iPhones do not allow it for web pages, in any browser. */
export function goFull(): void {
  if (standalone() || iphone() || !matchMedia('(pointer: coarse)').matches || document.fullscreenElement) return; const d = document.documentElement as any;
  try { const r = (d.requestFullscreen ?? d.webkitRequestFullscreen)?.call(d, { navigationUI: 'hide' }); r?.then?.(() => (screen.orientation as any)?.lock?.('landscape')?.catch?.(() => {}))?.catch?.(() => {}); } catch { /* stays in the browser window */ }
}
export const needsIcon = (): boolean => iphone() && !standalone();
export function iconPopup(): void {
  const p = popup('Play it full screen', { cls: 'steps' }, el('p', '', "iPhone browsers won't let a web page hide their bars. Open the game from your Home Screen and they're gone."),
    el('ol', '', el('li', '', 'Tap the Share button next to the address bar.'), el('li', '', 'Choose "Add to Home Screen".'), el('li', '', 'Open the game from its new icon.')),
    el('p', '', 'Do this before you get too far! The Home Screen game starts its own new farm.'), button('btn gold', () => p.close(), 'Got it'));
}
