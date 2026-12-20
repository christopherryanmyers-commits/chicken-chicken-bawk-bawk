// The farm shop. Coins buy decorations and hens, golden eggs buy the rare thing.
export interface Decor { id: string; name: string; art: string; price: number; gold?: boolean; h: number; says: string[] }
export const DECOR: Decor[] = [
  { id: 'lantern', name: 'Porch Lantern', art: 's_lantern', price: 90, h: 78, says: ['So cozy.', '*flicker*'] },
  { id: 'bench', name: 'Cuddle Bench', art: 's_bench', price: 140, h: 48, says: ['Room for two. Three if one is little.', "Who's got the hot cocoa?"] },
  { id: 'hay', name: 'Hay & Pumpkins', art: 's_hay', price: 180, h: 56, says: ['Hay there!', "The pumpkins are just here for looks."] },
  { id: 'cart', name: 'Flower Cart', art: 's_cart', price: 240, h: 54, says: ["Flowers in the snow? Don't ask questions.", 'Smells like spring!'] },
  { id: 'fire', name: 'Campfire', art: 's_fire', price: 300, h: 50, says: ['*crackle crackle*', 'Who brought the marshmallows?'] },
  { id: 'swing', name: 'Tire Swing', art: 's_swing', price: 380, h: 104, says: ['Wheeee!', "Lana's next. Then Ryan. Then Lana again."] },
  { id: 'statue', name: 'Golden Hen', art: 's_statue', price: 2, gold: true, h: 74, says: [] },
];
export interface ShopHen { id: string; price: number; a: number; b: number; s: number; kind: string; names: string[] }
export const SHOP_HENS: ShopHen[] = [
  { id: 'fluffy', price: 220, a: 12, b: 13, s: 1.04, kind: 'Fluffy hen', names: ['Marshmallow', 'Princess Lay-a', 'Puff Mommy'] },
  { id: 'speckled', price: 320, a: 14, b: 15, s: 1.04, kind: 'Speckled hen', names: ['Pepper', 'Hen Solo', 'Attila the Hen'] },
];
/** Where decorations can stand: [x, y(feet)] on the 900-wide sketch. There must be at least as many as DECOR. */
export const SLOTS: [number, number][] = [[470, 226], [395, 118], [735, 222], [762, 312], [745, 148], [230, 535], [470, 530], [625, 535], [66, 318]];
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
