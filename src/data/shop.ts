// The farm shop. Coins buy decorations and hens, golden eggs buy the rare thing.
/** act: what tapping it makes the family do (the farm plays it out). ch: shows up in the shop from that chapter on. */
export interface Decor { id: string; name: string; art: string; price: number; gold?: boolean; h: number; says: string[]; act?: string; ch?: 2 }
export const DECOR: Decor[] = [
  { id: 'lantern', name: 'Porch Lantern', art: 's_lantern', price: 90, h: 78, says: ['So cozy.', '*flicker*'] },
  { id: 'bench', name: 'Cuddle Bench', art: 's_bench', price: 140, h: 48, says: ['Room for two. Three if one is little.', "Who's got the hot cocoa?"] },
  { id: 'hay', name: 'Hay & Pumpkins', art: 's_hay', price: 180, h: 56, says: ['Hay there!', "The pumpkins are just here for looks."] },
  { id: 'cart', name: 'Flower Cart', art: 's_cart', price: 240, h: 54, says: ["Flowers in the snow? Don't ask questions.", 'Smells like spring!'] },
  { id: 'fire', name: 'Campfire', art: 's_fire', price: 300, h: 50, says: ['*crackle crackle*', 'Who brought the marshmallows?'] },
  { id: 'swing', name: 'Tire Swing', art: 's_swing', price: 380, h: 104, says: ['Wheeee!', "Lana's next. Then Ryan. Then Lana again."] },
  { id: 'sled', name: 'Family Sled', art: 's_sled', price: 260, h: 40, says: ['Wheeeee!'], act: 'sled', ch: 2 },
  { id: 'doghouse', name: 'Doghouse', art: 's_doghouse', price: 320, h: 62, says: ['Zzzz...'], act: 'doghouse', ch: 2 },
  { id: 'fort', name: 'Snow Fort', art: 's_fort', price: 340, h: 52, says: ['Incoming!'], act: 'fort', ch: 2 },
  { id: 'feeder', name: 'Bird Feeder', art: 's_feeder', price: 200, h: 72, says: ['*tweet tweet*'], act: 'feeder', ch: 2 },
  { id: 'scope', name: 'Stargazing Scope', art: 's_scope', price: 420, h: 70, says: ['Look up!'], act: 'scope', ch: 2 },
  { id: 'statue', name: 'Golden Hen', art: 's_statue', price: 2, gold: true, h: 74, says: [] },
];
export interface ShopHen { id: string; price: number; a: number; b: number; s: number; kind: string; names: string[] }
export const SHOP_HENS: ShopHen[] = [
  { id: 'fluffy', price: 220, a: 12, b: 13, s: 1.04, kind: 'Fluffy hen', names: ['Marshmallow', 'Princess Lay-a', 'Puff Mommy'] },
  { id: 'speckled', price: 320, a: 14, b: 15, s: 1.04, kind: 'Speckled hen', names: ['Pepper', 'Hen Solo', 'Attila the Hen'] },
];
/** Where decorations can stand: [x, y(feet)] on the 900-wide sketch. There must be at least as many as DECOR. */
export const SLOTS: [number, number][] = [[470, 226], [395, 118], [735, 222], [762, 312], [745, 148], [230, 535], [470, 530], [625, 535], [66, 318],
  // past the gate, open once it is
  [150, 700], [600, 702], [770, 1000], [90, 1000], [800, 700], [370, 1008]];
export const LOWER = 649;
/** A spot past the gate can only be used once the gate is open. */
export const slotOpen = (i: number, gate: boolean): boolean => gate || SLOTS[i][1] < LOWER;
/** The note under the golden hen, in Ryan's own words: do not edit. The repository is public, so keep anything truly private out of it. */
export const NOTE: { title: string; lines: string[]; from: string } = {
  title: 'A note under the golden hen',
  lines: [
    'You found enough golden eggs for this? I knew you would.',
    "This farm only works because of you, and so does our real one. You are a resilient mother, the sweetest lover, and I'm so lucky to call you my wife.",
    "I hope you enjoy this game and can't wait to give you more to play. We are building our coop in real life too. I'm so excited to keep growing it. Keep your humor, show your love and our lives will be phenomenal. Little Chicken is so lucky to have a mom like you.",
    'I love you so much. Merry Christmas.',
  ],
  from: 'Love, Ryan',
};
