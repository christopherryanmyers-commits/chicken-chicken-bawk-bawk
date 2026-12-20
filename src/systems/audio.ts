// All sound is synthesised here until real recordings arrive. To use a recording, drop e.g.
// public/audio/bawk.mp3 and add its name to RECORDED. Every sound also has a text bubble: she plays muted.
import { save } from './save';
const RECORDED: string[] = []; // 'bawk','giggle','woof','bark','howl'
let ac: AudioContext | null = null, master: GainNode, musicBus: GainNode, fxBus: GainNode;
const buffers: Record<string, AudioBuffer> = {};
export function unlockAudio(): void {
  if (!ac) {
    const C = window.AudioContext ?? (window as any).webkitAudioContext; if (!C) return;
    ac = new C(); master = ac.createGain(); const comp = ac.createDynamicsCompressor(); master.connect(comp).connect(ac.destination);
    musicBus = ac.createGain(); fxBus = ac.createGain(); musicBus.connect(master); fxBus.connect(master); applyVolume();
    for (const n of RECORDED) fetch(`./audio/${n}.mp3`).then(r => r.arrayBuffer()).then(b => ac!.decodeAudioData(b)).then(b => { buffers[n] = b; }).catch(() => {});
    setInterval(music, 200);
  }
  if (ac.state !== 'running') void ac.resume().catch(() => {});
}
export function applyVolume(): void { if (!ac) return; musicBus.gain.value = save.music ? .34 : 0; fxBus.gain.value = save.sfx ? .9 : 0; }
document.addEventListener('visibilitychange', () => { if (!ac) return; if (document.hidden) void ac.suspend(); else void ac.resume().catch(() => {}); });

function tone(f: number, at = 0, dur = .12, type: OscillatorType = 'triangle', vol = .16, slide = 1, bus = fxBus): void {
  if (!ac || ac.state !== 'running') return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide !== 1) o.frequency.exponentialRampToValueAtTime(f * slide, t + dur);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(bus); o.start(t); o.stop(t + dur + .02);
}
function noise(at: number, dur: number, vol: number, freq: number, q = 1): void {
  if (!ac || ac.state !== 'running') return;
  const t = ac.currentTime + at, b = ac.createBuffer(1, Math.ceil(ac.sampleRate * dur), ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol; s.connect(f).connect(g).connect(fxBus); s.start(t);
}
const rec = (n: string, synth: () => void) => () => { if (!ac) return; if (!buffers[n]) return synth(); const s = ac.createBufferSource(); s.buffer = buffers[n]; s.connect(fxBus); s.start(); };
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24];
export const sfx = {
  bawk: rec('bawk', () => { tone(520, 0, .09, 'sawtooth', .08, .6); tone(480, .13, .07, 'sawtooth', .08, .7); tone(760, .22, .18, 'sawtooth', .09, .5); }),
  peep: () => { tone(1800, 0, .07, 'sine', .12, 1.3); tone(2000, .09, .07, 'sine', .12, 1.2); },
  giggle: rec('giggle', () => { for (let i = 0; i < 5; i++) tone(620 + (i % 2) * 120 - i * 14, i * .1, .08, 'triangle', .13, 1.25); }),
  woof: rec('woof', () => { tone(220, 0, .13, 'sawtooth', .13, .5); noise(0, .1, .16, 500); }),
  bark: rec('bark', () => { tone(330, 0, .1, 'sawtooth', .11, .55); tone(350, .16, .1, 'sawtooth', .11, .5); }),
  howl: rec('howl', () => { tone(330, 0, .3, 'sawtooth', .06, 1.7); tone(560, .28, .6, 'sawtooth', .06, .7); }),
  tap: () => tone(560, 0, .06, 'sine', .14, 1.4), swap: () => tone(380, 0, .09, 'sine', .12, 1.5), nope: () => { tone(260, 0, .1, 'triangle', .13, .8); tone(210, .09, .13, 'triangle', .13, .8); },
  match: (combo: number) => { const r = 392 * 2 ** (SCALE[Math.min(combo - 1, 8)] / 12); tone(r, 0, .16, 'triangle', .15); tone(r * 1.26, .05, .16, 'triangle', .12); tone(r * 1.5, .1, .22, 'triangle', .12); },
  make: () => { [0, 4, 7, 12].forEach((n, i) => tone(660 * 2 ** (n / 12), i * .05, .16, 'sine', .13)); },
  rocket: () => { noise(0, .35, .3, 1400, .6); tone(300, 0, .3, 'sawtooth', .05, 4); }, boom: () => { tone(120, 0, .4, 'sine', .4, .35); noise(0, .35, .35, 260, .5); },
  rainbow: () => { for (let i = 0; i < 9; i++) tone(520 * 2 ** (SCALE[i] / 12), i * .05, .3, 'sine', .09); }, fly: () => { tone(900, 0, .35, 'sine', .09, 1.8); sfx.peep(); },
  crack: () => { noise(0, .12, .35, 900, 1.5); tone(180, 0, .1, 'square', .06, .6); }, ice: () => { tone(2100, 0, .12, 'sine', .07, .7); tone(2600, .04, .14, 'sine', .06, .7); }, snow: () => noise(0, .14, .14, 3200, .8),
  coin: () => { tone(988, 0, .08, 'square', .05); tone(1319, .07, .22, 'square', .05); }, star: () => { [0, 4, 7, 12, 16].forEach((n, i) => tone(784 * 2 ** (n / 12), i * .07, .3, 'triangle', .12)); },
  win: () => { [0, 4, 7, 12, 7, 12, 16].forEach((n, i) => { tone(523 * 2 ** (n / 12), i * .11, .28, 'triangle', .15); tone(261 * 2 ** (n / 12), i * .11, .28, 'triangle', .08); }); },
  lose: () => { [7, 5, 3, 0].forEach((n, i) => tone(330 * 2 ** (n / 12), i * .2, .3, 'triangle', .13, .97)); }, build: () => { [0, .16, .32].forEach(t => { noise(t, .06, .4, 1600, 2); tone(240, t, .07, 'square', .08, .7); }); },
  page: () => noise(0, .18, .16, 2200, .5),
};

// ---------- music: a small original barn-porch waltz, plucked strings over bass ----------
const CH = [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14], [0, 4, 7], [5, 9, 12], [7, 11, 14], [0, 4, 7]];
const MEL = [[7, -1, 9, 12, -1, 9], [12, -1, 16, 14, 12, 9], [9, -1, 12, 9, -1, 5], [7, -1, 11, 14, -1, -1], [16, -1, 14, 12, -1, 7], [9, 12, -1, 14, 12, 9], [11, -1, 14, 11, 7, -1], [12, -1, -1, 7, -1, -1]];
let nextT = 0, step = 0;
function music(): void {
  if (!ac || ac.state !== 'running' || !save.music) { nextT = 0; return; }
  if (nextT < ac.currentTime) nextT = ac.currentTime + .06;
  while (nextT < ac.currentTime + .5) {
    const bar = Math.floor(step / 6) % 8, s = step % 6, round = Math.floor(step / 48) % 4, at = nextT - ac.currentTime, hz = (n: number, o = 1) => 261.6 * o * 2 ** (n / 12), ch = CH[bar];
    if (s === 0) tone(hz(ch[0], .5), at, .7, 'sine', .34, 1, musicBus);
    if (s === 2 || s === 4) ch.forEach((n, i) => tone(hz(n), at + i * .012, .35, 'triangle', .07, 1, musicBus));
    const m = MEL[bar][s]; if (round !== 3 && m >= 0) tone(hz(m, round === 1 ? 2 : 1), at, .55, 'triangle', .17, 1, musicBus);
    nextT += .235; step++;
  }
}
