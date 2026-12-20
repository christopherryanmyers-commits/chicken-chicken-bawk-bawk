// Visual tour: screenshots of every screen at phone size. node tools/tour.mjs <outdir> [width] [height]
import { chromium } from '@playwright/test'; import { preview } from 'vite';
const out = process.argv[2], W = +(process.argv[3] ?? 844), H = +(process.argv[4] ?? 390);
const srv = await preview({ preview: { port: 5197, strictPort: true } });
const b = await chromium.launch({ channel: 'chrome' }); const errs = [];
const open = async (save) => {
  const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await c.addInitScript(s => { localStorage.setItem('ccbb_ok', 'aa99a404b865b8dfbeed83b7ff711c2db3a042ff1ad729d5d5810d8e1f36a1a9'); localStorage.setItem('ccbb_test', '1'); if (s && !localStorage.getItem('ccbb_save_v2')) localStorage.setItem('ccbb_save_v2', JSON.stringify(s)); }, save);
  const p = await c.newPage(); const cdp = await c.newCDPSession(p); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { left: 47, right: 47, bottom: 21, top: 0 } }); p.on('pageerror', e => errs.push(String(e))); p.on('console', m => m.type() === 'error' && errs.push(m.text())); await p.goto('http://localhost:5197/'); await p.waitForSelector('[data-id=start]'); return p; };
const shot = async (p, n, ms = 500) => { await p.waitForTimeout(ms); await p.screenshot({ path: `${out}/${n}.png` }); };
const seen = Object.fromEntries(['intro', 'welcome', 'firstStar', ...['match3', 'match4', 'crate', 'snow', 'chick', 'ice'].map(x => 'tip_' + x)].map(k => [k, 1]));
const d = new Date(), gd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const base = { v: 2, seen, giftDay: gd, coins: 340, stars: 3 };
await Promise.all([
  (async () => { const p = await open(null); await shot(p, '01_title', 700); await p.click('[data-id=start]'); await shot(p, '02_story'); for (let i = 0; i < 3; i++) { await p.click('.story'); await p.waitForTimeout(260); } await shot(p, '03_story2'); for (let i = 0; i < 2; i++) { await p.click('.story'); await p.waitForTimeout(260); } await shot(p, '04_kitchen'); await p.click('.skip'); await shot(p, '05_hub_new', 1500); await p.click('.skip'); await shot(p, '06_hub'); await p.click('[data-id=tasks]'); await shot(p, '07_tasks'); })(),
  (async () => { const p = await open({ ...base, level: 13, tasks: { drift: 0, coop: 0, snow: 1, cook: 0, hunt: 0, barn: 0, tree: 0, market: 0, fence: 0, arch: 1, finale: 0 }, recipes: ['potpie'], scraps: 1, gold: 2, ach: { first: 1, hard: 1 } }); await p.click('[data-id=start]'); await shot(p, '10_hub_done', 1200); await p.click('[data-id=book]'); await shot(p, '11_book'); for (const [i, n] of ['outfits', 'recipes', 'awards', 'letter'].entries()) { await p.click(`.tabs button:nth-child(${i + 2})`); await shot(p, `12_${n}`, 250); } })(),
  (async () => { const p = await open({ ...base, giftDay: '', level: 6, streak: 2, tasks: { drift: 0, coop: 0 } }); await p.click('[data-id=start]'); await shot(p, '20_gift', 900); await p.click('.x'); await p.click('[data-id=play]'); await shot(p, '21_levelcard'); await p.click('[data-id=go]'); await shot(p, '22_level6', 1600); })(),
  ...[4, 7, 9, 12].map(async l => { const p = await open({ ...base, level: l, streak: 0 }); await p.click('[data-id=start]'); await p.waitForTimeout(800); await p.click('[data-id=play]'); await p.click('[data-id=go]'); await shot(p, `3_level${l}`, 900); }),
  (async () => { const p = await open({ ...base, level: 8, tasks: { drift: 0, coop: 0, cook: 0 } }); await p.click('[data-id=start]'); await p.waitForTimeout(700); await p.evaluate(() => window.__cc.game.scene.getScene('Hub').scene.start('Hunt')); await shot(p, '40_hunt', 2300); })(),
]);
console.log('errors:', errs.length ? errs : 'none'); await b.close(); await srv.close(); process.exit(0);
