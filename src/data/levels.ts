import type { LevelDef } from '../match/engine';
// colors: 0 egg, 1 corn, 2 apple, 3 carrot, 4 beet, 5 mitten
export const LEVELS: LevelDef[] = [
  { id: 1, moves: 28, colors: 5, goals: [{ kind: 'color', color: 0, n: 40 }], intro: 'match3',
    map: ['.......', '.......', '.......', '.......', '.......', '.......', '.......'] },
  { id: 2, moves: 25, colors: 5, goals: [{ kind: 'color', color: 2, n: 35 }, { kind: 'color', color: 1, n: 35 }], intro: 'match4',
    map: [' ..... ', '.......', '.......', '.......', '.......', '.......', ' ..... '] },
  { id: 3, moves: 32, colors: 5, goals: [{ kind: 'crate', n: 0 }, { kind: 'color', color: 3, n: 25 }], intro: 'crate',
    map: ['.......', '.......', '.......', 'c..c..c', 'cc...cc', 'CC.c.CC', 'CCc.cCC'] },
  { id: 4, moves: 21, colors: 5, goals: [{ kind: 'snow', n: 0 }], intro: 'snow',
    map: ['........', '........', '.ssssss.', '.sSSSSs.', 'ssSSSSss', '.sSSSSs.', 'ssssssss'] },
  { id: 5, moves: 19, colors: 5, goals: [{ kind: 'chick', n: 0 }, { kind: 'color', color: 1, n: 30 }], intro: 'chick',
    map: ['........', '........', 'K......K', '........', '..K..K..', '........', '..K..K..', 'K......K'] },
  { id: 6, moves: 25, colors: 5, hard: true, goals: [{ kind: 'crate', n: 0 }, { kind: 'color', color: 3, n: 40 }],
    map: ['...  ...', '........', '........', 'cCc..cCc', '........', 'C.CCCC.C', '.C.CC.C.', ' C....C '] },
  { id: 7, moves: 28, colors: 5, goals: [{ kind: 'snow', n: 0 }, { kind: 'color', color: 4, n: 30 }], intro: 'ice',
    map: ['........', '........', '..i..i..', 'Ss.SS.sS', 'Ss.xx.sS', '..i..i..', 'SSssssSS'] },
  { id: 8, moves: 24, colors: 5, goals: [{ kind: 'chick', n: 0 }, { kind: 'crate', n: 0 }],
    map: ['  ....  ', ' ...... ', '........', '.C.KK.C.', 'cC....Cc', '.c....c.', '..CKKC..', 'K..KK..K'] },
  { id: 9, moves: 20, colors: 5, hard: true, goals: [{ kind: 'snow', n: 0 }],
    map: ['........', '.ssssss.', '.SSSSSS.', 'sSSSSSSs', 'sSSxxSSs', '.SSSSSS.', '.SSSSSS.', '.ssssss.'] },
  { id: 10, moves: 28, colors: 6, goals: [{ kind: 'color', color: 4, n: 28 }, { kind: 'chick', n: 0 }],
    map: ['........', '........', '........', 'K.c..c.K', '........', 'K......K', '..c..c..', 'K......K'] },
  { id: 11, moves: 31, colors: 6, goals: [{ kind: 'snow', n: 0 }, { kind: 'crate', n: 0 }],
    map: ['...  ...', '........', '........', 'c.cCCc.c', 'ss.ss.ss', 'sS.SS.Ss', 'cs.ss.sc', 'CssssssC'] },
  { id: 12, moves: 34, colors: 6, hard: true, goals: [{ kind: 'chick', n: 0 }, { kind: 'snow', n: 0 }, { kind: 'crate', n: 0 }],
    map: ['........', '........', '........', 'cK.cc.Kc', 'ssKssKss', 'sS.CC.Ss', 'sK....Ks', 'Cs.SS.sC'] },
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
