// Where people can walk, on the 900-wide sketch of the farm. Pure maths, so it can be tested without the game.
export type Pt = [number, number];
/** left, top, right, bottom of something solid, at ground level */
export type Box = [number, number, number, number];

/** Points along the painted dirt paths. Add new ones here when the map grows. */
export const NODES: Record<string, Pt> = {
  top: [388, 135], nw: [398, 181], n: [302, 211], ne: [507, 202], e: [595, 254], se: [525, 304], s: [446, 328], sw: [344, 296], w: [253, 258],
  coopW: [146, 236], coopT: [78, 176], barnS: [663, 224], barnE: [724, 140],
  cookNW: [112, 300], cookW: [58, 346], cookSW: [92, 400], cookS: [163, 449], cookSE: [244, 468], cookE: [318, 447],
  mid: [444, 364], cross: [428, 416], down: [386, 470], bend: [352, 555], gate: [337, 604],
  marketW: [484, 414], marketSW: [545, 442], marketS: [651, 464], marketSE: [742, 440], marketE: [806, 368], marketNE: [754, 308], marketN: [664, 268],
  road: [388, 662], field: [446, 726], row1: [446, 806], row2: [442, 880], row3: [438, 960], south: [430, 1012],
};
export const EDGES: [string, string][] = [
  ['top', 'nw'], ['nw', 'n'], ['nw', 'ne'], ['n', 'w'], ['n', 'sw'], ['ne', 'e'], ['e', 'se'], ['se', 's'], ['s', 'sw'], ['sw', 'w'], ['w', 'coopW'], ['coopW', 'coopT'], ['e', 'barnS'], ['barnS', 'barnE'],
  ['w', 'cookNW'], ['cookNW', 'cookW'], ['cookW', 'cookSW'], ['cookSW', 'cookS'], ['cookS', 'cookSE'], ['cookSE', 'cookE'], ['cookE', 'cross'], ['s', 'mid'], ['mid', 'cross'], ['cross', 'down'], ['cookE', 'down'],
  ['cross', 'marketW'], ['marketW', 'marketSW'], ['marketSW', 'marketS'], ['marketS', 'marketSE'], ['marketSE', 'marketE'], ['marketE', 'marketNE'], ['marketNE', 'marketN'], ['marketN', 'e'],
  ['down', 'bend'], ['bend', 'gate'], ['gate', 'road'], ['road', 'field'], ['field', 'row1'], ['row1', 'row2'], ['row2', 'row3'], ['row3', 'south'],
];
/** The fence runs the whole width here; the gate is the only way through. */
export const FENCE = { y: 602, l: 312, r: 362 };
/** Snow is slower going than the path. */
const SNOW = 1.5;

const len = (a: Pt, b: Pt): number => Math.hypot(a[0] - b[0], a[1] - b[1]);
const inside = (p: Pt, b: Box): boolean => p[0] > b[0] && p[0] < b[2] && p[1] > b[1] && p[1] < b[3];
/** Can you walk straight from a to b? */
export function clear(a: Pt, b: Pt, boxes: Box[]): boolean {
  if ((a[1] < FENCE.y) !== (b[1] < FENCE.y)) { const x = a[0] + (b[0] - a[0]) * (FENCE.y - a[1]) / (b[1] - a[1]); if (x < FENCE.l || x > FENCE.r) return false; }
  const n = Math.max(1, Math.ceil(len(a, b) / 4)); for (let i = 0; i <= n; i++) { const p: Pt = [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]; if (boxes.some(q => inside(p, q))) return false; } return true;
}
/** Shortest walk from a to b, staying on the paths where that makes sense. Always gives an answer. */
export function route(a: Pt, b: Pt, all: Box[]): Pt[] {
  const boxes = all.filter(q => !inside(a, q) && !inside(b, q)); if (len(a, b) < 90 && clear(a, b, boxes)) return [a, b];
  const pts: Record<string, Pt> = { ...NODES, a, b }, next: Record<string, [string, number][]> = {}; const link = (p: string, q: string, c: number) => { (next[p] ??= []).push([q, c]); (next[q] ??= []).push([p, c]); };
  EDGES.forEach(([p, q]) => { if (clear(pts[p], pts[q], boxes)) link(p, q, len(pts[p], pts[q])); }); if (clear(a, b, boxes)) link('a', 'b', len(a, b) * SNOW);
  for (const end of ['a', 'b']) { const on = Object.keys(NODES).filter(k => clear(pts[end], NODES[k], boxes)); (on.length ? on : Object.keys(NODES).sort((p, q) => len(pts[end], NODES[p]) - len(pts[end], NODES[q])).slice(0, 1)).forEach(k => link(end, k, len(pts[end], NODES[k]) * SNOW)); }
  const cost: Record<string, number> = { a: 0 }, from: Record<string, string> = {}, open = new Set(['a']);
  while (open.size) { const k = [...open].reduce((p, q) => cost[p] <= cost[q] ? p : q); open.delete(k); if (k === 'b') break; for (const [q, c] of next[k] ?? []) if (cost[k] + c < (cost[q] ?? Infinity)) { cost[q] = cost[k] + c; from[q] = k; open.add(q); } }
  if (cost.b === undefined) return [a, b]; const way: Pt[] = []; for (let k: string | undefined = 'b'; k; k = from[k]) way.unshift(pts[k]); return way;
}
