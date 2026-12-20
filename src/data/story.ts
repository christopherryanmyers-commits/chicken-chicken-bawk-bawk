// All words live here. New chapters = new entries, no code.
// Line: [who, pose, text]. who 'narrator' shows a caption card.
export type Who = 'ryan' | 'vanessa' | 'lana' | 'ace' | 'sam' | 'piper' | 'narrator';
export type Line = [Who, string, string];
export interface Scene { bg?: 'night' | 'kitchen' | 'title' | 'loft'; lines: Line[]; prop?: 'i_letter' | 'i_scrap' | 'i_pie' }
export const NAMES: Record<Who, string> = { ryan: 'Ryan', vanessa: 'Vanessa', lana: 'Lana', ace: 'Ace', sam: 'Sam', piper: 'Piper', narrator: '' };

export const STORY: Record<string, Scene[]> = {
  intro: [
    { bg: 'night', lines: [
      ['narrator', '', 'It was a quiet, snowy night on the farm. Suspiciously quiet.'],
      ['piper', 'piper_2', '*sniff sniff* ...Is that a gate? An unguarded gate?'],
      ['piper', 'piper_0', 'The sign says the fence is four feet tall. The sign has never met me.'] ] },
    { bg: 'night', prop: 'i_letter', lines: [
      ['narrator', '', 'CRASH went the coop. BAWK went everybody. And one sealed letter went missing off the kitchen table.'],
      ['piper', 'piper_1', '*yoink!* Mine now! Byeeeee!'] ] },
    { bg: 'kitchen', lines: [
      ['vanessa', 'vanessa_3', 'Coop: flattened. Chickens: everywhere. Husband: holding a spatula.'],
      ['ryan', 'ryan_2', 'It is a working spatula. Also, small thing. Piper took the letter I wrote you.'],
      ['vanessa', 'vanessa_0', 'You wrote me a letter?'],
      ['ryan', 'ryan_0', 'I did. No spoilers. We are getting it back, and we are fixing this farm on the way.'],
      ['lana', 'lana_1', 'Bawk! Bawk bawk!'],
      ['vanessa', 'vanessa_2', 'You heard the little chicken. Boots on, everybody!'] ] },
  ],
  drift: [{ lines: [
    ['ace', 'ace_0', '*woof!* (There is a tennis ball in that snowdrift. There is ALWAYS a tennis ball.)'],
    ['vanessa', 'vanessa_2', 'Excellent digging, Ace. Path is clear. Now for what is left of the coop.'] ] }],
  coop: [{ lines: [
    ['ryan', 'ryan_4', 'Roof: on. Ramp: level. Nails left over: we do not talk about the nails left over.'],
    ['lana', 'lana_2', '*giggle* Bawk!'],
    ['vanessa', 'vanessa_2', 'Look, the hens are moving back in. They will leave eggs in the nest, so check on it whenever you pass by.'] ] }],
  snow: [{ lines: [
    ['lana', 'lana_3', 'Ooooh!'],
    ['vanessa', 'vanessa_0', 'She has been staring at it for ten minutes. I think they are best friends now.'] ] }],
  cook: [
    { bg: 'kitchen', prop: 'i_pie', lines: [
      ['ryan', 'ryan_2', 'The stove works! You know what that means.'],
      ['vanessa', 'vanessa_3', 'Every dish in the house, dirty, by noon?'],
      ['ryan', 'ryan_4', 'POT PIE. First card in the family recipe box.'] ] },
    { lines: [
      ['sam', 'sam_3', '*sniff* ...'],
      ['vanessa', 'vanessa_2', 'Sam smelled pie from two fields away. Welcome home, Sam. Please do not chase the chickens.'],
      ['sam', 'sam_0', '(Sam would never.) (Sam is already looking at a chicken.)'] ] } ],
  hunt: [{ lines: [
    ['ace', 'ace_1', '*woof woof!* (Peeping. In the hay loft. Lots of it.)'],
    ['ryan', 'ryan_3', 'The lost chicks! They must have hidden up there when Piper crashed through.'],
    ['vanessa', 'vanessa_3', 'Eight of them. Ace can sniff one out if you get stuck. Let us bring them home.'] ] }],
  hunted: [{ bg: 'loft', lines: [
    ['lana', 'lana_2', 'BAWK BAWK BAWK! *giggle*'],
    ['vanessa', 'vanchick_4', 'All eight, safe and fluffy! And now we match, little chicken.'],
    ['ryan', 'ryan_0', 'I leave for five minutes and my whole family is poultry.'] ] }],
  barn: [{ lines: [
    ['ryan', 'ryancow_4', 'Barn: patched. Hat: found in the barn. Hat: staying on.'],
    ['vanessa', 'vanessa_3', 'He is going to say "howdy" all day now.'],
    ['ryan', 'ryancow_3', 'Howdy.'] ] }],
  tree: [{ lines: [
    ['lana', 'lana_1', '*waves at tree*'],
    ['ace', 'ace_3', '*woof!* (You brought a stick INDOORS-adjacent! The biggest stick!)'],
    ['piper', 'piper_4', '(From behind the hill.) ...That does look cozy.'],
    ['vanessa', 'vanessa_0', 'Did anybody else hear that?'] ] }],
  market: [{ lines: [
    ['vanessa', 'vanessa_4', 'The market stall is open for business! Collect eggs, sell eggs, get coins.'],
    ['ryan', 'ryan_2', 'I am the sales team.'],
    ['vanessa', 'vanessa_3', 'Lana is the sales team. You are the bags.'] ] }],
  fence: [{ lines: [
    ['ryan', 'ryan_4', 'Fence is fixed. Five feet now. Nobody is jumping that.'],
    ['piper', 'piper_1', '*WHOOSH*'],
    ['ryan', 'ryan_0', '...Six feet. Six feet it is.'] ] }],
  arch: [{ lines: [['vanessa', 'vanessa_2', 'Now it looks like somebody lives here. Somebody with great taste.'], ['lana', 'lana_0', 'Bawk.']] }],
  finale: [
    { bg: 'title', lines: [
      ['narrator', '', 'The coop stood straight. The stove was warm. And everybody agreed there was only one proper way to celebrate.'],
      ['vanessa', 'vanchick_4', 'CHICKEN! PAJAMA! PARTY!'],
      ['lana', 'lana_2', 'BAWK BAWK! *giggle*'],
      ['sam', 'sam_5', '*snore* (Sam partied for four whole minutes.)'] ] },
    { bg: 'night', lines: [
      ['piper', 'piper_5', '...'],
      ['piper', 'piper_4', 'It looked warm in there. I was not crying. My eyes were being a dog.'],
      ['ace', 'ace_1', '*woof.* (You could just come in, you know.)'],
      ['piper', 'piper_0', 'Never! ...Maybe. Here. I got bored of carrying this bit.'] ] },
    { bg: 'kitchen', prop: 'i_scrap', lines: [
      ['ryan', 'ryan_0', 'That is the corner of my letter! The seal and everything.'],
      ['vanessa', 'vanessa_0', 'Where is the rest of it?'],
      ['ryan', 'ryan_3', 'Buried, if I know Piper. In pieces. All over this farm.'],
      ['vanessa', 'vanessa_2', 'Then we had better keep digging.'],
      ['narrator', '', 'End of Chapter 1. The rest of the letter is still out there somewhere...'] ] },
  ],
};

export const TIPS: Record<string, Line[]> = {
  match3: [['ryan', 'ryan_2', 'Swap two neighbors to line up three of a kind. Collect what the list on the left asks for before you run out of moves!']],
  match4: [['ryan', 'ryan_4', 'Line up FOUR for a rooster rocket, or make a square for a flying chick. Tap a power-up, or swap it, to set it off.'], ['vanessa', 'vanessa_2', 'An L or T shape makes a golden egg that goes boom. FIVE in a row makes the rainbow egg. Swap two power-ups together for chaos.']],
  crate: [['vanessa', 'vanessa_3', 'Crates in the way! Make matches right beside them to smash them.']],
  snow: [['vanessa', 'vanessa_0', 'Snowed in! Make matches on top of the snowy squares to clear them. Deep snow takes two goes.']],
  chick: [['lana', 'lana_3', '*gasp* Bawk!'], ['vanessa', 'vanessa_3', 'Chicks, stuck in cages! Match beside each cage to open it. It takes two hits.']],
  ice: [['ryan', 'ryan_0', 'Iced-up pieces cannot move. Match them where they sit to thaw them out.']],
};

export const LINES: Record<string, string[]> = {
  hen: ['Bawk bawk!', 'Bawk?', 'BAWK!', 'Bawk bawk bagawk!', '...bawk.', 'Buh-gawk!'],
  henFunny: ['I have seen things. Mostly corn.', 'Do not count me. I have not hatched a plan.', 'Egg-scuse you!', 'This is a no-fox zone.', 'I crossed the road. It was fine.'],
  ryan: ['Who wants pot pie?', 'I measured once. That is plenty.', 'The secret is butter. The secret is always butter.', 'I am not lost, I am farming.'],
  vanessa: ['If it is on the clipboard, it is happening.', 'Who left the gate open? Trick question. Piper.', 'One more level, then bed. Probably.', 'I run this farm. And the snacks.'],
  lana: ['Bawk! *giggle*', 'Ba ba ba!', '*waves*', 'Bawk bawk bawk!'],
  ace: ['*woof!* (Ball?)', '*pant pant* (Ball.)', '*woof* (You are my favorite. You too.)'],
  sam: ['*boof*', '*sniff* (Chicken. Two o\'clock.)', '(Sam is being very good.)'],
};
export const CHEERS = ['Nice!', 'Egg-cellent!', 'Bawk-tastic!', 'Poultry in motion!', 'Clucking brilliant!', 'WING IT, MAMA!'];

/** Hens on the farm: sprite pair [standing, pecking] */
export const HENS: { name: string; a: number; b: number; s: number }[] = [
  { name: 'Henrietta', a: 0, b: 3, s: 1 }, { name: 'Professor Cluck', a: 1, b: 4, s: 1 }, { name: 'Nugget', a: 2, b: 5, s: .68 },
  { name: 'Hennifer', a: 7, b: 10, s: 1 }, { name: 'Sir Crows-a-Lot', a: 6, b: 9, s: 1.12 }, { name: 'Goldie Hen', a: 8, b: 11, s: 1 },
];
