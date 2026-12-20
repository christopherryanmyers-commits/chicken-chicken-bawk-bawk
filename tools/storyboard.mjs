// Every line of dialogue on contact sheets. node tools/storyboard.mjs <outdir> [width] [height]
import { chromium } from '@playwright/test'; import { preview } from 'vite';
const out = process.argv[2], W = +(process.argv[3] ?? 844), H = +(process.argv[4] ?? 390);
const srv = await preview({ preview: { port: 5196, strictPort: true } }), b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: W, height: H }, hasTouch: true, serviceWorkers: 'block' }); const errs = []; p.on('pageerror', e => errs.push(String(e)));
await p.addInitScript(() => { localStorage.setItem('ccbb_ok', 'aa99a404b865b8dfbeed83b7ff711c2db3a042ff1ad729d5d5810d8e1f36a1a9'); localStorage.setItem('ccbb_test', '1'); localStorage.setItem('ccbb_save_v2', JSON.stringify({ v: 2, giftDay: 'x', level: 1, seen: { intro: 1, welcome: 1 } })); });
await p.goto('http://localhost:5196/'); await p.click('[data-id=start]'); await p.waitForSelector('[data-id=play]');
const shots = []; const snap = async () => shots.push((await p.screenshot({ type: 'jpeg', quality: 80 })).toString('base64'));
const list = await p.evaluate(() => [...Object.entries(__cc.STORY).flatMap(([k, v]) => v.map((_, i) => ['STORY', k, i])), ...Object.keys(__cc.TIPS).map(k => ['TIPS', k, 0])]);
for (const [set, k, i] of list) {
  const n = await p.evaluate(([set, k, i]) => { const sc = set === 'STORY' ? __cc.STORY[k][i] : { lines: __cc.TIPS[k] }; void __cc.playStory([sc]); return sc.lines.length; }, [set, k, i]);
  for (let l = 0; l < n; l++) {
    await p.evaluate(async () => { for (const x of document.querySelectorAll('.story img')) await x.decode(); }); await p.waitForFunction(() => document.querySelector('.story').getAnimations({ subtree: true }).every(a => a.effect.getTiming().iterations === Infinity || a.playState === 'finished' || a.effect.getTiming().duration > 5000)); await snap();
    if (await p.evaluate(() => !!document.querySelector('.who.act'))) { await p.click('.say'); await p.waitForFunction(() => document.querySelector('.who').getBoundingClientRect().left < innerWidth * .12); await snap(); await p.waitForFunction(() => !document.querySelector('.story')); }
    else { await p.waitForTimeout(190); await p.click('.say'); }
  }
}
const s = await b.newPage({ viewport: { width: 1640, height: 100 } });
for (let i = 0; i < shots.length; i += 18) { await s.setContent('<body style="margin:0;background:#222;display:grid;grid-template-columns:repeat(3,1fr);gap:6px">' + shots.slice(i, i + 18).map(x => `<img style="width:100%" src="data:image/jpeg;base64,${x}">`).join('')); await s.evaluate(() => Promise.all([...document.images].map(i => i.decode()))); await s.screenshot({ path: `${out}/board${i / 18 + 1}.png`, fullPage: true }); }
console.log(shots.length, 'frames; errors:', errs.length ? errs : 'none'); await b.close(); await srv.close(); process.exit(0);
