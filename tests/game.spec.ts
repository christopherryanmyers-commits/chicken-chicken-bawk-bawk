import { test, expect, type Page } from '@playwright/test';
const HASH = 'aa99a404b865b8dfbeed83b7ff711c2db3a042ff1ad729d5d5810d8e1f36a1a9';
const seen = Object.fromEntries(['intro', 'welcome', 'firstStar', ...['match3', 'match4', 'crate', 'snow', 'chick', 'ice'].map(x => 'tip_' + x)].map(k => [k, 1]));
const day = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const base = () => ({ v: 2, seen, giftDay: day() }) as Record<string, any>;
let errors: string[] = [];
test.beforeEach(({ page }) => { errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); }); });
test.afterEach(() => { expect(errors).toEqual([]); });

async function start(page: Page, save?: object) {
  await page.addInitScript(([h, s]) => { localStorage.setItem('ccbb_ok', h as string); localStorage.setItem('ccbb_test', '1'); if (s && !localStorage.getItem('ccbb_save_v2')) localStorage.setItem('ccbb_save_v2', JSON.stringify(s)); }, [HASH, save] as const);
  await page.goto('/'); await page.locator('[data-id=start]').tap();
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
  await page.goto('/'); await page.locator('.gate input').fill('wrong'); await page.locator('.gate .btn').tap(); await expect(page.locator('.err')).toContainText('not the coop password'); await expect(page.locator('[data-id=start]')).toHaveCount(0);
});

test('a brand new player: story, level 1 by touch, first star, first repair', async ({ page }) => {
  await start(page); await expect(page.locator('.say')).toContainText('quiet'); for (let i = 0; i < 4; i++) { await page.locator('.say').tap(); await page.waitForTimeout(220); } await skipStory(page);
  await expect(page.locator('.say')).toContainText('First job', { timeout: 10_000 }); await skipStory(page); await page.locator('[data-id=play]').tap(); await page.locator('[data-id=go]').tap(); await expect(page.locator('.say')).toContainText('Swap two'); await skipStory(page); await idle(page);
  for (let i = 0; i < 20 && !(await page.locator('[data-id=home]').isVisible()); i++) { const before = await swipe(page); await page.waitForFunction(n => { const m = (window as any).__cc.game.scene.getScene('Match'); return m.e.movesLeft < n || m.over; }, before, { timeout: 5000 }); await idle(page); if (await page.evaluate(() => (window as any).__cc.game.scene.getScene('Match').over)) break; expect(await inSync(page)).toEqual([]); }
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
    await page.waitForFunction(() => !(window as any).__cc.game.scene.getScene('Hub').busy); await page.locator('[data-id=tasks]').tap(); const title = await page.locator('.task span').first().textContent(); await page.locator('.task .btn').first().tap(); if (await page.locator('.pick').isVisible()) await page.locator('.pick button').nth(i % 3).tap();
    await page.locator('.say').waitFor({ timeout: 15_000 }); await skipStory(page);
    if (title!.includes('lost chicks')) {
      await page.locator('.tray').waitFor(); for (let k = 0; k < 8; k++) { await page.waitForFunction(() => !(window as any).__cc.game.scene.getScene('Hunt').hinting); const p = await page.evaluate(() => { const s = (window as any).__cc.game.scene.getScene('Hunt'), o = [...s.left.values()][0] as any; s.look(o.x, o.y); s.cameras.main.preRender(); const c = s.cameras.main; return { x: (o.x - c.worldView.x) * c.zoom, y: (o.y - o.displayHeight * .6 - c.worldView.y) * c.zoom }; }); await page.touchscreen.tap(p.x, p.y); await page.waitForFunction(n => (window as any).__cc.game.scene.getScene('Hunt').found === n + 1, k, { timeout: 5000 }); }
      await page.locator('.say').waitFor({ timeout: 10_000 }); await skipStory(page); await page.getByText('Back to the farm').tap(); await page.locator('[data-id=tasks]').waitFor();
    }
    await page.waitForTimeout(150);
  }
  await page.locator('.story').waitFor({ timeout: 15_000 }); await skipStory(page); await expect(page.locator('.card')).toContainText('Chapter 1 complete'); const s = await saved(page); expect(s.stars).toBe(0); expect(s.scraps).toBe(1); expect(s.recipes).toEqual(['potpie']); await page.getByText('Hooray').tap(); await expect(page.locator('[data-id=play]')).toContainText('Daily Scramble');
});

test('menu taps never leak through to the farm', async ({ page }) => {
  await start(page, { ...base(), tasks: { drift: 0, coop: 0 }, level: 3 }); await page.locator('[data-id=tasks]').waitFor(); await page.waitForTimeout(400); const before = (await saved(page)).stats;
  await page.evaluate(() => { (window as any).hits = 0; (window as any).__cc.game.scene.getScene('Hub').input.on('pointerup', () => (window as any).hits++); });
  for (const id of ['tasks', 'book', 'gift', 'settings', 'play']) { await page.locator(`[data-id=${id}]`).tap(); await expect(page.locator('.card')).toBeVisible(); await page.locator('.x').tap(); await expect(page.locator('.card')).toHaveCount(0); } expect(await page.evaluate(() => (window as any).hits)).toBe(0); expect((await saved(page)).stats).toEqual(before);
});

test('hearts grow back, gift opens once, eggs sell', async ({ page }) => {
  await start(page, { ...base(), giftDay: '2020-01-01', level: 5, lives: 2, livesAt: Date.now() - 45 * 60_000, eggs: 10, coins: 0, tasks: { drift: 0, coop: 0, cook: 0, hunt: 0, barn: 0, market: 0 } });
  await page.getByText('Open it!').tap({ timeout: 10_000 }); let s = await saved(page); expect(s.coins).toBe(50); expect(s.lives).toBe(4); await page.locator('[data-id=gift]').tap(); await expect(page.getByText('Open it!')).toHaveCount(0); await page.locator('.x').tap();
  await page.evaluate(() => { const h = (window as any).__cc.game.scene.getScene('Hub'); h.objs.market[0].emit('pointerup'); }); await page.getByText('Sell for').tap(); s = await saved(page); expect(s.coins).toBe(90); expect(s.eggs).toBe(0);
});

test('starts in portrait, waits, then plays after turning; survives resizing mid-puzzle', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await page.addInitScript(([h, s]) => { localStorage.setItem('ccbb_ok', h as string); localStorage.setItem('ccbb_test', '1'); localStorage.setItem('ccbb_save_v2', JSON.stringify(s)); }, [HASH, { ...base(), level: 3 }] as const); await page.goto('/'); await expect(page.locator('#rotate')).toBeVisible(); await expect(page.locator('canvas')).toHaveCount(0);
  await page.setViewportSize({ width: 932, height: 430 }); await expect(page.locator('#rotate')).toBeHidden(); await page.locator('[data-id=start]').tap(); await enter(page); await page.setViewportSize({ width: 667, height: 375 }); await page.waitForTimeout(400); const n = await swipe(page); await page.waitForFunction(k => (window as any).__cc.game.scene.getScene('Match').e.movesLeft === k - 1, n); await idle(page); expect(await inSync(page)).toEqual([]);
  const box = await page.locator('.panel.tools').boundingBox(); expect(box!.x + box!.width).toBeLessThanOrEqual(667);
});

test('a damaged save does not stop the game', async ({ page }) => { await page.addInitScript(h => { localStorage.setItem('ccbb_ok', h); localStorage.setItem('ccbb_save_v2', '{oops'); }, HASH); await page.goto('/'); await expect(page.locator('[data-id=start]')).toBeVisible(); });

test.describe('offline', () => { test.use({ serviceWorkers: 'allow' });
  test('plays with no internet after the first visit', async ({ page, context }) => {
    await page.addInitScript(h => localStorage.setItem('ccbb_ok', h), HASH); await page.goto('/'); await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForFunction(async () => { const k = await caches.keys(); if (!k.length) return false; return (await (await caches.open(k[0])).keys()).length > 100; }); await context.setOffline(true); await page.reload(); await expect(page.locator('[data-id=start]')).toBeVisible({ timeout: 20_000 }); await page.locator('[data-id=start]').tap(); await expect(page.locator('.say')).toBeVisible();
    errors = errors.filter(e => !/ERR_INTERNET_DISCONNECTED/.test(e));
  }); });
