import type { LevelDef } from '../match/engine';
// colors: 0 egg, 1 corn, 2 apple, 3 carrot, 4 beet, 5 mitten
export const LEVELS: LevelDef[] = [
  { id: 1, moves: 14, colors: 4, goals: [{ kind: 'color', color: 0, n: 15 }], intro: 'match3',
    map: ['.......', '.......', '.......', '.......', '.......', '.......', '.......'] },
  { id: 2, moves: 13, colors: 4, goals: [{ kind: 'color', color: 2, n: 18 }, { kind: 'color', color: 1, n: 18 }], intro: 'match4',
    map: [' ..... ', '.......', '.......', '.......', '.......', '.......', ' ..... '] },
  { id: 3, moves: 15, colors: 4, goals: [{ kind: 'crate', n: 10 }], intro: 'crate',
    map: ['.......', '.......', '.......', '.......', 'c.....c', 'cc...cc', 'cc...cc'] },
  { id: 4, moves: 17, colors: 5, goals: [{ kind: 'snow', n: 21 }], intro: 'snow',
    map: ['........', '........', '..ssss..', '..ssss..', '.ssssss.', '..ssss..', '...sss..'] },
  { id: 5, moves: 22, colors: 5, goals: [{ kind: 'chick', n: 4 }], intro: 'chick',
    map: ['........', '........', '........', 'K......K', '........', '..K..K..', '........', 'K......K'] },
  { id: 6, moves: 21, colors: 5, hard: true, goals: [{ kind: 'crate', n: 14 }, { kind: 'color', color: 3, n: 25 }],
    map: ['...  ...', '........', '........', 'cc.cc.cc', '........', 'C.C..C.C', '.C.CC.C.', ' ...... '] },
  { id: 7, moves: 22, colors: 5, goals: [{ kind: 'snow', n: 20 }, { kind: 'color', color: 4, n: 20 }], intro: 'ice',
    map: ['........', '........', '..i..i..', 'ss.ss.ss', 'ss.ss.ss', '..i..i..', 'ssssssss'] },
  { id: 8, moves: 15, colors: 5, goals: [{ kind: 'chick', n: 5 }, { kind: 'crate', n: 10 }],
    map: ['  ....  ', ' ...... ', '........', '.c.kk.c.', 'cc....cc', '.c....c.', '..ckkc..', '...k....'] },
  { id: 9, moves: 18, colors: 5, hard: true, goals: [{ kind: 'snow', n: 30 }],
    map: ['........', '........', '.ssssss.', '.sSSSSs.', '.sSxxSs.', '.sSSSSs.', '.ssssss.', '........'] },
  { id: 10, moves: 17, colors: 5, goals: [{ kind: 'color', color: 4, n: 22 }, { kind: 'chick', n: 4 }],
    map: ['........', '........', '........', 'K.c..c.K', '........', '........', 'K.c..c.K', '........'] },
  { id: 11, moves: 21, colors: 5, goals: [{ kind: 'snow', n: 26 }, { kind: 'crate', n: 10 }],
    map: ['...  ...', '........', '........', 'c.cccc.c', 'ss.ss.ss', 'ss.ss.ss', 'cs.ss.sc', 'cssssssc'] },
  { id: 12, moves: 22, colors: 5, hard: true, goals: [{ kind: 'chick', n: 6 }, { kind: 'snow', n: 20 }, { kind: 'crate', n: 8 }],
    map: ['........', '........', '........', 'cK.cc.Kc', 'ssKssKss', 'ss.cc.ss', 'sK....Ks', 'cs.ss.sc'] },
];

/** Goal counts for board objects are always derived from the map, so a typo can never make a level impossible. */
for (const l of LEVELS) fixGoals(l);
export function fixGoals(l: LevelDef): LevelDef {
  const all = l.map.join('');
  for (const g of l.goals) {
    if (g.kind === 'snow') g.n = (all.match(/[sSx]/g) ?? []).length;
    if (g.kind === 'crate') g.n = (all.match(/[cC]/g) ?? []).length;
    if (g.kind === 'chick') g.n = (all.match(/[kK]/g) ?? []).length;
  }
  return l;
}

/** One optional extra puzzle per day once the chapter is finished. Same puzzle all day. */
export function dailyLevel(day: number): LevelDef {
  const src = LEVELS[3 + (day * 5) % (LEVELS.length - 3)];
  const a = day % 5, b = (a + 1 + day % 3) % 5;
  const flip = day % 2 === 1;
  const l: LevelDef = { ...src, id: 1000 + day, hard: false, intro: undefined, moves: src.moves + 3,
    map: src.map.map(r => flip ? [...r].reverse().join('') : r),
    goals: [...src.goals.filter(g => g.kind !== 'color').map(g => ({ ...g })), { kind: 'color', color: a, n: 18 } as const] };
  if (l.goals.length === 1) l.goals.push({ kind: 'color', color: b, n: 18 });
  return fixGoals(l);
}
