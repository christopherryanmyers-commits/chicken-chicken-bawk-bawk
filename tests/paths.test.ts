import { describe, expect, it } from 'vitest';
import { EDGES, FENCE, NODES, clear, route, type Box, type Pt } from '../src/systems/paths';

describe('walking on the farm', () => {
  it('joins every bit of path to every other', () => { const seen = new Set(['top']); for (let grew = true; grew;) { grew = false; for (const [a, b] of EDGES) if (seen.has(a) !== seen.has(b)) { seen.add(a); seen.add(b); grew = true; } } expect(seen.size).toBe(Object.keys(NODES).length); });
  it('only ever crosses the fence at the gate', () => { for (const a of Object.values(NODES)) for (const b of Object.values(NODES)) { const w = route(a, b, []); for (let i = 1; i < w.length; i++) if ((w[i - 1][1] < FENCE.y) !== (w[i][1] < FENCE.y)) expect(clear(w[i - 1], w[i], [])).toBe(true); } });
  it('goes around something in the way, and always answers', () => { const wall: Box = [420, 330, 470, 400], a: Pt = [446, 326], b: Pt = [428, 416], w = route(a, b, [wall]); for (let i = 1; i < w.length; i++) expect(clear(w[i - 1], w[i], [wall])).toBe(true); expect(route([0, 0], [10, 900], [[-50, -50, 950, 890]]).length).toBeGreaterThan(1); });
});
