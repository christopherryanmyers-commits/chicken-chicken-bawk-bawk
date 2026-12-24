// The farm's to-do list. Each star earned in a puzzle buys a step here.
export interface Task { id: string; title: string; cost: number; icon: string; needs: string[]; pick?: { art: string; name: string }[]; scene?: 'Hunt'; ch?: 2 }
export const TASKS: Task[] = [
  { id: 'drift', title: 'Dig out the path to the coop', cost: 1, icon: 'd_drift', needs: [] },
  { id: 'coop', title: 'Rebuild the chicken coop', cost: 1, icon: 'coop1', needs: ['drift'] },
  { id: 'snow', title: 'Build Lana a snow friend', cost: 1, icon: 'snow_a', needs: ['coop'], pick: [{ art: 'snow_a', name: 'Snow Hen' }, { art: 'snow_b', name: 'Cowboy Frosty' }, { art: 'snow_c', name: 'Snow Baby' }] },
  { id: 'cook', title: 'Get the stove working again', cost: 1, icon: 'cook1', needs: ['coop'] },
  { id: 'hunt', title: 'Find the missing chicks', cost: 1, icon: 'hen2', needs: ['cook'], scene: 'Hunt' },
  { id: 'barn', title: 'Patch up the barn', cost: 2, icon: 'barn1', needs: ['hunt'] },
  { id: 'tree', title: 'Decorate a tree', cost: 1, icon: 'tree_a', needs: ['barn'], pick: [{ art: 'tree_a', name: 'Twinkle Pine' }, { art: 'tree_b', name: 'Egg-vergreen' }, { art: 'tree_c', name: 'Lantern Birch' }] },
  { id: 'market', title: 'Reopen the market stall', cost: 2, icon: 'market1', needs: ['barn'] },
  { id: 'fence', title: 'Fix the fence Piper broke', cost: 1, icon: 'd_gate1', needs: ['market'] },
  { id: 'arch', title: 'Put up a welcome arch', cost: 1, icon: 'arch_a', needs: ['fence', 'tree', 'snow'], pick: [{ art: 'arch_a', name: 'Pine & Bows' }, { art: 'arch_b', name: 'Lucky Horseshoes' }, { art: 'arch_c', name: 'Sunflowers' }] },
  // Chapter 2: Chicken Town comes to dinner. Every job here waits for the Chapter 1 finale.
  { ch: 2, id: 'gate', title: 'Open the gate', cost: 1, icon: 'd_gate1', needs: ['finale'] },
  { ch: 2, id: 'road', title: 'Clear the road to Chicken Town', cost: 1, icon: 'd_drift', needs: ['gate'] },
  { ch: 2, id: 'cafe', title: 'Build the farm café', cost: 2, icon: 'cafe1', needs: ['road'] },
  { ch: 2, id: 'goats', title: 'Fix up the goat pen', cost: 1, icon: 'goats1', needs: ['cafe'] },
  { ch: 2, id: 'mill', title: 'Fix the old windmill', cost: 2, icon: 'mill1', needs: ['goats'] },
  { ch: 2, id: 'mac', title: 'Let Ryan make his "famous" mac and cheese', cost: 1, icon: 'f_mac', needs: ['mill'] },
  { ch: 2, id: 'cocoa', title: 'Build Lana a cocoa stand', cost: 1, icon: 'k_cocoa_a', needs: ['goats'], pick: [{ art: 'k_cocoa_a', name: 'Candy Stripes' }, { art: 'k_cocoa_b', name: 'Cocoa Sleigh' }, { art: 'k_cocoa_c', name: 'Igloo Café' }] },
  { ch: 2, id: 'party', title: 'Find the party supplies Piper hid', cost: 1, icon: 'q_hat', needs: ['mac'], scene: 'Hunt' },
  { ch: 2, id: 'stage', title: 'Build the dance floor', cost: 2, icon: 'stage1', needs: ['party'] },
  { ch: 2, id: 'deco', title: 'Decorate for the party', cost: 1, icon: 'q_balloons', needs: ['stage', 'cocoa'], pick: [{ art: 'q_balloons', name: 'Balloons' }, { art: 'q_disco', name: 'Disco Ball' }, { art: 'q_rocket', name: 'Fireworks' }] },
  { ch: 2, id: 'invite', title: 'Invite all of Chicken Town', cost: 2, icon: 'q_invites', needs: ['deco'] },
];
export const chapter = (done: Record<string, number>): 1 | 2 => (done.finale === undefined ? 1 : 2);
export const chapterTasks = (ch: number): Task[] => TASKS.filter(t => (t.ch ?? 1) === ch);
export const TOTAL_COST = chapterTasks(1).reduce((n, t) => n + t.cost, 0);
export const chapterCost = (ch: number): number => chapterTasks(ch).reduce((n, t) => n + t.cost, 0);
export const openTasks = (done: Record<string, number>): Task[] => TASKS.filter(t => done[t.id] === undefined && t.needs.every(n => done[n] !== undefined));

export { RECIPES, type Recipe } from './cafe';

/** set: outfits that match. Mom and daughter in the same set earn the Twinning award. */
export const OUTFITS: { who: 'ryan' | 'vanessa' | 'lana'; id: string; art: string; name: string; need?: string; hint?: string; set?: string }[] = [
  { who: 'lana', id: 'lana', art: 'lana_0', name: 'Little Chicken', set: 'chicken' }, { who: 'lana', id: 'farmer', art: 'lanaout_0', name: 'Farm Boss', need: 'market', hint: 'Reopen the market' }, { who: 'lana', id: 'pink', art: 'lanaout_2', name: 'Pink Bow', need: 'tree', hint: 'Decorate the tree' },
  { who: 'lana', id: 'lapron', art: 'lapron_0', name: 'Little Cook', need: 'cafe', hint: 'Build the café', set: 'apron' }, { who: 'lana', id: 'lpjs', art: 'lpjs_0', name: 'Cozy Jammies', need: 'cocoa', hint: 'Build the cocoa stand', set: 'pjs' }, { who: 'lana', id: 'lsparkle', art: 'lsparkle_0', name: 'Party Sparkles', need: 'invite', hint: "Throw the New Year's party", set: 'sparkle' },
  { who: 'vanessa', id: 'vanessa', art: 'vanessa_0', name: 'Overalls' }, { who: 'vanessa', id: 'vanchick', art: 'vanchick_2', name: 'Big Chicken', need: 'hunt', hint: 'Find the missing chicks', set: 'chicken' },
  { who: 'vanessa', id: 'vapron', art: 'vapron_0', name: 'Head Cook', need: 'cafe', hint: 'Build the café', set: 'apron' }, { who: 'vanessa', id: 'vpjs', art: 'vpjs_0', name: 'Cozy Jammies', need: 'cocoa', hint: 'Build the cocoa stand', set: 'pjs' }, { who: 'vanessa', id: 'vsparkle', art: 'vsparkle_0', name: 'Party Sparkles', need: 'invite', hint: "Throw the New Year's party", set: 'sparkle' },
  { who: 'ryan', id: 'ryan', art: 'ryan_0', name: 'Backwards Cap' }, { who: 'ryan', id: 'ryancow', art: 'ryancow_0', name: 'Howdy Hat', need: 'barn', hint: 'Patch up the barn' },
  { who: 'ryan', id: 'rcook', art: 'rcook_0', name: '"Famous" Chef', need: 'mac', hint: 'Let Ryan cook', set: 'apron' }, { who: 'ryan', id: 'rbow', art: 'rbow_0', name: 'Party Bow Tie', need: 'invite', hint: "Throw the New Year's party" },
];
/** Farm pose for whatever someone is wearing: [standing, cheering]. */
export const WEAR_ART: Record<string, [string, string]> = {
  ryan: ['ryan_0', 'ryan_4'], ryancow: ['ryancow_0', 'ryancow_4'], rcook: ['rcook_0', 'rcook_1'], rbow: ['rbow_0', 'rbow_1'],
  vanessa: ['vanessa_3', 'vanessa_4'], vanchick: ['vanchick_2', 'vanchick_4'], vapron: ['vapron_0', 'vapron_yay'], vpjs: ['vpjs_0', 'vpjs_1'], vsparkle: ['vsparkle_0', 'vsparkle_yay'],
  lana: ['lana_0', 'lana_2'], farmer: ['lanaout_0', 'lanaout_1'], pink: ['lanaout_2', 'lanaout_1'], lapron: ['lapron_0', 'lapron_1'], lpjs: ['lpjs_0', 'lpjs_1'], lsparkle: ['lsparkle_0', 'lsparkle_1'],
};
export const twinning = (w: { vanessa: string; lana: string }): boolean => { const a = OUTFITS.find(o => o.id === w.vanessa)?.set; return !!a && a === OUTFITS.find(o => o.id === w.lana)?.set; };
export const ACHIEVEMENTS: { id: string; name: string; how: string; coins: number; secret?: boolean }[] = [
  { id: 'first', name: 'Spring Chicken', how: 'Win your first puzzle', coins: 20 }, { id: 'taps', name: 'Certified Chicken Botherer', how: 'Tap chickens 25 times', coins: 30 },
  { id: 'sam', name: 'Release the Hound', how: 'Get Sam to chase the chickens', coins: 20 }, { id: 'rainbow', name: 'Somewhere Over the Coop', how: 'Make a rainbow egg', coins: 30 },
  { id: 'hard', name: 'Tough Old Bird', how: 'Beat a hard puzzle', coins: 40 }, { id: 'streak', name: 'On a Roost', how: 'Win 3 puzzles in a row', coins: 40 },
  { id: 'hunt', name: 'All Eight, Feeling Great', how: 'Find all the missing chicks', coins: 40 }, { id: 'eggs', name: 'Eggs-traordinary', how: 'Collect 40 eggs', coins: 40 },
  { id: 'piper', name: 'Not Today, Piper', how: 'Catch Piper sneaking by 3 times', coins: 40 }, { id: 'gifts', name: 'Creature of Habit', how: 'Open 7 daily gifts', coins: 60 },
  { id: 'decor', name: 'Feather Your Nest', how: 'Own all six decorations', coins: 80 }, { id: 'flock', name: 'The More the Merrier', how: 'Adopt both hens from the shop', coins: 60 },
  { id: 'chef', name: 'Short Order Cook', how: 'Serve 10 orders to Chicken Town', coins: 80 }, { id: 'pantry', name: 'Stocked Up', how: 'Cook every recipe at least once', coins: 100 },
  { id: 'pals', name: 'Part of the Flock', how: 'Get all three hearts with everyone in Chicken Town', coins: 200 },
  { id: 'twins', name: 'Twinning!', how: 'Dress Vanessa and Lana in matching outfits', coins: 60 }, { id: 'patrol', name: 'Boop Boop', how: 'Boop Piper 50 times', coins: 50 },
  { id: 'mac', name: 'Agree to Disagree', how: 'Serve 5 of Ryan\'s mac and cheese', coins: 60, secret: true }, { id: 'parade', name: 'Mother Hen', how: 'Lead a chicken parade', coins: 50, secret: true },
  { id: 'dance', name: 'Just a Little Chicken', how: 'Get Vanessa and Ryan to do the chicken dance', coins: 75, secret: true },
];
export interface Gift { coins?: number; spatula?: number; mitt?: number; ball?: number; lives?: boolean; gold?: number; label: string; art: string }
export const GIFTS: Gift[] = [
  { coins: 50, label: '50 coins', art: 'i_coin' }, { spatula: 1, label: '1 spatula', art: 'i_spatula' }, { coins: 75, lives: true, label: '75 coins + full hearts', art: 'i_heart' }, { mitt: 1, label: '1 oven mitt', art: 'i_mitt' },
  { coins: 100, label: '100 coins', art: 'i_coin' }, { ball: 1, label: '1 tennis ball', art: 'i_ball' }, { gold: 1, coins: 150, label: 'Golden egg + 150 coins', art: 'i_gold' },
];
