import { test, expect, type Page } from '@playwright/test';
const HASH = 'aa99a404b865b8dfbeed83b7ff711c2db3a042ff1ad729d5d5810d8e1f36a1a9';
const seen = Object.fromEntries(['intro', 'welcome', 'firstStar', 'tip_zoom', ...['match3', 'match4', 'crate', 'snow', 'chick', 'ice'].map(x => 'tip_' + x)].map(k => [k, 1]));
const day = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const base = () => ({ v: 2, seen, giftDay: day() }) as Record<string, any>;
let errors: string[] = [];
/** On the live site only the code is downloaded for every test. The pictures come from dist, or GitHub blocks this address for asking too much. */
if (process.env.LIVE) test.beforeEach(async ({ context }, info) => { if (!info.titlePath.includes('offline')) await context.route(/\/art\/[\w-]+\.webp$/, r => r.fulfill({ path: 'dist/art/' + r.request().url().split('/art/')[1] })); });
test.beforeEach(({ page }) => { errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); });
test.afterEach(() => { expect(errors).toEqual([]); });

async function start(page: Page, save?: object) {
  await page.addInitScript(([h, s]) => { localStorage.setItem('ccbb_ok', h as string); localStorage.setItem('ccbb_test', '1'); if (s && !localStorage.getItem('ccbb_save_v2')) localStorage.setItem('ccbb_save_v2', JSON.stringify(s)); }, [HASH, save] as const);
  await page.goto('./'); await page.locator('[data-id=start]').tap();
}
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('ccbb_save_v2')!));
const skipStory = async (page: Page) => { const s = page.locator('.story'); await s.waitFor(); const h = await s.elementHandle(); await page.locator('.skip').tap(); await page.waitForFunction(e => !(e as Element).isConnected, h); };
async function enter(page: Page) { await page.locator('[data-id=play]').tap(); await page.locator('[data-id=go]').tap(); await idle(page); }
const idle = (page: Page) => page.waitForFunction(() => { const m = (window as any).__cc.game.scene.getScene('Match'); return m?.scene.isActive() && m.e && (!m.playing || document.querySelector('.card')); }, null, { timeout: 60_000 });
const speed = (page: Page, n: number) => page.evaluate(k => { const m = (window as any).__cc.game.scene.getScene('Match'); m.tweens.timeScale = k; m.time.timeScale = k; }, n);
/** The pictures on screen must agree exactly with the rules engine. */
const inSync = (page: Page) => page.evaluate(() => {
  const m = (window as any).__cc.game.scene.getScene('Match'), bad: string[] = []; let tiles = 0;
  m.clearHint();
  m.e.each((c: any, r: number, k: number) => {
    if (!!m.blockers.get(r * 100 + k) !== !!c.blocker) bad.push(`blocker ${r},${k}`); if (!!m.snows.get(r * 100 + k) !== c.snow > 0) bad.push(`snow ${r},${k}`); if (!c.tile) return; tiles++;
    const p = m.pieces.get(c.tile.id); if (!p) { bad.push(`missing ${r},${k}`); return; }
    if (Math.abs(p.o.x - m.X(k)) > 1 || Math.abs(p.o.y - m.Y(r)) > 1) bad.push(`position ${r},${k}`); if (!c.tile.special && p.o.texture.key !== `t${c.tile.color}`) bad.push(`picture ${r},${k}`); if (!!p.ice !== c.tile.ice > 0) bad.push(`ice ${r},${k}`); if (p.o.alpha < .99) bad.push(`faded ${r},${k}`);
  });
  if (tiles !== m.pieces.size) bad.push(`ghost pieces ${m.pieces.size - tiles}`); return bad;
});
/** Finger swipe of the best move, through the real input path. */
async function swipe(page: Page) {
  const m = await page.evaluate(() => { const s = (window as any).__cc.game.scene.getScene('Match'), v = (window as any).__cc.view, c = s.cameras.main, mv = s.e.findMove(true); const at = (p: any) => ({ x: (s.X(p.c) - c.worldView.x) * c.zoom / v.dpr, y: (s.Y(p.r) - c.worldView.y) * c.zoom / v.dpr }); return { a: at(mv.a), b: at(mv.b), moves: s.e.movesLeft }; });
  const t = await page.context().newCDPSession(page); const send = (type: string, p?: { x: number; y: number }) => t.send('Input.dispatchTouchEvent', { type: type as any, touchPoints: p ? [p] : [] });
  await send('touchStart', m.a); await send('touchMove', { x: (m.a.x + m.b.x) / 2, y: (m.a.y + m.b.y) / 2 }); await send('touchMove', m.b); await send('touchEnd'); await t.detach(); return m.moves as number;
}

test('password gate turns strangers away', async ({ page }) => {
  await page.goto('./'); await page.locator('.gate input').fill('wrong'); await page.locator('.gate .btn').tap(); await expect(page.locator('.err')).toContainText('not the coop password'); await expect(page.locator('[data-id=start]')).toHaveCount(0);
});

test('a brand new player: story, level 1 by touch, first star, first repair', async ({ page }, info) => {
  // Same boards every run, so luck cannot fail the test. --repeat-each tries different ones.
  await page.addInitScript(n => { let a = n; Math.random = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }, info.repeatEachIndex + 1);
  await start(page); await expect(page.locator('.say')).toContainText('quiet'); for (let i = 0; i < 4; i++) { await page.locator('.say').tap(); await page.waitForTimeout(220); } await skipStory(page);
  await expect(page.locator('.say')).toContainText('First job', { timeout: 10_000 }); await skipStory(page); await page.locator('[data-id=play]').tap(); await page.locator('[data-id=go]').tap(); await expect(page.locator('.say')).toContainText('Swap two'); await skipStory(page); await idle(page);
  for (let i = 0; i < 28 && !(await page.locator('[data-id=home]').isVisible()); i++) { const before = await swipe(page); await page.waitForFunction(n => { const m = (window as any).__cc.game.scene.getScene('Match'); return m.e.movesLeft < n || m.over; }, before, { timeout: 5000 }); await idle(page); if (await page.evaluate(() => (window as any).__cc.game.scene.getScene('Match').over)) break; expect(await inSync(page)).toEqual([]); }
  const end = await page.evaluate(() => { const e = (window as any).__cc.game.scene.getScene('Match').e; return { won: e.won, moves: e.level.moves, need: e.goalLeft(0) }; }); expect(end.won, `level 1 ended with ${JSON.stringify(end)}`).toBe(true);
  await page.locator('[data-id=home]').tap({ timeout: 40_000 }); await expect(page.locator('.say')).toContainText('You got a star', { timeout: 15_000 }); await skipStory(page);
  const s = await saved(page); expect(s.stars).toBe(1); expect(s.level).toBe(2); await page.locator('[data-id=tasks]').tap(); await page.locator('.task .btn').tap(); await expect(page.locator('.say')).toBeVisible({ timeout: 10_000 }); await skipStory(page); const t = await saved(page); expect(t.stars).toBe(0); expect(t.tasks.drift).toBe(0);
});

for (const half of [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12]]) test(`levels ${half[0]}-${half.at(-1)}: pictures always match the rules`, async ({ page }) => {
  await start(page, { ...base(), level: half[0], streak: 3 }); await page.locator('[data-id=play]').waitFor();
  for (const l of half) {
    await page.waitForTimeout(300); await page.evaluate(n => { (window as any).__cc.save.level = n; (window as any).__cc.save.streak = 3; }, l); await enter(page); await speed(page, 5); expect(await inSync(page)).toEqual([]);
    for (let i = 0; i < 12; i++) { if (await page.locator('.card').isVisible()) break; await swipe(page); await page.waitForTimeout(30); await idle(page); if (await page.evaluate(() => (window as any).__cc.game.scene.getScene('Match').over)) break; expect(await inSync(page), `level ${l}, move ${i}`).toEqual([]); }
    await speed(page, 1); await page.evaluate(() => { const m = (window as any).__cc.game.scene.getScene('Match'); m.over = true; m.scene.start('Hub'); }); await page.locator('[data-id=play]').waitFor();
  }
});

test('running out of moves: buy more, then give up costs one heart', async ({ page }) => {
  await start(page, { ...base(), level: 4, coins: 100, streak: 2, lives: 5 }); await enter(page); await page.evaluate(() => { (window as any).__cc.game.scene.getScene('Match').e.movesLeft = 1; }); await swipe(page);
  await page.locator('[data-id=more]').tap({ timeout: 20_000 }); await expect(page.locator('[data-id=moves]')).toHaveText('5'); expect((await saved(page)).coins).toBe(10); await page.waitForFunction(() => !(window as any).__cc.game.scene.getScene('Match').playing);
  await page.evaluate(() => { (window as any).__cc.game.scene.getScene('Match').e.movesLeft = 1; }); await swipe(page); await page.locator('[data-id=more]').tap({ timeout: 20_000 }); await expect(page.locator('.toast')).toContainText('Not enough coins'); await page.locator('[data-id=give]').tap();
  const s = await saved(page); expect(s.lives).toBe(4); expect(s.streak).toBe(0); await page.locator('[data-id=retry]').tap(); await idle(page); expect(await inSync(page)).toEqual([]);
});

test('tools work and are used up', async ({ page }) => {
  await start(page, { ...base(), level: 6, boosters: { spatula: 1, mitt: 1, ball: 1 }, coins: 500 }); await enter(page); const moves = await page.locator('[data-id=moves]').textContent();
  const spot = await page.evaluate(() => { const s = (window as any).__cc.game.scene.getScene('Match'), v = (window as any).__cc.view, c = s.cameras.main; return { x: (s.X(3) - c.worldView.x) * c.zoom / v.dpr, y: (s.Y(2) - c.worldView.y) * c.zoom / v.dpr }; });
  for (const k of ['spatula', 'ball']) { await page.locator(`[data-id=${k}]`).tap(); await expect(page.locator('.banner')).toBeVisible(); await page.touchscreen.tap(spot.x, spot.y); await page.waitForFunction(b => (window as any).__cc.save.boosters[b] === 0, k); await idle(page); expect(await inSync(page)).toEqual([]); }
  await page.locator('[data-id=mitt]').tap(); await swipe(page); await page.waitForFunction(() => (window as any).__cc.save.boosters.mitt === 0); await idle(page); await expect(page.locator('[data-id=moves]')).toHaveText(moves!);
  await page.locator('[data-id=spatula]').tap(); await page.getByText('Buy one').tap(); expect((await saved(page)).boosters.spatula).toBe(1); expect((await saved(page)).coins).toBe(440);
});

test('the whole chapter can be finished with exactly 12 stars', async ({ page }) => {
  await start(page, { ...base(), level: 13, stars: 12 }); await page.locator('[data-id=tasks]').waitFor();
  for (let i = 0; i < 10; i++) {
    await page.waitForFunction(() => !(window as any).__cc.game.scene.getScene('Hub').busy); await page.locator('[data-id=tasks]').tap(); const title = await page.locator('.task span').first().textContent(); await page.locator('.task .btn').first().tap(); if (/snow friend|Decorate a tree|welcome arch/.test(title!)) await page.locator('.pick button').nth(i % 3).tap(); // a tap can land a moment after tap() returns, so wait for the choice
    await page.locator('.say').waitFor({ timeout: 15_000 }).catch(async () => { throw new Error(`${title}: no story. On screen: ${await page.locator('.veil').allTextContents()}`); }); await skipStory(page);
    if (title!.includes('missing chicks')) {
      await page.locator('.tray').waitFor(); for (let k = 0; k < 8; k++) { await page.waitForFunction(() => !(window as any).__cc.game.scene.getScene('Hunt').hinting); const p = await page.evaluate(() => { const s = (window as any).__cc.game.scene.getScene('Hunt'), o = [...s.left.values()][0] as any; s.look(o.x, o.y); s.cameras.main.preRender(); const c = s.cameras.main; return { x: (o.x - c.worldView.x) * c.zoom, y: (o.y - o.displayHeight * .6 - c.worldView.y) * c.zoom }; }); await page.touchscreen.tap(p.x, p.y); await page.waitForFunction(n => (window as any).__cc.game.scene.getScene('Hunt').found === n + 1, k, { timeout: 5000 }); }
      await page.locator('.say').waitFor({ timeout: 10_000 }); await skipStory(page); await page.getByText('Back to the farm').tap(); await page.locator('[data-id=tasks]').waitFor();
    }
    await page.waitForTimeout(150);
  }
  await page.locator('.story').waitFor({ timeout: 15_000 }); await skipStory(page); await expect(page.locator('.card')).toContainText('Chapter 1 complete'); const s = await saved(page); expect(s.stars).toBe(0); expect(s.scraps).toBe(1); expect(s.recipes).toEqual(['potpie']); await page.getByText('On to Chapter 2').tap(); await skipStory(page); await expect(page.locator('[data-id=play]')).toContainText('Level 13'); await expect(page.locator('[data-id=tasks]')).toContainText('Open the gate');
});

test('menu taps never leak through to the farm', async ({ page }) => {
  await start(page, { ...base(), tasks: { drift: 0, coop: 0 }, level: 3 }); await page.locator('[data-id=tasks]').waitFor(); await page.waitForTimeout(400); const before = (await saved(page)).stats;
  await page.evaluate(() => { (window as any).hits = 0; (window as any).__cc.game.scene.getScene('Hub').input.on('pointerup', () => (window as any).hits++); });
  for (const id of ['tasks', 'book', 'gift', 'settings', 'play']) { await page.locator(`[data-id=${id}]`).tap(); await expect(page.locator('.card')).toBeVisible(); await page.locator('.x').tap(); await expect(page.locator('.card')).toHaveCount(0); } expect(await page.evaluate(() => (window as any).hits)).toBe(0); expect((await saved(page)).stats).toEqual(before);
});

test('hearts grow back, gift opens once, eggs sell', async ({ page }) => {
  await start(page, { ...base(), giftDay: '2020-01-01', level: 5, lives: 2, livesAt: Date.now() - 45 * 60_000, eggs: 10, coins: 0, tasks: { drift: 0, coop: 0, cook: 0, hunt: 0, barn: 0, market: 0 } });
  await page.getByText('Open it!').tap({ timeout: 10_000 }); let s = await saved(page); expect(s.coins).toBe(50); expect(s.lives).toBe(4); await page.locator('[data-id=gift]').tap(); await expect(page.getByText('Open it!')).toHaveCount(0); await page.locator('.x').tap();
  await page.evaluate(() => { const h = (window as any).__cc.game.scene.getScene('Hub'); h.objs.market[0].emit('pointerup'); }); await page.locator('[data-id=sell]').tap(); s = await saved(page); expect(s.coins).toBe(90); expect(s.eggs).toBe(0);
});

test('starts in portrait, waits, then plays after turning; survives resizing mid-puzzle', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.addInitScript(([h, s]) => { localStorage.setItem('ccbb_ok', h as string); localStorage.setItem('ccbb_test', '1'); localStorage.setItem('ccbb_save_v2', JSON.stringify(s)); }, [HASH, { ...base(), level: 3 }] as const); await page.goto('./'); await expect(page.locator('#rotate')).toBeVisible(); await expect(page.locator('canvas')).toHaveCount(0);
  await page.setViewportSize({ width: 932, height: 430 }); await expect(page.locator('#rotate')).toBeHidden(); await page.locator('[data-id=start]').tap(); await enter(page); await page.setViewportSize({ width: 667, height: 375 }); await page.waitForTimeout(400); const n = await swipe(page); await page.waitForFunction(k => (window as any).__cc.game.scene.getScene('Match').e.movesLeft === k - 1, n); await idle(page); expect(await inSync(page)).toEqual([]);
  const box = await page.locator('.panel.tools').boundingBox(); expect(box!.x + box!.width).toBeLessThanOrEqual(667);
});

test('a damaged save does not stop the game', async ({ page }) => { await page.addInitScript(h => { localStorage.setItem('ccbb_ok', h); localStorage.setItem('ccbb_save_v2', '{oops'); }, HASH); await page.goto('./'); await expect(page.locator('[data-id=start]')).toBeVisible(); });

for (const [w, h] of [[844, 390], [667, 375], [932, 430], [750, 300], [1024, 768]]) test(`nobody hides behind the words in any scene at ${w}x${h}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h }); await start(page, base()); await page.locator('[data-id=play]').waitFor();
  const bad = await page.evaluate(async () => {
    const { playStory, STORY, TIPS } = (window as any).__cc, out: string[] = []; const scenes = [...Object.entries(STORY).flatMap(([k, v]: any) => v.map((s: any) => [k, s])), ...Object.entries(TIPS).map(([k, v]) => ['tip ' + k, { lines: v }])]; let n = 0;
    for (const [k, sc] of scenes) for (const line of sc.lines) {
      n++; void playStory([{ ...sc, lines: [line] }]); const st = document.querySelector('.story')!, q = (c: string) => st.querySelector(c) as HTMLImageElement | null, who = q('.who'), prop = q('.prop'); for (const i of [who, prop]) if (i) await i.decode();
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); for (let i = 0; i < 3; i++) { st.getAnimations({ subtree: true }).forEach(a => { try { a.finish(); } catch { a.cancel(); } }); await new Promise(r => setTimeout(r, 5)); }
      const R = (e: Element | null) => e?.getBoundingClientRect(), hit = (a?: DOMRect, b?: DOMRect) => !!a && !!b && a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2, tag = `${k}: ${line[1]} "${line[2].slice(0, 30)}"`;
      const a = R(who), say = R(q('.say')), badge = R(q('.say b')), skip = R(q('.skip')), inside = (r: DOMRect) => r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
      if (a) { if (hit(a, say) || hit(a, badge)) out.push(`${tag} is behind the text`); if (hit(a, skip)) out.push(`${tag} touches Skip`); if (!inside(a)) out.push(`${tag} is cut off`); if (a.height < innerHeight * .2) out.push(`${tag} is tiny`); if (!line[3] && hit(a, R(prop))) out.push(`${tag} covers the prop`); if (getComputedStyle(who!).visibility !== 'visible') out.push(`${tag} is invisible`); }
      if (!inside(say!) || hit(say, skip)) out.push(`${tag} text box does not fit`); if (hit(R(prop), say)) out.push(`${tag} prop is behind the text`); (st.querySelector('.skip') as HTMLElement).click();
    }
    return { out, n };
  });
  expect(bad.out).toEqual([]); expect(bad.n).toBeGreaterThan(50);
});

test('Piper snatches the letter live and runs off with it on the tap', async ({ page }) => {
  await start(page, base()); await page.locator('[data-id=play]').waitFor(); await page.evaluate(() => { const c = (window as any).__cc; void c.playStory(c.STORY.intro.slice(1)); });
  const prop = page.locator('.prop'), x = async (s: string) => (await page.locator(s).boundingBox())!; await expect(prop).toBeVisible(); await page.waitForTimeout(250); await page.locator('.say').tap(); await expect(page.locator('.say')).toContainText('Yoink');
  await page.waitForFunction(() => { const p = document.querySelector('.prop') as HTMLElement; return /rotate/.test(p.style.transform) && p.getAnimations().every(a => a.playState === 'finished'); }); const held = await x('.prop'), dog = await x('.who'); expect(held.x).toBeLessThan(dog.x); expect(held.x + held.width).toBeGreaterThan(dog.x); expect(held.x + held.width / 2).toBeLessThan(dog.x + dog.width * .25);
  await page.locator('.story').tap({ position: { x: 300, y: 60 } }); await page.waitForFunction(() => { const p = document.querySelector('.prop')?.getBoundingClientRect(), w = document.querySelector('.who')?.getBoundingClientRect(); return p && w && p.right < 0 && w.right < 0; }, null, { polling: 'raf' }); await expect(page.locator('.say')).toContainText('pancake');
});

for (const round of [1, 2, 3]) test(`farm speech bubbles never land under the counters or buttons, round ${round}`, async ({ page }) => {
  await start(page, { ...base(), level: 5, tasks: { drift: 0, coop: 0, cook: 0 } }); await page.locator('[data-id=play]').waitFor(); await page.waitForFunction(() => (window as any).__cc.game.scene.getScene('Hub').people.length === 5);
  for (let i = 0; i < 5; i++) for (const [cx, cy] of [[0, 0], [1015, 630], [2100, 1515]]) {
    const r = await page.evaluate(async ([n, x, y]) => {
      const h = (window as any).__cc.game.scene.getScene('Hub'), v = (window as any).__cc.view, find = () => h.children.list.filter((o: any) => o.type === 'Container' && o.depth >= 5000); h.look(x, y); find().forEach((o: any) => o.destroy()); h.dragged = 0; h.people[n].emit('pointerup');
      const t0 = performance.now(); while (!(find()[0]?.scale >= .999 && !h.tweens.getTweensOf(find()[0]).some((t: any) => t.data[0].key === 'scale' && t.progress < 1))) { if (performance.now() - t0 > 4000) return 'no bubble'; await new Promise(q => requestAnimationFrame(q)); }
      const b = find()[0].getBounds(), c = h.cameras.main, X = (q: number) => (q - c.worldView.x) * c.zoom / v.dpr, Y = (q: number) => (q - c.worldView.y) * c.zoom / v.dpr, box = { l: X(b.x), r: X(b.right), t: Y(b.y), b: Y(b.bottom) };
      if (box.l < 0 || box.t < 0 || box.r > innerWidth || box.b > innerHeight) return `off screen ${JSON.stringify(box)}`; for (const e of document.querySelectorAll('.pill,.round')) { const q = e.getBoundingClientRect(); if (box.l < q.right && q.left < box.r && box.t < q.bottom && q.top < box.b) return `under ${e.getAttribute('aria-label')}`; } return 'ok';
    }, [i, cx, cy]); expect(r, `person ${i} from ${cx},${cy}`).toBe('ok');
  }
});

test('farm shop: buy a decoration, move it by touch, and find it there next time', async ({ page }) => {
  await start(page, { ...base(), level: 5, coins: 200, tasks: { drift: 0, coop: 0 } }); await page.locator('[data-id=shop]').tap(); await page.locator('[data-buy=bench]').tap(); await page.locator('[data-id=placed]').waitFor();
  let s = await saved(page); expect(s.coins).toBe(60); expect(s.decor).toEqual({ bench: 0 }); await page.waitForTimeout(700);
  const at = await page.evaluate(() => { const { game, view, SLOTS } = (window as any).__cc, c = game.scene.getScene('Hub').cameras.main, U = 2100 / 900; return { x: (SLOTS[2][0] * U - c.worldView.x) * c.zoom / view.dpr, y: (SLOTS[2][1] * U - c.worldView.y) * c.zoom / view.dpr }; });
  await page.touchscreen.tap(at.x, at.y); await page.waitForFunction(() => (window as any).__cc.save.decor.bench === 2); await page.locator('[data-id=placed]').tap(); await expect(page.locator('[data-id=play]')).toBeVisible();
  await page.locator('[data-id=shop]').tap(); await expect(page.locator('[data-buy=bench]')).toHaveText('Move'); await page.locator('[data-buy=swing]').tap(); await expect(page.locator('.toast')).toContainText('You need 320 more coins'); s = await saved(page); expect(s.coins).toBe(60); expect(s.decor).toEqual({ bench: 2 });
  await page.reload(); await page.locator('[data-id=start]').tap(); await page.locator('[data-id=play]').waitFor();
  const o = await page.evaluate(() => { const { game, SLOTS } = (window as any).__cc, b = game.scene.getScene('Hub').decor.bench[0]; return [Math.round(b.x - SLOTS[2][0] * 2100 / 900), Math.round(b.y - SLOTS[2][1] * 2100 / 900)]; }); expect(o).toEqual([0, 0]);
});

test('farm shop: adopt a hen, name her, rename her', async ({ page }) => {
  await start(page, { ...base(), level: 5, coins: 600, tasks: { drift: 0, coop: 0 } }); await page.locator('[data-id=shop]').tap(); await page.locator('[data-buy=fluffy]').tap();
  const before = await page.evaluate(() => (window as any).__cc.game.scene.getScene('Hub').hens.length); await page.locator('.name input').fill('  Mrs   <b>Peck '); await page.locator('[data-id=named]').tap();
  let s = await saved(page); expect(s.hens.fluffy).toBe('Mrs <b>Peck'); expect(s.coins).toBe(380); expect(await page.evaluate(() => (window as any).__cc.game.scene.getScene('Hub').hens.length)).toBe(before + 1);
  await page.locator('[data-id=shop]').tap(); await expect(page.locator('.shop')).toContainText('Mrs <b>Peck'); await page.locator('[data-buy=fluffy]').tap(); await page.locator('.ideas button').first().tap(); await page.locator('[data-id=named]').tap();
  s = await saved(page); expect(s.hens.fluffy).toBe('Marshmallow'); expect(s.coins).toBe(380); expect(await page.evaluate(() => (window as any).__cc.game.scene.getScene('Hub').hens.length)).toBe(before + 1);
  await page.locator('[data-id=book]').tap(); await expect(page.locator('.photos')).toContainText('Marshmallow');
  await page.locator('.x').tap(); await page.locator('[data-id=shop]').tap(); await page.locator('[data-buy=speckled]').tap(); await page.locator('.name input').fill('   '); await page.locator('.name .x').tap(); s = await saved(page); expect(s.hens.speckled).toBe('Pepper'); expect(s.ach.flock).toBe(1);
});

test('farm shop: golden eggs buy the statue, and the note can be read again', async ({ page }) => {
  await start(page, { ...base(), level: 5, gold: 2, tasks: { drift: 0, coop: 0 } }); await page.locator('[data-id=shop]').tap(); await page.locator('[data-buy=statue]').tap(); await page.locator('[data-id=placed]').tap(); await expect(page.locator('.note')).toBeVisible();
  for (const [width, height] of [[844, 390], [667, 375], [932, 430], [750, 300]]) {
    await page.setViewportSize({ width, height }); await page.waitForTimeout(400);
    const r = await page.evaluate(() => { const c = document.querySelector('.note .scroll')!, b = document.querySelector('.note .btn')!.getBoundingClientRect(); c.scrollTop = 1e4; const f = document.querySelector('.note .from')!.getBoundingClientRect(), q = c.getBoundingClientRect(); return { signed: f.bottom <= q.bottom + 1 && f.top >= q.top, button: b.bottom <= innerHeight && b.top >= q.bottom - 1 }; });
    expect(r, `${width}x${height}`).toEqual({ signed: true, button: true });
  }
  const s = await saved(page); expect(s.gold).toBe(0); expect(s.coins).toBe(100); await page.locator('.note .x').tap(); await page.evaluate(() => { const h = (window as any).__cc.game.scene.getScene('Hub'); h.dragged = 0; h.decor.statue[0].emit('pointerup'); }); await expect(page.locator('.note')).toBeVisible();
});

test('no decoration can hide anyone, wherever she puts it', async ({ page }) => {
  await start(page, { ...base(), level: 13, tasks: { drift: 0, coop: 0, cook: 0 } }); await page.locator('[data-id=play]').waitFor();
  const bad = await page.evaluate(() => {
    const { game, save, SLOTS, DECOR } = (window as any).__cc, h = game.scene.getScene('Hub'), out: string[] = []; if (SLOTS.length < DECOR.length) out.push('not enough spots');
    for (const d of DECOR) SLOTS.forEach((_: any, i: number) => { save.decor = { [d.id]: i }; const o = h.drawDecor(d.id), b = o.getBounds(); for (const p of h.people) { const q = p.getBounds(), w = Math.min(b.right, q.right) - Math.max(b.x, q.x), t = Math.min(b.bottom, q.bottom) - Math.max(b.y, q.y); if (o.depth > p.depth && w > 0 && t > 0 && w * t > q.width * q.height * .12) out.push(`${d.id} at spot ${i} covers ${p.texture.key}`); } });
    return out;
  }); expect(bad).toEqual([]);
});

test('the fence crosses the whole farm, and the mended gate teases what comes next', async ({ page }) => {
  const tasks = { drift: 0, coop: 0, snow: 0, cook: 0, hunt: 0, barn: 0, tree: 0, market: 0 }; await start(page, { ...base(), level: 11, stars: 1, tasks }); await page.locator('[data-id=play]').waitFor();
  const gaps = () => page.evaluate(() => { const h = (window as any).__cc.game.scene.getScene('Hub'), all = [h.objs.fence[0], ...h.rails.filter((o: any) => o.texture.key.startsWith('d_rail'))].map((o: any) => o.getBounds()).sort((a: any, b: any) => a.x - b.x); let end = 0, worst = 0; for (const b of all) { worst = Math.max(worst, b.x - end); end = Math.max(end, b.right); } return { worst: Math.round(Math.max(0, worst)), end: end >= 2100, crooked: h.rails.filter((o: any) => o.texture.key === 'd_rail1').length }; });
  expect(await gaps()).toEqual({ worst: 0, end: true, crooked: 2 });
  // Where the gate sits on screen when she drags down to it: clear of every button.
  const gate = () => page.evaluate(() => { const h = (window as any).__cc.game.scene.getScene('Hub'), v = (window as any).__cc.view, c = h.cameras.main; h.look(h.cx, 9999); c.preRender(); const b = h.objs.fence[0].getBounds(), X = (q: number) => (q - c.worldView.x) * c.zoom / v.dpr, Y = (q: number) => (q - c.worldView.y) * c.zoom / v.dpr, r = { l: X(b.x), r: X(b.right), t: Y(b.y), b: Y(b.bottom) }; return { x: (r.l + r.r) / 2, y: (r.t + r.b) / 2, hit: [...document.querySelectorAll('.round,.todo,.play,.pill')].filter(e => { const q = e.getBoundingClientRect(); return r.l < q.right && q.left < r.r && r.t < q.bottom && q.top < r.b; }).map(e => e.className) }; });
  let g = await gate(); expect(g.hit).toEqual([]); await page.touchscreen.tap(g.x, g.y); await page.locator('.task', { hasText: 'Fix the fence' }).locator('.btn').tap(); await expect(page.locator('.say')).toContainText("Gate's fixed", { timeout: 10_000 }); await skipStory(page);
  expect(await gaps()).toEqual({ worst: 0, end: true, crooked: 0 }); await page.waitForFunction(() => !(window as any).__cc.game.scene.getScene('Hub').busy); await page.waitForTimeout(300);
  g = await gate(); await page.waitForTimeout(150); await page.touchscreen.tap(g.x, g.y); await expect(page.locator('.say')).toContainText('Ryan'); await expect(page.locator('.say')).toContainText('Not yet!'); await page.waitForTimeout(250); await page.locator('.say').tap(); await expect(page.locator('.story')).toHaveCount(0);
  await page.touchscreen.tap(g.x, g.y); await expect(page.locator('.say')).toContainText('big plans');
});

test('secret chicken dance: Vanessa says it, then tap Ryan', async ({ page }) => {
  await start(page, { ...base(), level: 5 }); await page.locator('[data-id=play]').waitFor(); await page.waitForFunction(() => (window as any).__cc.game.scene.getScene('Hub').people.length > 3);
  const poke = (i: number) => page.evaluate(n => { const h = (window as any).__cc.game.scene.getScene('Hub'); h.dragged = 0; h.people[n].emit('pointerup'); return h.cue > 0; }, i);
  await page.locator('[data-id=book]').tap(); await page.getByText('Awards').tap(); await expect(page.locator('.ach')).toContainText('Secret award'); await page.locator('.x').tap();
  let heard = false, other = false; for (let i = 0; i < 20 && !(heard && other); i++) { if (await poke(1)) { heard = true; if (!other) { await poke(3); heard = false; } } else { other = true; await poke(0); expect(await page.evaluate(() => (window as any).__cc.game.scene.getScene('Hub').busy)).toBe(false); } if (heard) break; }
  expect(heard && other).toBe(true); await poke(0); await page.waitForFunction(() => (window as any).__cc.game.scene.isActive('Dance'));
  const said = await page.evaluate(() => new Promise<string[]>(res => { const d = (window as any).__cc.game.scene.getScene('Dance'), out: string[] = []; const orig = d.say; d.say = function (w: string, t: string, ...r: any[]) { out.push(`${w}:${t}`); orig.call(this, w, t, ...r); if (t === 'BAWK BAWK!') res(out); }; }));
  expect(said).toEqual(['v:Chicken,', 'v:Chicken, chicken,', 'v:Chicken, chicken, chicken!', 'r:Bawk,', 'r:Bawk, bawk,', 'r:Bawk, bawk, bawk!', 'v:Chicken!', 'r:Bawk!', 'v:Chicken!', 'r:Bawk!', 'v:Chicken...', 'v:chicken...', 'v:chicken...', 'r:BAWK BAWK!']);
  await expect(page.locator('.toast')).toContainText('Just a Little Chicken', { timeout: 10_000 }); await page.locator('[data-id=danceback]').tap(); await page.locator('[data-id=play]').waitFor(); expect((await saved(page)).ach.dance).toBe(1);
});

test('sound comes back after the phone was locked', async ({ page }) => {
  await page.addInitScript(() => { const C = window.AudioContext, all: any[] = ((window as any).acs = []); (window as any).AudioContext = class extends C { dead = 0; constructor() { super(); all.push(this); } get currentTime() { return this.dead || super.currentTime; } resume() { return this.dead ? new Promise<void>(() => {}) : super.resume(); } }; });
  await start(page, base()); await page.locator('[data-id=play]').waitFor(); const ok = () => page.waitForFunction(() => { const a = (window as any).acs.at(-1); return !a.dead && a.state === 'running' && a.currentTime > .3; });
  await ok(); await page.waitForTimeout(1600);
  // An iPhone can come back "running" with a stopped clock...
  await page.evaluate(() => { const a = (window as any).acs.at(-1); a.dead = a.currentTime; }); await page.waitForTimeout(700); await page.locator('[data-id=settings]').tap(); await ok(); expect(await page.evaluate(() => (window as any).acs.length)).toBe(2);
  // ...or stay asleep and ignore every request to wake up.
  await page.waitForTimeout(1600); await page.evaluate(async () => { const a = (window as any).acs.at(-1); await a.suspend(); a.dead = a.currentTime; }); await page.locator('.x').tap(); await ok(); expect(await page.evaluate(() => (window as any).acs.length)).toBe(3);
});

test.describe('iPhone browser', () => { test.use({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/140.0 Mobile/15E148 Safari/604.1' });
  test('explains how to lose the browser bars, once, and keeps a button for it', async ({ page }) => {
    await page.addInitScript(h => localStorage.setItem('ccbb_ok', h), HASH); await page.goto('./'); await expect(page.locator('.card')).toContainText('Add to Home Screen'); const b = (await page.locator('.card').boundingBox())!; expect(b.y).toBeGreaterThanOrEqual(0); expect(b.y + b.height).toBeLessThanOrEqual(390); await page.getByText('Got it').tap();
    await page.reload(); await expect(page.locator('[data-id=start]')).toBeVisible(); await expect(page.locator('.card')).toHaveCount(0); await page.locator('.bars').tap(); await expect(page.locator('.card')).toBeVisible();
  }); });

test.describe('offline', () => { test.use({ serviceWorkers: 'allow' });
  test('plays with no internet after the first visit', async ({ page, context }) => {
    await page.addInitScript(h => localStorage.setItem('ccbb_ok', h), HASH); await page.goto('./'); await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForFunction(async () => { const k = await caches.keys(); if (!k.length) return false; return (await (await caches.open(k[0])).keys()).length > 100; }); await context.setOffline(true); await page.reload(); await expect(page.locator('[data-id=start]')).toBeVisible({ timeout: 20_000 }); await page.locator('[data-id=start]').tap(); await expect(page.locator('.say')).toBeVisible();
    errors = errors.filter(e => !/ERR_INTERNET_DISCONNECTED/.test(e));
  }); });

// ---------- Chapter 2 ----------
const CH1 = Object.fromEntries(['drift', 'coop', 'snow', 'cook', 'hunt', 'barn', 'tree', 'market', 'fence', 'arch', 'finale'].map(k => [k, 0]));
const ch2 = (extra: Record<string, any> = {}) => ({ ...base(), seen: { ...seen, ch2: 1, shop: 1 }, tasks: { ...CH1, ...extra.tasks }, level: 13, stars: 0, coins: 500, recipes: ['potpie'], ...extra, ...(extra.tasks ? { tasks: { ...CH1, ...extra.tasks } } : {}) });
const SEEN2 = { ...seen, ch2: 1, shop: 1, tip_cafe: 1, tip_rush: 1, tip_patrol: 1, tip_spot: 1 };

test('a farm that finished Chapter 1 before the update gets the Chapter 2 story and the gate job', async ({ page }) => {
  await start(page, { ...base(), tasks: CH1, level: 13, stars: 2, recipes: ['potpie'], scraps: 1 }); await skipStory(page);
  await expect(page.locator('[data-id=tasks]')).toContainText('Open the gate'); await page.locator('[data-id=tasks]').tap(); await expect(page.locator('.bar')).toContainText('Chapter 2: 0%');
  await page.locator('.task .btn').first().tap(); await skipStory(page); await expect.poll(async () => (await saved(page)).tasks.gate).toBe(0); await expect(page.locator('[data-id=tasks]')).toContainText('Clear the road');
});
test('Chapter 2 waits for Chapter 1: the button stays on the Daily Scramble until the finale', async ({ page }) => {
  const t = { ...CH1 }; delete t.finale; delete t.arch; await start(page, { ...base(), tasks: t, level: 13, stars: 0 });
  await expect(page.locator('[data-id=play]')).toContainText('Daily Scramble'); await page.locator('[data-id=tasks]').tap(); await expect(page.locator('.card')).not.toContainText('Open the gate');
});
test('café: serve three in a row without leaving the board; tips, the star and the Supper Bell all pay', async ({ page }) => {
  await start(page, ch2({ tasks: { gate: 0, road: 0, cafe: 0 }, seen: SEEN2, recipes: ['potpie', 'cornbread'], pantry: { carrot: 20, corn: 30, flour: 9, butter: 9, egg: 9, milk: 9 }, orders: [{ who: 'mayor', dishes: ['potpie'] }, { who: 'granny', dishes: ['cornbread'] }, { who: 'rosie', dishes: ['potpie'] }], specialDay: day() }));
  await expect(page.locator('[data-id=ticket]')).toContainText('Ready to serve'); await page.locator('[data-id=ticket]').tap(); await expect(page.locator('.order')).toHaveCount(3);
  for (const who of ['Mayor', 'Granny', 'Rosie']) { await page.locator('.order', { hasText: who }).locator('[data-serve]').tap(); await expect(page.locator('.cafebar')).toBeVisible(); await expect(page.locator('.order')).toHaveCount(3); }
  const s = await saved(page); expect(s.served).toBe(3); expect(s.stars).toBe(1); expect(s.coins).toBe(500 + 105 + 75 + 105 + 75); await expect(page.locator('.m-bell')).toContainText('rung');
});
test('café: gather for an order, win its harvest puzzle, and go straight back to serve it', async ({ page }) => {
  await start(page, ch2({ tasks: { gate: 0, road: 0, cafe: 0 }, seen: SEEN2, orders: [{ who: 'mayor', dishes: ['potpie'], id: 1, size: 0, at: Date.now() }], ticket: 2, specialDay: day() })); await page.locator('[data-id=ticket]').tap();
  await page.locator('.order', { hasText: 'Mayor' }).locator('[data-gather]').tap(); await expect(page.locator('.card')).toContainText('For Mayor'); await page.locator('[data-id=harvest]').tap(); await idle(page); expect(await inSync(page)).toEqual([]);
  expect(await page.evaluate(() => (window as any).__cc.game.scene.getScene('Match').level.goals.map((g: any) => g.color).sort())).toEqual([1, 3]);
  await page.evaluate(() => { const m = (window as any).__cc.game.scene.getScene('Match'); m.e.progress = m.e.level.goals.map((g: any) => g.n); m.win(); }); await page.locator('[data-id=servenow]').waitFor(); let s = await saved(page); expect(s.level).toBe(13); expect(s.stars).toBe(0);
  await page.locator('[data-id=servenow]').tap(); await page.locator('.order', { hasText: 'Mayor' }).locator('[data-serve]').tap(); s = await saved(page); expect(s.served).toBe(1); expect(s.pals.mayor).toBe(1);
});
test('café: the pantry never dries up once the story and the Daily Scramble are done', async ({ page }) => {
  await start(page, ch2({ tasks: { gate: 0, road: 0, cafe: 0 }, seen: SEEN2, level: 25, puzzleDay: day() })); await expect(page.locator('[data-id=play]')).toContainText('Harvest'); await page.locator('[data-id=play]').tap(); await page.locator('[data-id=harvest]').tap(); await idle(page);
});
test('a won match-3 puzzle gathers ingredients once the café is open', async ({ page }) => {
  await start(page, ch2({ tasks: { gate: 0, road: 0, cafe: 0 } })); await enter(page);
  await page.evaluate(() => { const m = (window as any).__cc.game.scene.getScene('Match'); m.e.cleared = [14, 7, 0, 30]; m.e.progress = m.e.level.goals.map((g: any) => g.n); m.win(); });
  await page.locator('[data-id=home]').waitFor(); const s = await saved(page); expect(s.pantry).toMatchObject({ egg: 2, corn: 1, carrot: 3 }); expect(s.level).toBe(14);
});
test('Kitchen Rush: fill five orders and win a star and groceries', async ({ page }) => {
  await start(page, ch2({ tasks: { gate: 0, road: 0, cafe: 0 }, level: 14 })); await page.locator('[data-id=play]').tap(); await expect(page.locator('.card')).toContainText('Kitchen Rush'); await page.locator('[data-id=go]').tap(); await skipStory(page); await page.waitForFunction(() => !(window as any).__cc.game.scene.getScene('Rush').over);
  for (let i = 0; i < 5; i++) { const c = page.locator('.folk').first(), want = (await c.getAttribute('data-want'))!.split(' '); for (const w of want) await page.locator(`[data-ing=${w}]`).tap(); await c.tap(); }
  await page.locator('[data-id=home]').waitFor(); const s = await saved(page); expect(s.level).toBe(15); expect(s.stars).toBe(1); for (const [i, n] of Object.entries({ milk: 2, flour: 2, butter: 1 })) expect(s.pantry[i], i).toBeGreaterThanOrEqual(n as number);
});
test('Piper Patrol: running out of time costs a heart and offers another go', async ({ page }) => {
  await start(page, ch2({ tasks: { gate: 0, road: 0, cafe: 0 }, level: 16, lives: 5 })); await page.locator('[data-id=play]').tap(); await page.locator('[data-id=go]').tap(); await skipStory(page);
  await page.evaluate(() => { (window as any).__cc.game.scene.getScene('Patrol').left = 50; }); await page.locator('[data-id=again]').waitFor(); expect((await saved(page)).lives).toBe(4);
  await page.locator('[data-id=again]').tap(); await expect(page.locator('.minibar')).toContainText('0 / 12');
});
test('Spot the Difference: every difference can be tapped on either side', async ({ page }) => {
  await start(page, ch2({ tasks: { gate: 0, road: 0, cafe: 0 }, level: 18, seen: { ...seen, ch2: 1, tip_spot: 1 } })); await page.locator('[data-id=play]').tap(); await page.locator('[data-id=go]').tap();
  await page.waitForFunction(() => !(window as any).__cc.game.scene.getScene('Spot').over);
  const pts = await page.evaluate(() => { const s = (window as any).__cc.game.scene.getScene('Spot'), c = s.cameras.main, v = (window as any).__cc.view; return s.left2.map((d: any, i: number) => { const a = d.a[i % 2]; return { x: (a.x - c.worldView.x) * c.zoom / v.dpr, y: (a.y - c.worldView.y) * c.zoom / v.dpr }; }); });
  expect(pts.length).toBe(5); for (const p of pts) await page.mouse.click(p.x, p.y);
  await page.locator('[data-id=home]').waitFor(); expect((await saved(page)).level).toBe(19);
});
test('the party hunt charges its star only once everything is found', async ({ page }) => {
  await start(page, ch2({ tasks: { gate: 0, road: 0, cafe: 0, goats: 0, mill: 0, mac: 0, cocoa: 0 }, stars: 1 })); await page.locator('[data-id=tasks]').tap(); await page.locator('.task .btn').first().tap(); await skipStory(page);
  await expect(page.locator('.banner')).toContainText('party things'); expect((await saved(page)).stars).toBe(1);
  await page.evaluate(async () => { const h = (window as any).__cc.game.scene.getScene('Hunt'), tray = document.querySelector('.tray') as HTMLElement; for (const i of [...h.left.keys()]) h.find(i, tray); });
  await skipStory(page); await expect(page.locator('.card')).toContainText("party's back on"); const s = await saved(page); expect(s.stars).toBe(0); expect(s.tasks.party).toBe(0);
});
test('the lower field: buildings, the line of customers, the goat and the mill all show up', async ({ page }) => {
  await start(page, ch2({ tasks: { gate: 0, road: 0, cafe: 0, goats: 0, mill: 0 }, recipes: ['potpie', 'cornbread'], dairyAt: Date.now() - 18 * 60000 * 3, millAt: Date.now() - 15 * 60000 * 2 }));
  await page.waitForFunction(() => (window as any).__cc.game.scene.getScene('Hub')?.customers?.length > 0);
  const n = await page.evaluate(() => { const h = (window as any).__cc.game.scene.getScene('Hub'); return { cust: h.customers.length, goat: !!h.goat, badges: Object.keys(h.badges).sort() }; });
  expect(n.cust).toBe(12); expect(n.goat).toBe(true); expect(n.badges).toEqual(['goats', 'mill']);
  await page.evaluate(() => { const h = (window as any).__cc.game.scene.getScene('Hub'); h.collect('dairy', h.objs.goats[0]); h.collect('mill', h.objs.mill[0]); });
  expect((await saved(page)).pantry).toMatchObject({ milk: 3, cheese: 2, butter: 1, flour: 2 });
});
test('New Year finale: the second letter piece and matching party outfits', async ({ page }) => {
  const t = Object.fromEntries(['gate', 'road', 'cafe', 'goats', 'mill', 'mac', 'cocoa', 'party', 'stage', 'deco'].map(k => [k, 0])); await start(page, ch2({ tasks: t, stars: 2, scraps: 1 }));
  await page.locator('[data-id=tasks]').tap(); await page.locator('.task .btn').first().tap(); await skipStory(page);
  await expect(page.locator('.card')).toContainText('Chapter 2 complete'); const s = await saved(page); expect(s.scraps).toBe(2); expect(s.tasks.finale2).toBe(0);
  await page.locator('.card .btn').tap(); await page.locator('[data-id=book]').tap(); await page.getByRole('button', { name: 'Outfits' }).tap(); await page.locator('.photo', { hasText: 'Party Sparkles' }).first().tap(); await page.locator('.photo', { hasText: 'Party Sparkles' }).last().tap();
  await expect(page.locator('.toast', { hasText: 'Twinning' })).toBeVisible();
});

// ---------- Nothing may cover what is being explained ----------
/** Steps through the dialogue on screen and reports every line whose words or speaker overlap the lit-up thing. */
const covered = (page: Page, tag: string, shot = '') => page.evaluate(async t => {
  const out: string[] = []; let aimed = 0, n = 0; const nap = (ms: number) => new Promise(r => setTimeout(r, ms));
  for (let i = 0; i < 200 && !document.querySelector('.story'); i++) await nap(50);
  for (let st = document.querySelector('.story') as HTMLElement | null; st?.isConnected; n++) {
    const q = (c: string) => st!.querySelector(c) as HTMLImageElement | null, who = q('.who'); await who?.decode().catch(() => {}); await nap(60); st.getAnimations({ subtree: true }).forEach(a => { try { a.finish(); } catch { a.cancel(); } }); await nap(30);
    // Whoever is talking has to be there, all of them. Piper once spoke from above the screen with only her paws showing.
    if (who) { const w = who.getBoundingClientRect(), k = q('.skip')!.getBoundingClientRect(), line = `${t} "${q('.say span')!.textContent!.slice(0, 34)}"`; if (w.left < -1 || w.top < -1 || w.right > innerWidth + 1 || w.bottom > innerHeight + 1) out.push(`${line}: the speaker is cut off`); if (w.height < innerHeight * .14) out.push(`${line}: the speaker is tiny`); if (w.left < k.right - 2 && k.left < w.right - 2 && w.top < k.bottom - 2 && k.top < w.bottom - 2) out.push(`${line}: the speaker touches Skip`); }
    if (st.classList.contains('aimed')) { aimed++; const R = (e: Element | null) => e?.getBoundingClientRect(), s = R(q('.spot'))!, hit = (a?: DOMRect) => !!a && Math.min(a.right, s.right - 7) - Math.max(a.left, s.left + 7) > 2 && Math.min(a.bottom, s.bottom - 7) - Math.max(a.top, s.top + 7) > 2, line = `${t} "${q('.say span')!.textContent!.slice(0, 34)}"`;
      if (hit(R(q('.say')))) out.push(`${line}: the words cover it`); if (hit(R(who))) out.push(`${line}: the speaker covers it`); const w = R(q('.say'))!; if (w.left < -1 || w.top < -1 || w.right > innerWidth + 1 || w.bottom > innerHeight + 1) out.push(`${line}: the words run off screen`); }
    // Whatever the scene drew, the words themselves must be the top thing on screen, all the way across.
    { const w = q('.say span')!.getBoundingClientRect(); for (const f of [.02, .25, .5, .75, .98]) for (const g of [.2, .8]) { const top = document.elementFromPoint(w.left + w.width * f, w.top + w.height * g); if (top && !st.contains(top)) { out.push(`${t} "${q('.say span')!.textContent!.slice(0, 34)}": hidden behind .${top.className}`); break; } } }
    await nap(140); st.click(); await nap(40); if (n > 30) break;
  }
  return { out, aimed, n };
}, tag);
const SIZES3 = [[844, 390], [667, 375], [932, 430]] as const;
/** A real iPhone has a notch at the sides and a bar at the bottom. */
const notch = async (page: Page, w: number) => { if (w < 800) return; const c = await page.context().newCDPSession(page); await c.send('Emulation.setSafeAreaInsetsOverride' as any, { insets: { left: 47, right: 47, bottom: 21, top: 0 } }); };
for (const [w, h] of SIZES3) for (const part of [0, 1, 2]) test(`every farm job shows off what was built, uncovered, at ${w}x${h}, part ${part + 1}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h }); await notch(page, w); await start(page, ch2({ seen: SEEN2 })); await page.locator('[data-id=play]').waitFor(); const bad: string[] = [];
  const jobs = ['drift', 'coop', 'snow', 'cook', 'barn', 'tree', 'market', 'fence', 'arch', 'gate', 'road', 'cafe', 'goats', 'mill', 'mac', 'cocoa', 'stage', 'deco'];
  for (const id of jobs.filter((_, i) => i % 3 === part)) {
    await page.evaluate(async ([j, all]) => { const { game, save } = (window as any).__cc, i = (all as string[]).indexOf(j as string); save.tasks = Object.fromEntries((all as string[]).slice(0, i).map(k => [k, 0])); if (i > 8) { save.tasks.finale = 0; save.tasks.hunt = 0; } save.stars = 9; const s = game.scene.getScenes(true).find((q: any) => q.scene.key !== 'Boot'); const up = new Promise(r => game.scene.getScene('Hub').events.once('create', r)); s.scene.start('Hub'); await up; }, [id, jobs] as const);
    await page.waitForFunction(() => { const h = (window as any).__cc.game.scene.getScene('Hub'); return h?.scene.isActive() && h.people?.length > 0 && !document.querySelector('.story'); });
    await page.evaluate(j => { const h = (window as any).__cc.game.scene.getScene('Hub'); document.querySelectorAll('.veil').forEach(v => v.remove()); h.busy = false; void h.doTask({ id: j, cost: 1, ch: ['gate', 'road', 'cafe', 'goats', 'mill', 'mac', 'cocoa', 'stage', 'deco'].includes(j) ? 2 : undefined }, 0); }, id);
    const r = await covered(page, id); bad.push(...r.out); if (!r.aimed && !['drift', 'road', 'mac'].includes(id)) bad.push(`${id}: nothing was lit up`);
  }
  expect(bad).toEqual([]);
});
for (const [w, h] of SIZES3) test(`every how-to points at its target without covering it at ${w}x${h}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h }); await notch(page, w); await start(page, ch2({ tasks: { gate: 0, road: 0, cafe: 0 }, seen: SEEN2, orders: [{ who: 'mayor', dishes: ['potpie'] }], specialDay: day() })); await page.locator('[data-id=play]').waitFor(); const bad: string[] = [], look = async (tag: string) => { const r = await covered(page, tag); bad.push(...r.out); if (!r.aimed) bad.push(`${tag}: nothing was lit up`); };
  await page.evaluate(() => { delete (window as any).__cc.save.seen.tip_cafe; }); await page.locator('[data-id=ticket]').tap(); await look('cafe'); await page.locator('.veil .x').tap();
  for (const [tip, level] of [['rush', 14], ['patrol', 16], ['spot', 18], ['match3', 1], ['crate', 0], ['snow', 0], ['chick', 0], ['ice', 0]] as const) {
    await page.evaluate(([t, l]) => { const { game, save } = (window as any).__cc; save.seen = { ...save.seen, tip_match3: 1, tip_match4: 1, tip_crate: 1, tip_snow: 1, tip_chick: 1, tip_ice: 1 }; delete save.seen['tip_' + t]; const all = (window as any).__cc.LEVELS, def = l ? all[(l as number) - 1] : all.find((q: any) => !q.mini && (t === 'crate' ? /c/i : t === 'snow' ? /s/i : t === 'chick' ? /k/i : /[ix]/).test(q.map.join('')));
      const s = game.scene.getScenes(true).find((q: any) => q.scene.key !== 'Boot'); s.scene.start(def.mini ? ({ rush: 'Rush', patrol: 'Patrol', spot: 'Spot' } as any)[def.mini.kind] : 'Match', { level: def, daily: false }); }, [tip, level] as const); await look(tip); }
  expect(bad).toEqual([]);
});

// ---------- Interruptions ----------
test('nothing she swipes sits in the strip where the iPhone pulls down notifications', async ({ page }) => {
  await start(page, base()); await enter(page);
  for (const [w, h] of SIZES3) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(500); const top = await page.evaluate(() => { const m = (window as any).__cc.game.scene.getScene('Match'), c = m.cameras.main, v = (window as any).__cc.view; let r0 = 99; m.e.each((q: any, r: number) => { if (q.tile) r0 = Math.min(r0, r); }); return (m.Y(r0) - m.cell / 2 - c.worldView.y) * c.zoom / v.dpr; }); expect(top, `${w}x${h}`).toBeGreaterThanOrEqual(29); }
});
test('a pulled-down notification drops the swipe and stops the clock', async ({ page }) => {
  await start(page, ch2({ tasks: { gate: 0, road: 0, cafe: 0 }, seen: SEEN2, level: 14 })); await page.locator('[data-id=play]').tap(); await page.locator('[data-id=go]').tap(); await page.waitForFunction(() => !(window as any).__cc.game.scene.getScene('Rush').over);
  await page.evaluate(() => dispatchEvent(new Event('touchcancel'))); await expect(page.locator('[data-id=paused]')).toBeVisible(); const left = () => page.evaluate(() => (window as any).__cc.game.scene.getScene('Rush').left as number), a = await left(); await page.waitForTimeout(600); expect(await left()).toBe(a);
  await page.getByRole('button', { name: 'Keep going' }).tap(); await page.waitForTimeout(400); expect(await left()).toBeLessThan(a);
});
test('winning while "Leave this puzzle?" is open closes the question and keeps the win', async ({ page }) => {
  await start(page, { ...base(), lives: 5 }); await enter(page); await swipe(page); await idle(page); await page.locator('[data-id=leave]').tap(); await expect(page.locator('.card')).toContainText('Leave this puzzle');
  await page.evaluate(() => { const m = (window as any).__cc.game.scene.getScene('Match'); m.e.progress = m.e.level.goals.map((g: any) => g.n); void m.resolve([]); }); await page.locator('[data-id=home]').waitFor(); await expect(page.locator('.veil')).toHaveCount(1); const s = await saved(page); expect(s.lives).toBe(5); expect(s.stars).toBe(1);
});
test('closing the game in the middle of a job keeps the star, the recipe and the groceries', async ({ page }) => {
  await start(page, ch2({ tasks: { gate: 0, road: 0 }, seen: SEEN2, stars: 2 })); await page.locator('[data-id=tasks]').tap(); await page.locator('.task .btn').first().tap(); await page.waitForTimeout(60); await page.reload(); const s = await saved(page);
  expect(s.tasks.cafe).toBe(0); expect(s.stars).toBe(0); expect(s.recipes).toContain('cornbread'); expect(s.pantry.corn).toBe(5); expect(s.orders.length).toBe(3);
});
test('closing the game during the party still gives the second letter piece', async ({ page }) => {
  const t = Object.fromEntries(['gate', 'road', 'cafe', 'goats', 'mill', 'mac', 'cocoa', 'party', 'stage', 'deco', 'invite'].map(k => [k, 0])); await start(page, ch2({ tasks: t, seen: SEEN2, scraps: 1 })); await skipStory(page); await expect(page.locator('.card')).toContainText('Chapter 2 complete'); expect((await saved(page)).scraps).toBe(2);
});

// ---------- Menus ----------
test('the kitchen says what the café is waiting for, and counts down as she cooks', async ({ page }) => {
  await start(page, ch2({ tasks: { gate: 0, road: 0, cafe: 0 }, seen: SEEN2, recipes: ['potpie', 'cornbread', 'pancakes'], pantry: { corn: 20, egg: 9, milk: 9 }, orders: [{ who: 'mayor', dishes: ['cornbread'] }, { who: 'peeps', dishes: ['cornbread', 'cornbread'] }, { who: 'rosie', dishes: ['pancakes'] }], specialDay: day() }));
  await page.locator('[data-id=ticket]').tap(); await page.locator('.veil [data-id=kitchen]').tap(); const row = page.locator('.dish', { hasText: 'Cornbread' });
  await expect(page.locator('.needed')).toHaveCount(2); await expect(page.locator('.dish').last()).not.toContainText('Recipe needed'); await expect(page.locator('.dish', { hasText: 'Pot Pie' })).not.toContainText('Recipe needed');
  for (const left of ['Recipe needed x3', 'Recipe needed x2', 'Recipe needed']) { await expect(row.locator('.needed')).toHaveText(left); await page.locator('[data-cook=cornbread]').tap(); } await expect(row.locator('.needed')).toHaveCount(0); await expect(row).toContainText('3 made');
});
for (const [w, h] of SIZES3) test(`the X closes every menu on the first tap, even off-center, at ${w}x${h}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h }); await start(page, ch2({ tasks: { gate: 0, road: 0, cafe: 0 }, seen: SEEN2, recipes: ['potpie', 'cornbread', 'scramble', 'pancakes', 'mac', 'cocoa', 'crumble'], stars: 1 })); await page.locator('[data-id=play]').waitFor();
  for (const id of ['kitchen', 'cafe', 'book', 'gift', 'shop', 'settings', 'tasks', 'play']) for (const [dx, dy] of [[0, 0], [-20, -10], [20, 20], [-20, 20]]) {
    await page.locator(`.hud [data-id=${id}]`).first().tap(); await page.locator('.veil .x').waitFor(); await page.waitForTimeout(380); const r = await page.evaluate(() => { const b = document.querySelector('.x')!.getBoundingClientRect(), t = document.querySelector('.card>h2')?.getBoundingClientRect(), c = document.querySelector('.card')!.getBoundingClientRect(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, title: !!t && t.right > b.left, top: c.top, bottom: c.bottom }; });
    expect(r.y, `${id}: the X is in the iPhone's strip`).toBeGreaterThan(30); expect(r.title, `${id}: the X touches the title`).toBe(false); expect(r.bottom, `${id}: runs off the bottom`).toBeLessThanOrEqual(h); expect(r.top, id).toBeGreaterThanOrEqual(0);
    await page.touchscreen.tap(r.x + dx, r.y + dy); await expect(page.locator('.veil'), `${id} at ${dx},${dy}`).toHaveCount(0, { timeout: 1500 });
  }
});

// ---------- Zoom ----------
/** Two real fingers on the glass, moving from gap a to gap b around (x, y). */
async function pinch(page: Page, x: number, y: number, a: number, b: number) {
  const t = await page.context().newCDPSession(page), at = (g: number) => [{ x: x - g / 2, y, id: 0 }, { x: x + g / 2, y, id: 1 }], send = (type: string, pts: object[]) => t.send('Input.dispatchTouchEvent', { type: type as any, touchPoints: pts as any });
  await send('touchStart', at(a).slice(0, 1)); await send('touchStart', at(a)); for (let i = 1; i <= 8; i++) { await send('touchMove', at(a + (b - a) * i / 8)); await page.waitForTimeout(16); } await send('touchEnd', at(b).slice(0, 1)); await send('touchEnd', []); await t.detach(); await page.waitForTimeout(80);
}
const cam = (page: Page) => page.evaluate(() => { const h = (window as any).__cc.game.scene.getScene('Hub'), c = h.cameras.main; c.preRender(); const w = c.worldView; return { z: h.z as number, l: w.x, t: w.y, r: w.right, b: w.bottom, floor: h.floor() as number, bubbles: h.children.list.filter((o: any) => o.type === 'Container' && o.depth >= 5000).length }; });
for (const [w, h] of SIZES3) for (const gate of [true, false]) test(`pinch zoom stops at the map's edges and gets close enough to see faces at ${w}x${h}, gate ${gate ? 'open' : 'shut'}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h }); await start(page, gate ? ch2({ tasks: { gate: 0, road: 0, cafe: 0 }, seen: SEEN2 }) : { ...base(), level: 5, tasks: { drift: 0, coop: 0, cook: 0 } }); await page.locator('[data-id=play]').waitFor(); await page.waitForTimeout(400);
  const inside = async (tag: string) => { const c = await cam(page); expect(c.l, tag).toBeGreaterThanOrEqual(-1.5); expect(c.t, tag).toBeGreaterThanOrEqual(-1.5); expect(c.r, tag).toBeLessThanOrEqual(2101.5); expect(c.b, tag).toBeLessThanOrEqual(c.floor + 1.5); expect(c.bubbles, `${tag}: a pinch is not a tap`).toBe(0); return c; };
  for (let i = 0; i < 3; i++) await pinch(page, w / 2, h / 2, 260, 50); const out = await inside('out'); expect(out.r - out.l).toBeGreaterThan(2098); expect(out.z).toBeLessThan(1);
  for (const [x, y] of [[w * .3, h * .35], [w * .7, h * .7]]) { for (let i = 0; i < 4; i++) await pinch(page, x, y, 60, 240); const c = await inside('in'); expect(c.z).toBeCloseTo(2.6, 1); for (let i = 0; i < 3; i++) await pinch(page, x, y, 260, 50); await inside('out again'); }
});
test('pinching keeps the spot between her fingers in place, and one finger still slides the farm', async ({ page }) => {
  await start(page, ch2({ tasks: { gate: 0, road: 0 }, seen: SEEN2 })); await page.locator('[data-id=play]').waitFor(); await page.waitForTimeout(400); const under = (x: number, y: number) => page.evaluate(([a, b]) => { const h = (window as any).__cc.game.scene.getScene('Hub'), v = (window as any).__cc.view, p = h.cameras.main.getWorldPoint(a * v.dpr, b * v.dpr); return { x: p.x, y: p.y }; }, [x, y]);
  const a = await under(420, 200); await pinch(page, 420, 200, 100, 180); const b = await under(420, 200); expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(12);
  const c = await cam(page), t = await page.context().newCDPSession(page), f = (type: string, x?: number) => t.send('Input.dispatchTouchEvent', { type: type as any, touchPoints: x ? [{ x, y: 200 }] : [] }); await f('touchStart', 500); for (const x of [470, 440, 400]) { await f('touchMove', x); await page.waitForTimeout(16); } await f('touchEnd'); await page.waitForTimeout(300); expect((await cam(page)).l).toBeGreaterThan(c.l + 40);
});
test('speech bubbles keep the same size on screen at any zoom', async ({ page }) => {
  await start(page, ch2({ tasks: { gate: 0, road: 0 }, seen: SEEN2 })); await page.waitForFunction(() => (window as any).__cc.game.scene.getScene('Hub').people?.length === 5); const seenAt: number[] = [];
  for (const z of [.8, 1, 2.6]) seenAt.push(await page.evaluate(async q => { const h = (window as any).__cc.game.scene.getScene('Hub'), v = (window as any).__cc.view, p = h.people[0]; h.look(p.x, p.y - 60, q); h.speak(p.x, p.y - p.displayHeight, 'Bawk bawk!', 1500); await new Promise(r => setTimeout(r, 900)); const b = h.children.list.filter((o: any) => o.type === 'Container' && o.depth >= 5000).pop(), r = b.getBounds(), out = r.height * h.cameras.main.zoom / v.dpr; await new Promise(r => setTimeout(r, 1300)); return out; }, z));
  for (const s of seenAt) expect(Math.abs(s - seenAt[1])).toBeLessThan(2);
});

// ---------- Family scenes ----------
type Seen = { most: Record<string, number>; far: Record<string, number>; said: string[] };
/** Watches every frame: how many pictures of each person there are, how far they went, and what got said. */
const watch = (page: Page) => page.evaluate(() => { const h = (window as any).__cc.game.scene.getScene('Hub'), w = (window as any).__w = { most: {}, far: {}, said: [] } as any;
  const who = (k: string) => /^(ryan|rcook|rbow)/.test(k) ? 'ryan' : /^(lana|lapron|lpjs|lsparkle)/.test(k) ? 'lana' : /^sam_/.test(k) ? 'sam' : /^ace_/.test(k) ? 'ace' : /^v(anessa|anchick|apron|sparkle|pjs)/.test(k) ? 'vanessa' : /^piper/.test(k) ? 'piper' : '';
  h.events.on('update', () => { const n: any = {}; for (const o of h.children.list) { if (o.texture?.key === '__MISSING') w.said.push('MISSING PICTURE'); if (o.type === 'Image' && o.visible) { const k = who(o.texture.key); if (k) n[k] = (n[k] ?? 0) + 1; } if (o.type === 'Container' && o.depth >= 5000) { const t = o.list[1]?.text; if (t && !w.said.includes(t)) w.said.push(t); } } for (const k in n) w.most[k] = Math.max(w.most[k] ?? 0, n[k]); for (const a of h.cast) w.far[a.who] = Math.max(w.far[a.who] ?? 0, Math.hypot(a.x - a.home.x, a.y - a.home.y)); }); });
const sights = (page: Page): Promise<Seen> => page.evaluate(() => (window as any).__w);
const allHome = async (page: Page) => { await page.waitForFunction(() => (window as any).__cc.game.scene.getScene('Hub').plays.size === 0, undefined, { timeout: 45_000 }); const c = await page.evaluate(() => (window as any).__cc.game.scene.getScene('Hub').cast.map((a: any) => ({ who: a.who, off: Math.hypot(a.x - a.home.x, a.y - a.home.y), key: a.img.texture.key, home: a.home.key, busy: a.busy }))); for (const a of c) { expect(a.off, a.who).toBeLessThan(1); expect(a.key).toBe(a.home); expect(a.busy).toBe(false); } };
const onFarm = async (page: Page, extra = {}) => { const errors: string[] = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); await start(page, ch2({ tasks: { gate: 0, road: 0, cafe: 0 }, seen: SEEN2, decor: { fire: 5 }, ...extra })); await page.waitForFunction(() => (window as any).__cc.game.scene.getScene('Hub').people?.length === 5); await page.waitForTimeout(400); await watch(page); return errors; };
const light = (page: Page) => page.evaluate(() => { const h = (window as any).__cc.game.scene.getScene('Hub'); h.dragged = 0; h.decor.fire[0].emit('pointerup'); });
const pester = (page: Page) => page.evaluate(() => { const h = (window as any).__cc.game.scene.getScene('Hub'); for (let i = 0; i < 3; i++) { h.dragged = 0; h.hens[0].o.emit('pointerup'); } });
for (const wear of ['ryan', 'ryancow', 'rcook', 'rbow']) test(`campfire: the real Ryan walks over, burns it and goes home, as ${wear}`, async ({ page }) => {
  const errors = await onFarm(page, { wear: { ryan: wear, vanessa: 'vanessa', lana: 'lana' } }); await light(page); await page.waitForTimeout(500); await allHome(page); const s = await sights(page);
  expect(s.far.ryan).toBeGreaterThan(200); expect(s.said).toContain("Perfectly golden. Okay. It's on fire."); for (const k in s.most) expect(s.most[k], `only one ${k}`).toBe(1); expect(errors).toEqual([]);
});
test('campfire endings take turns: Ace, then Lana, then just Ryan', async ({ page }) => {
  test.setTimeout(120_000); const errors = await onFarm(page); for (const line of ['*GULP* (Perfectly golden.)', "We don't have to tell Mommy.", 'Extra crispy. Just how I like it.']) { await light(page); await page.waitForTimeout(500); await allHome(page); expect((await sights(page)).said).toContain(line); } const s = await sights(page); for (const k in s.most) expect(s.most[k], k).toBe(1); expect(errors).toEqual([]);
});
for (const cooked of [true, false]) test(`three chicken taps: one Sam ${cooked ? 'wakes up, chases and goes back to sleep' : 'drops by before he has moved in'}`, async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(e.message)); await start(page, cooked ? ch2({ tasks: { gate: 0 }, seen: SEEN2 }) : { ...base(), level: 5, tasks: { drift: 0, coop: 0 }, seen: SEEN2 }); const n = cooked ? 5 : 4; await page.waitForFunction(q => (window as any).__cc.game.scene.getScene('Hub').people?.length === q, n); await page.waitForTimeout(400); await watch(page);
  await pester(page); await page.waitForTimeout(600); await allHome(page); const s = await sights(page); expect(s.most.sam).toBe(1); expect(s.far.sam).toBeGreaterThan(300); expect(s.said).toContain('*WOOF WOOF!* (I just wanna say hi!)'); expect(await page.evaluate(() => (window as any).__cc.game.scene.getScene('Hub').cast.length)).toBe(n); expect(errors).toEqual([]);
});
test('scenes stop cleanly when an outfit changes, a decoration moves or a puzzle starts', async ({ page }) => {
  const errors = await onFarm(page), hub = (fn: string) => page.evaluate(f => { const h = (window as any).__cc.game.scene.getScene('Hub'); new Function('h', f)(h); }, fn);
  await light(page); await pester(page); await page.waitForTimeout(2500); await hub("h.drawPeople()"); await allHome(page);
  await light(page); await page.waitForTimeout(3500); await hub("h.place('fire')"); await allHome(page); await page.locator('[data-id=placed]').tap();
  await light(page); await page.waitForTimeout(3000); await hub("h.scene.start('Dance')"); await page.waitForTimeout(1500); const s = await sights(page); for (const k in s.most) expect(s.most[k], k).toBe(1); expect(errors).toEqual([]);
});
test('the camera follows a scene until she touches the screen', async ({ page }) => {
  await onFarm(page); await light(page); await page.waitForTimeout(1800); const at = () => page.evaluate(() => { const h = (window as any).__cc.game.scene.getScene('Hub'); return { z: h.z as number, x: h.cx as number, shot: !!h.shot }; }); expect((await at()).z).toBeGreaterThan(1.4);
  await page.touchscreen.tap(700, 180); await page.waitForTimeout(150); const a = await at(); expect(a.shot).toBe(false); await page.waitForTimeout(1200); const b = await at(); expect(Math.abs(a.z - b.z) + Math.abs(a.x - b.x)).toBeLessThan(2);
});
test('from home, everyone can walk to a campfire in any spot without going through anything', async ({ page }) => {
  await onFarm(page, { tasks: Object.fromEntries([...Object.keys(ch2().tasks), 'gate', 'road', 'cafe', 'goats', 'mill', 'stage', 'cocoa', 'deco'].map(k => [k, 0])) });
  const bad = await page.evaluate(() => { const h = (window as any).__cc.game.scene.getScene('Hub'), { SLOTS, save } = (window as any).__cc, f = h.farm, out: string[] = []; SLOTS.forEach((_: any, i: number) => { save.decor = { fire: i }; const o = h.drawDecor('fire'), sides = [1, -1].filter(d => f.free(o.x - d * 35 * f.U, o.y - 7 * f.U, o)); if (!sides.length) out.push(`slot ${i}: nowhere to stand`);
    for (const who of ['ryan', 'lana', 'ace']) for (const d of sides) { const a = f.actor(who), w = h.way(a, o.x - d * 35 * f.U, o.y - 7 * f.U); if (!w.ok) out.push(`slot ${i}: ${who} walks through something`); } }); return out; }); expect(bad).toEqual([]);
});
/** What each thing on the farm gets the family to say, one line per ending. */
const SCENES: Record<string, string[]> = {
  bench: ['Room for two. Or three.', '*distant BAWK* ...Or that.'], swing: ["I'm good. I meant to do that.", 'Do NOT tell your mother.'], sled: ['Mommy needs a second.', 'So close.'], fort: ['Okay! I give up! You win!', '*CHOMP* (Got it!)'], hay: ['(How do I look?)', "(Found Ryan's other sock!)"],
  doghouse: ['(Home sweet home.)', 'Piper: "It\'s MY house now."'], scope: ["That's an airplane.", 'I know what I said.'], stage: ['...Nobody saw that.', 'My knees say no.'], cocoa: ['Can I buy ten more?', 'Best cocoa in Chicken Town.', 'BAWK! Ace licked me!'], feeder: ['ACE.', "Nobody move. I'm a princess."], barn: ["We don't have a cow.", "Wrong house, buddy. Coop's over there."],
  tree: ['Perfect.'], arch: ['*smooch*'], lantern: ['I hit it. That fixed it.'], cart: ['Worth it.'], coop: ['One at a time, ladies.'],
};
const DONE = Object.fromEntries(['gate', 'road', 'cafe', 'goats', 'mill', 'stage', 'cocoa', 'deco'].map(k => [k, 0]));
const poke = (page: Page, id: string) => page.evaluate(k => { const h = (window as any).__cc.game.scene.getScene('Hub'); h.dragged = 0; (h.decor[k]?.[0] ?? h.objs[k][0]).emit('pointerup'); }, id);
for (const [id, lines] of Object.entries(SCENES)) test(`${id}: the real family comes over, does it and goes home`, async ({ page }) => {
  const errors = await onFarm(page, { tasks: DONE, decor: ['stage', 'cocoa', 'tree', 'arch', 'barn', 'coop'].includes(id) ? {} : { [id]: 5 } }); await page.evaluate(() => { (window as any).__cc.game.scene.getScene('Hub').piperT = 1e9; });
  for (const line of lines) { await poke(page, id); await poke(page, id); expect(await page.evaluate(() => (window as any).__cc.game.scene.getScene('Hub').plays.size)).toBe(1); await page.waitForTimeout(400); await allHome(page); expect((await sights(page)).said).toContain(line); }
  const s = await sights(page); expect(s.said).not.toContain('MISSING PICTURE'); for (const k in s.most) expect(s.most[k], `only one ${k}`).toBe(1); expect(errors).toEqual([]);
});
for (const id of ['fire', 'bench', 'swing', 'sled', 'fort', 'hay', 'doghouse', 'scope', 'lantern', 'cart', 'feeder']) test(`${id}: works in every spot on the farm, and stops cleanly halfway (fast forward)`, async ({ page }) => {
  const errors = await onFarm(page, { tasks: DONE });
  const bad = await page.evaluate(async id => {
    const { game, SLOTS, save } = (window as any).__cc, h = game.scene.getScene('Hub'), out: string[] = []; h.piperT = 1e9; let now = performance.now(), dt = 50; game.loop.sleep(); h.tweens.getDelta = () => dt;
    const step = async () => { now += dt; h.sys.step(now, dt); for (let i = 0; i < 6; i++) await Promise.resolve(); };
    const settled = (tag: string, o: any, was: any) => { for (const a of h.cast) if (Math.hypot(a.x - a.home.x, a.y - a.home.y) > 1 || a.img.texture.key !== a.home.key || a.busy || a.hidden || a.size !== 1 || a.front || a.lift || a.tilt) out.push(`${tag}: ${a.who} is not back to normal`); if (Math.abs(o.x - was.x) > 1 || o.texture.key !== was.k || Math.abs(o.angle) > .1 || o.depth !== was.d || o.flipX) out.push(`${tag}: ${id} was not put back`); };
    for (let slot = 0; slot < SLOTS.length; slot++) for (const stop of [0, 90]) {
      save.decor = { [id]: slot }; const o = h.drawDecor(id), was = { x: o.x, k: o.texture.key, d: o.depth }, tag = `spot ${slot}${stop ? ' stopped' : ''}`; h.dragged = 0; h.showing.clear(); o.emit('pointerup'); if (!h.plays.size) { out.push(`${tag}: did not start`); continue; } let n = 0;
      while (h.plays.size && n++ < 1600) { await step(); if (n % 5 === 0) for (const a of h.cast) if (a.x < 0 || a.x > 2100 || !Number.isFinite(a.x + a.y + a.lift + a.tilt)) { out.push(`${tag}: ${a.who} left the farm`); break; } if (n === stop) h.cutAll(); }
      if (n >= 1600) { out.push(`${tag}: never finished`); h.cutAll(); } for (let i = 0; i < 12; i++) await step(); settled(tag, o, was);
    } return [...new Set(out)]; }, id);
  expect(bad).toEqual([]); expect(errors).toEqual([]);
});
