import { LEVELS } from './data/levels';
import Phaser from 'phaser';
import { registerSW } from 'virtual:pwa-register';
import { el, button, edgePopup, iphone, root, img, playStory } from './ui/ui';
import { DECOR, SLOTS } from './data/shop';
import { STORY, TIPS } from './data/story';
import { measure, view } from './systems/view';
import { unlockAudio } from './systems/audio';
import { save, flush, once } from './systems/save';
import { Boot, Title } from './scenes/title';
import { Hub } from './scenes/hub';
import { Match } from './scenes/match';
import { Hunt } from './scenes/hunt';
import { Dance } from './scenes/dance';
import { Rush, Patrol, Spot } from './scenes/minis';

// Light deterrent only. The hash is public; nothing private ships with the game.
const PW_HASH = 'aa99a404b865b8dfbeed83b7ff711c2db3a042ff1ad729d5d5810d8e1f36a1a9', OK_KEY = 'ccbb_ok';
measure();
document.getElementById('rotate')!.classList.add('on');

let started = false;
function launch(): void {
  if (started) return; started = true; root().replaceChildren();
  void navigator.storage?.persist?.().catch(() => false);
  // Built for landscape: wait until the phone is turned before measuring the canvas.
  const go = () => {
    measure();
    const game = new Phaser.Game({
      type: Phaser.AUTO, parent: 'game', backgroundColor: '#27364f', width: Math.round(innerWidth * view.dpr), height: Math.round(innerHeight * view.dpr),
      scale: { mode: Phaser.Scale.NONE, zoom: 1 / view.dpr }, audio: { noAudio: true }, banner: false, render: { antialias: true, powerPreference: 'high-performance' }, input: { activePointers: 1, windowEvents: false },
      scene: [Boot, Title, Hub, Match, Hunt, Dance, Rush, Patrol, Spot],
    });
    let t = 0;
    const resize = () => { clearTimeout(t); t = window.setTimeout(() => {
      if (innerWidth < innerHeight && innerWidth <= 600) return; // portrait phone: the "turn me" card is showing
      measure(); game.scale.setZoom(1 / view.dpr); game.scale.resize(Math.round(innerWidth * view.dpr), Math.round(innerHeight * view.dpr));
      // Phaser leaves the on-screen size alone in this mode, which would stretch the picture and misplace touches.
      game.canvas.style.width = `${innerWidth}px`; game.canvas.style.height = `${innerHeight}px`; game.scale.refresh();
      game.events.emit('relayout');
    }, 120); };
    // The iPhone took the finger (notifications pulled down) or the game went to the back: scenes let go of any drag and stop their clocks.
    const stop = () => game.events.emit('interrupted'); addEventListener('touchcancel', stop); addEventListener('blur', stop); document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
    let y0 = 99; addEventListener('touchstart', e => { y0 = e.touches[0]?.clientY ?? 99; }, { capture: true, passive: true });
    addEventListener('touchcancel', () => { if (y0 < 40 && iphone() && !document.querySelector('.veil,.story') && game.scene.isActive('Hub') && once('tip_edge')) edgePopup(); });
    addEventListener('resize', resize); addEventListener('orientationchange', resize);
    if (import.meta.env.DEV || localStorage.getItem('ccbb_test')) (window as any).__cc = { game, save, flush, view, playStory, STORY, TIPS, SLOTS, DECOR, LEVELS };
  };
  if (innerWidth >= innerHeight || innerWidth > 600) go();
  else { const turn = () => { if (innerWidth >= innerHeight) { removeEventListener('resize', turn); setTimeout(go, 150); } }; addEventListener('resize', turn); }
}
async function sha(s: string): Promise<string> { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
function gate(): void {
  const input = document.createElement('input'); input.type = 'password'; input.autocomplete = 'off'; input.className = 'block'; input.setAttribute('aria-label', 'Secret coop password');
  const err = el('div', 'err'); err.setAttribute('role', 'alert'); const form = el('form', '', el('h1', '', 'Chicken Chicken', document.createElement('br'), 'Bawk Bawk'), 'Secret coop password, please', input) as HTMLFormElement;
  const attempt = async () => {
    unlockAudio(); if (!window.crypto?.subtle) { err.textContent = 'Open the secure (https) link to play.'; return; }
    for (const v of [input.value, input.value.trim()]) if (await sha(v) === PW_HASH) { try { localStorage.setItem(OK_KEY, PW_HASH); } catch { /* private mode: ask again next time */ } input.blur(); launch(); return; }
    err.textContent = 'That is not the coop password. Bawk.'; input.select();
  };
  form.append(button('btn gold', () => void attempt(), 'Bawk!'), err); form.addEventListener('submit', e => { e.preventDefault(); void attempt(); });
  root().append(el('div', 'gate', img('lana_1'), form));
}
let passed = false; try { passed = localStorage.getItem(OK_KEY) === PW_HASH; } catch { /* storage blocked */ }
if (passed) launch(); else gate();

// Updates install quietly and only switch over while she is on the title screen, never mid-puzzle.
const update = registerSW({ onNeedRefresh() { if (document.querySelector('.title,.gate,.load')) void update(true); } });
