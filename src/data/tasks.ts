// The farm's to-do list. Each star earned in a puzzle buys a step here.
export type Spot = 'drift' | 'coop' | 'snow' | 'cook' | 'barn' | 'tree' | 'market' | 'fence' | 'arch';
export interface Task { id: string; title: string; cost: number; icon: string; needs: string[]; pick?: { art: string; name: string }[]; scene?: 'Hunt' }
export const TASKS: Task[] = [
  { id: 'drift', title: 'Dig out the path to the coop', cost: 1, icon: 'd_drift', needs: [] },
  { id: 'coop', title: 'Rebuild the chicken coop', cost: 1, icon: 'coop1', needs: ['drift'] },
  { id: 'snow', title: 'Build Lana a snow friend', cost: 1, icon: 'snow_a', needs: ['coop'], pick: [{ art: 'snow_a', name: 'Snow Hen' }, { art: 'snow_b', name: 'Cowboy Frosty' }, { art: 'snow_c', name: 'Snow Baby' }] },
  { id: 'cook', title: 'Get the stove working again', cost: 1, icon: 'cook1', needs: ['coop'] },
  { id: 'hunt', title: 'Find the missing chicks', cost: 1, icon: 'hen2', needs: ['cook'], scene: 'Hunt' },
  { id: 'barn', title: 'Patch up the barn', cost: 2, icon: 'barn1', needs: ['hunt'] },
  { id: 'tree', title: 'Decorate a tree', cost: 1, icon: 'tree_a', needs: ['barn'], pick: [{ art: 'tree_a', name: 'Twinkle Pine' }, { art: 'tree_b', name: 'Egg-vergreen' }, { art: 'tree_c', name: 'Lantern Birch' }] },
  { id: 'market', title: 'Reopen the market stall', cost: 2, icon: 'market1', needs: ['barn'] },
  { id: 'fence', title: 'Fix the fence Piper jumped', cost: 1, icon: 'd_fence1', needs: ['market'] },
  { id: 'arch', title: 'Put up a welcome arch', cost: 1, icon: 'arch_a', needs: ['fence', 'tree', 'snow'], pick: [{ art: 'arch_a', name: 'Pine & Bows' }, { art: 'arch_b', name: 'Lucky Horseshoes' }, { art: 'arch_c', name: 'Sunflowers' }] },
];
export const TOTAL_COST = TASKS.reduce((n, t) => n + t.cost, 0);
export const openTasks = (done: Record<string, number>): Task[] => TASKS.filter(t => done[t.id] === undefined && t.needs.every(n => done[n] !== undefined));

export interface Recipe { id: string; name: string; art: string; by: string; note: string; steps: string[] }
/** Starter card. Swap in her real favourites by editing this list. */
export const RECIPES: Recipe[] = [{ id: 'potpie', name: "Ryan's Chicken Pot Pie", art: 'i_pie', by: 'Ryan (Vanessa approved)', note: "Don't worry, nobody you know is in this. The chicken's from the store.",
  steps: ['Melt some butter. No, more than that.', "Stir in flour, broth and cream until it's thick and cozy.", 'Toss in chicken, carrots, peas and corn.', "Put the crust on, cut a little hen in the top for luck, and bake until it's golden."] }];

export const OUTFITS: { who: 'ryan' | 'vanessa' | 'lana'; id: string; art: string; name: string; need?: string; hint?: string }[] = [
  { who: 'lana', id: 'lana', art: 'lana_0', name: 'Little Chicken' }, { who: 'lana', id: 'farmer', art: 'lanaout_0', name: 'Farm Boss', need: 'market', hint: 'Reopen the market' }, { who: 'lana', id: 'pink', art: 'lanaout_2', name: 'Pink Bow', need: 'tree', hint: 'Decorate the tree' },
  { who: 'vanessa', id: 'vanessa', art: 'vanessa_0', name: 'Overalls' }, { who: 'vanessa', id: 'vanchick', art: 'vanchick_2', name: 'Big Chicken', need: 'hunt', hint: 'Find the missing chicks' },
  { who: 'ryan', id: 'ryan', art: 'ryan_0', name: 'Backwards Cap' }, { who: 'ryan', id: 'ryancow', art: 'ryancow_0', name: 'Howdy Hat', need: 'barn', hint: 'Patch up the barn' },
];
export const ACHIEVEMENTS: { id: string; name: string; how: string; coins: number; secret?: boolean }[] = [
  { id: 'first', name: 'Spring Chicken', how: 'Win your first puzzle', coins: 20 }, { id: 'taps', name: 'Certified Chicken Botherer', how: 'Tap chickens 25 times', coins: 30 },
  { id: 'sam', name: 'Release the Hound', how: 'Get Sam to chase the chickens', coins: 20 }, { id: 'rainbow', name: 'Somewhere Over the Coop', how: 'Make a rainbow egg', coins: 30 },
  { id: 'hard', name: 'Tough Old Bird', how: 'Beat a hard puzzle', coins: 40 }, { id: 'streak', name: 'On a Roost', how: 'Win 3 puzzles in a row', coins: 40 },
  { id: 'hunt', name: 'All Eight, Feeling Great', how: 'Find all the missing chicks', coins: 40 }, { id: 'eggs', name: 'Eggs-traordinary', how: 'Collect 40 eggs', coins: 40 },
  { id: 'piper', name: 'Not Today, Piper', how: 'Catch Piper sneaking by 3 times', coins: 40 }, { id: 'gifts', name: 'Creature of Habit', how: 'Open 7 daily gifts', coins: 60 },
  { id: 'decor', name: 'Feather Your Nest', how: 'Own all six decorations', coins: 80 }, { id: 'flock', name: 'The More the Merrier', how: 'Adopt both hens from the shop', coins: 60 },
  { id: 'dance', name: 'Just a Little Chicken', how: 'Get Vanessa and Ryan to do the chicken dance', coins: 75, secret: true },
];
export interface Gift { coins?: number; spatula?: number; mitt?: number; ball?: number; lives?: boolean; gold?: number; label: string; art: string }
export const GIFTS: Gift[] = [
  { coins: 50, label: '50 coins', art: 'i_coin' }, { spatula: 1, label: '1 spatula', art: 'i_spatula' }, { coins: 75, lives: true, label: '75 coins + full hearts', art: 'i_heart' }, { mitt: 1, label: '1 oven mitt', art: 'i_mitt' },
  { coins: 100, label: '100 coins', art: 'i_coin' }, { ball: 1, label: '1 tennis ball', art: 'i_ball' }, { gold: 1, coins: 150, label: 'Golden egg + 150 coins', art: 'i_gold' },
];
