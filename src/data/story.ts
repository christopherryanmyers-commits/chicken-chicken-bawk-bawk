// All words live here. New chapters = new entries, no code.
// Line: [who, pose, text, action?]. who 'narrator' shows a caption card.
// Action 'grab': the character runs in, takes the scene's prop live, and runs off with it on the next tap.
export type Who = 'ryan' | 'vanessa' | 'lana' | 'ace' | 'sam' | 'piper' | 'narrator' | 'gertrude' | 'mayor' | 'granny' | 'officer' | 'chef' | 'peeps' | 'rosie';
export type Line = [Who, string, string, 'grab'?];
export interface Scene { bg?: 'night' | 'kitchen' | 'title' | 'loft' | 'nye'; lines: Line[]; prop?: string }
export const NAMES: Record<Who, string> = { ryan: 'Ryan', vanessa: 'Vanessa', lana: 'Lana', ace: 'Ace', sam: 'Sam', piper: 'Piper', narrator: '', gertrude: 'Gertrude', mayor: 'Mayor Cluckington', granny: 'Granny Featherbottom', officer: 'Officer Peck', chef: 'Chef Le Coq', peeps: 'The Peep Twins', rosie: 'Rosie Red' };

export const STORY: Record<string, Scene[]> = {
  intro: [
    { bg: 'night', lines: [
      ['narrator', '', 'It was a quiet, snowy night on the farm. A little too quiet...'],
      ['piper', 'piper_2', '*sniff sniff* Well, well, well. Somebody left the gate open.'],
      ['piper', 'piper_0', "And they put up a fence! Four whole feet tall. That's adorable."] ] },
    { bg: 'kitchen', prop: 'i_letter', lines: [
      ['narrator', '', "CRASH! There went the coop. And while everybody ran outside after the chickens, nobody was watching the kitchen table."],
      ['piper', 'piper_1', 'Yoink! Mine now, byeeee!', 'grab'] ] },
    { bg: 'kitchen', lines: [
      ['vanessa', 'vanessa_3', "Okay. The coop's a pancake, there are chickens everywhere, and you're holding a spatula."],
      ['ryan', 'ryan_2', "It's a really good spatula! But, um, bad news. Piper ran off with the letter I wrote you."],
      ['vanessa', 'vanessa_0', 'Wait, you wrote me a letter?'],
      ['ryan', 'ryan_0', "I did, and I'm not telling you what it says. We'll just have to get it back. And, you know, fix the entire farm."],
      ['lana', 'lana_1', 'Bawk! Bawk bawk!'],
      ['vanessa', 'vanessa_2', 'You heard the little chicken. Boots on, everybody!'] ] },
  ],
  drift: [{ lines: [
    ['ace', 'ace_0', "*woof!* (There's a ball in that snow. I just know there's a ball in there.)"],
    ['vanessa', 'vanessa_2', "Good digging, Ace! Okay, now we can get to the coop. Or what's left of it."] ] }],
  coop: [{ lines: [
    ['ryan', 'ryan_4', "There she is, good as new! I did end up with six extra nails, but let's not worry about that."],
    ['lana', 'lana_2', '*giggle* Bawk!'],
    ['vanessa', 'vanessa_2', "Aww, the girls are moving back in! They'll leave eggs in the nest, so grab some whenever you walk by."] ] }],
  snow: [{ lines: [
    ['lana', 'lana_3', 'Ooooh!'],
    ['vanessa', 'vanessa_0', "She's been staring at it for ten minutes. I think we have a new best friend."] ] }],
  cook: [
    { bg: 'kitchen', prop: 'i_pie', lines: [
      ['ryan', 'ryan_2', 'The stove works! You know what that means!'],
      ['vanessa', 'vanessa_3', "You're about to use every single dish we own?"],
      ['ryan', 'ryan_4', "POT PIE! And yeah, probably every dish. This one's going in the family recipe box."] ] },
    { lines: [
      ['sam', 'sam_3', '*sniff sniff*'],
      ['vanessa', 'vanessa_2', 'Sam! Did you smell pie from all the way out there? Welcome home, buddy. Please leave the chickens alone.'],
      ['sam', 'sam_0', "(I would never.) (Okay, but that one's looking right at me.)"] ] } ],
  hunt: [{ lines: [
    ['ace', 'ace_1', "*woof woof!* (Something's peeping up in the hayloft!)"],
    ['ryan', 'ryan_3', 'The missing chicks! They must have run up there when Piper came crashing through.'],
    ['vanessa', 'vanessa_3', "There should be eight of them. If you get stuck, Ace can sniff one out for you. Let's go get our babies."] ] }],
  hunted: [{ bg: 'loft', lines: [
    ['lana', 'lana_2', 'BAWK BAWK BAWK! *giggle*'],
    ['vanessa', 'vanchick_4', "That's all eight! And look, little chicken, now we match!"],
    ['ryan', 'ryan_0', "I was gone for five minutes. Five! And now my whole family's chickens."] ] }],
  barn: [{ lines: [
    ['ryan', 'ryancow_4', "Barn's all patched up! And look what I found in there. I'm never taking this hat off."],
    ['vanessa', 'vanessa_3', "Oh no. He's going to say \"howdy\" all day, isn't he?"],
    ['ryan', 'ryancow_3', 'Howdy.'] ] }],
  tree: [{ lines: [
    ['lana', 'lana_1', '*waves at the tree*'],
    ['ace', 'ace_3', '*woof!* (You guys got me the biggest stick EVER!)'],
    ['piper', 'piper_4', '(from behind the hill) Huh. That actually looks kinda cozy.'],
    ['vanessa', 'vanessa_0', 'Did you hear something?'] ] }],
  market: [{ lines: [
    ['vanessa', 'vanessa_4', "The market's open again! Bring your eggs here and turn them into coins."],
    ['ryan', 'ryan_2', "And I'm head of sales!"],
    ['vanessa', 'vanessa_3', "Honey, Lana's head of sales. You're carrying the bags."] ] }],
  fence: [{ lines: [
    ['ryan', 'ryan_4', "Gate's fixed, and the fence is five feet tall now. Let's see her jump that!"],
    ['piper', 'piper_1', '*WHOOSH* Hi Ryan! Bye Ryan!'],
    ['ryan', 'ryan_0', "...So I'm thinking six feet."],
    ['vanessa', 'vanessa_3', "And what's on the other side of this gate, exactly?"],
    ['ryan', 'ryan_2', "Oh, you'll see."] ] }],
  arch: [{ lines: [['vanessa', 'vanessa_2', "Oh, I love it. It's really starting to feel like home again."], ['lana', 'lana_0', 'Bawk.']] }],
  finale: [
    { bg: 'title', lines: [
      ['narrator', '', 'The coop was standing, the stove was warm, and the whole family was home. There was only one way to celebrate.'],
      ['vanessa', 'vanchick_4', 'CHICKEN PAJAMA PARTY!'],
      ['lana', 'lana_2', 'BAWK BAWK! *giggle*'],
      ['sam', 'sam_5', '*snore* (Sam made it four whole minutes.)'] ] },
    { bg: 'night', lines: [
      ['piper', 'piper_5', '...'],
      ['piper', 'piper_4', "It looks really warm in there. I'm not crying. It's just snowing in my eyes."],
      ['ace', 'ace_1', '*woof.* (You could just come inside, you know.)'],
      ['piper', 'piper_0', 'No way! ...Maybe. Look, just take this piece back, okay? It tastes like paper anyway.'] ] },
    { bg: 'kitchen', prop: 'i_scrap', lines: [
      ['ryan', 'ryan_0', "Hey, that's a corner of my letter! It's still got the seal on it and everything."],
      ['vanessa', 'vanessa_0', "So where's the rest of it?"],
      ['ryan', 'ryan_3', 'If I know Piper, she tore it up and buried it all over the farm.'],
      ['vanessa', 'vanessa_2', "Then I guess we'd better keep digging."],
      ['narrator', '', 'End of Chapter 1. The rest of the letter is still out there somewhere...'] ] },
  ],
};

// ---------- Chapter 2: Chicken Town comes to dinner ----------
Object.assign(STORY, {
  ch2: [{ lines: [
    ['ryan', 'ryan_3', 'So. Remember that gate everybody kept asking me about?'],
    ['vanessa', 'vanessa_0', "The one you wouldn't stop being mysterious about? Yes, I remember."],
    ['ryan', 'ryan_2', "There's a whole field down there. And past that, the road to Chicken Town."],
    ['lana', 'lana_1', 'Bawk?'],
    ['vanessa', 'vanessa_3', 'Chicken Town. Of course there is a Chicken Town.'],
    ['ryan', 'ryan_4', "And New Year's Eve is coming up. What if we threw a party for the whole town?"],
    ['vanessa', 'vanessa_2', "A party. For an entire town. With what food? ...Okay, I'm in. Somebody get me my clipboard."] ] }],
  gate: [{ lines: [
    ['narrator', '', 'The gate swung open with a long, very dramatic creeeeak.'],
    ['piper', 'piper_1', '*zoom* Thanks for holding the door!'],
    ['vanessa', 'vanessa_3', 'She was waiting. She was literally just sitting there waiting.'] ] }],
  road: [{ lines: [
    ['ryan', 'ryan_4', "Road's clear! Chicken Town's right down there."],
    ['vanessa', 'vanessa_0', "Ryan, somebody's already walking up the road."],
    ['mayor', 'v_mayor', "Good day! Mayor Cluckington. I'm told there's a farm up here that makes a very good pot pie?"],
    ['ryan', 'ryan_2', "Word travels fast. Give us one café and we'll feed the whole town."] ] }],
  cafe: [{ lines: [
    ['mayor', 'v_mayor', 'Splendid! The town has been starving for a place like this. Well. Peckish.'],
    ['vanessa', 'vanessa_4', 'Welcome to the farm café! Seating is first come, first served, and the cook is... him.'],
    ['ryan', 'ryan_2', 'Head chef, thank you.'],
    ['vanessa', 'vanessa_2', "Here's the plan. Puzzles get us ingredients, the stove turns them into food, and we serve whoever's waiting at the café. Every three orders, Chicken Town owes us a star."] ] }],
  goats: [{ lines: [
    ['gertrude', 'goat1', '*munch munch munch*'],
    ['ryan', 'ryan_3', 'Everybody, meet Gertrude. She came with the pen.'],
    ['vanessa', 'vanessa_0', 'Is she eating a mitten?'],
    ['ryan', 'ryan_0', "She's eating MY mitten."],
    ['lana', 'lana_2', '*giggle*'],
    ['vanessa', 'vanessa_2', 'Well, she makes milk, cheese and butter, so she can have the mitten. Tap the pen when it looks full.'] ] }],
  mill: [{ lines: [
    ['ryan', 'ryan_4', "Listen to her spin! That's fresh flour, people."],
    ['lana', 'lana_3', 'Ooooh!'],
    ['vanessa', 'vanessa_2', "And somebody's favorite pink pancakes are back on the menu."] ] }],
  mac: [{ bg: 'kitchen', prop: 'f_mac', lines: [
    ['ryan', 'ryan_4', 'Behold. My famous baked mac and cheese.'],
    ['vanessa', 'vanessa_3', 'Famous for what, exactly? Crimes against noodles?'],
    ['ryan', 'ryan_2', 'The crispy top is a feature!'],
    ['vanessa', 'vanessa_0', "Honey, it crunches. Mac and cheese shouldn't crunch."],
    ['ryan', 'ryan_4', 'Chicken Town is going to love it.'],
    ['vanessa', 'vanessa_3', 'Then Chicken Town has no taste buds.'] ] }],
  cocoa: [{ lines: [
    ['lana', 'lana_2', 'BAWK!'],
    ['vanessa', 'vanessa_4', "Lana's Hot Cocoa is officially open! She takes payment in hugs."],
    ['ryan', 'ryan_2', 'And marshmallows. Mostly marshmallows.'] ] }],
  party: [{ lines: [
    ['vanessa', 'vanessa_3', 'Okay. Who took the party hats? And the balloons? And the... everything?'],
    ['ace', 'ace_1', "*woof woof!* (I smell Piper. In the barn. Lots of Piper.)"],
    ['ryan', 'ryan_0', "Of course she did. Let's go get our party back."] ] }],
  partied: [{ lines: [
    ['piper', 'piper_4', 'Fine. Fine! You found all of it. ...Is there gonna be cake at this party?'],
    ['vanessa', 'vanessa_2', 'If you stop stealing things? Maybe.'],
    ['piper', 'piper_0', "...I'll think about it."] ] }],
  stage: [{ lines: [
    ['ryan', 'ryan_4', 'One dance floor, built totally to code.'],
    ['vanessa', 'vanessa_3', 'Whose code?'],
    ['ryan', 'ryan_2', '...Mine.'],
    ['sam', 'sam_0', '(I will be supervising from under the snack table.)'] ] }],
  deco: [{ lines: [['lana', 'lana_1', '*waves at absolutely everything*'], ['vanessa', 'vanessa_2', 'Oh, it looks like a real party now!']] }],
  invite: [
    { bg: 'nye', lines: [
      ['narrator', '', "On New Year's Eve, all of Chicken Town came up the road to the farm."],
      ['mayor', 'v_mayor', 'Ahem! On behalf of Chicken Town, thank you for the pot pie, the cocoa, and the... crunchy noodles.'],
      ['vanessa', 'vanessa_3', 'See? Crunchy.'],
      ['ryan', 'ryan_2', 'He said THANK YOU.'],
      ['peeps', 'v_peeps', 'Is it midnight yet? Is it midnight yet? Peep!'] ] },
    { bg: 'nye', lines: [
      ['piper', 'piper_party', 'Wait for me! I brought something! ...And I may have borrowed this hat.'],
      ['ace', 'ace_3', '*woof!* (She came! She came INSIDE the fence on purpose!)'],
      ['piper', 'piper_4', "Here. Happy New Year. Don't make it weird."] ] },
    { bg: 'nye', prop: 'i_scrap', lines: [
      ['ryan', 'ryan_0', "Another piece of the letter! Piper... thank you. Really."],
      ['vanessa', 'vanessa_4', 'Okay, everybody! Ten, nine, eight...'],
      ['lana', 'lana_2', 'BAWK BAWK BAWK!'],
      ['vanessa', 'vanessa_2', '...three, two, one... Happy New Year!'],
      ['narrator', '', 'Happy New Year from the whole flock. The rest of the letter is still out there, and the road keeps going...'] ] },
  ],
  fish: [{ lines: [
    ['vanessa', 'vanessa_4', "Crab legs! Now we're talking. Ryan, you're on cracking duty."],
    ['ryan', 'ryan_0', 'Every time I fight a crab leg, the crab leg wins.'] ] }],
  gift_crumble: [{ lines: [['granny', 'v_granny', "You've been so sweet to an old hen. Here, dearie. My apple crumble. Don't you dare tell the Mayor."]] }],
  gift_empanadas: [{ prop: 'f_empanadas', lines: [
    ['narrator', '', "A package came up the road from Grandma. Inside was her empanada recipe and a note that just said: \"Make extra.\""],
    ['vanessa', 'vanessa_4', 'Grandma knows us way too well.'] ] }],
  gift_cake: [{ lines: [['chef', 'v_chef', 'I give you my carrot cake. In exchange, you will never tell anyone I enjoyed the macaroni. Never.']] }],
  macjoke: [{ lines: [['vanessa', 'vanessa_3', "They're ordering the mac and cheese. On PURPOSE?"], ['ryan', 'ryan_4', 'Told you. Famous.']] }],
});
export const LOW_WHO = ['ace', 'sam', 'piper', 'lana', 'gertrude', 'mayor', 'granny', 'officer', 'chef', 'peeps', 'rosie'];

/** Vanessa's tour of the order board, the first time she opens it. ui/cafe.ts points each line at its part of the screen. */
export const CAFE_TIPS: Line[] = [
  ['vanessa', 'vanessa_2', "Here's who's hungry! Green means we've got it. Red means we still need some."],
  ['vanessa', 'vanessa_4', "If we have everything, tap Serve and Ryan cooks it on the spot. If we don't, tap Gather and we'll go get exactly what's missing."],
  ['ryan', 'ryan_4', 'Every three orders is a star. And the more we serve, the more the town sends back.'],
  ['ryan', 'ryan_2', "Serve it while it's fresh and they tip. No tip? No problem. Nobody ever leaves hungry."],
];
export const TIPS: Record<string, Line[]> = {
  rush: [['vanessa', 'vanessa_2', "Kitchen Rush! Every card shows what somebody wants, and the green bar is how long they'll wait."], ['vanessa', 'vanessa_4', 'Tap the same ingredients down here, then tap their card to serve it.'], ['ryan', 'ryan_4', "Wrong ingredient? Just dump it out and start over. I do it all the time."]],
  patrol: [['ryan', 'ryan_3', "Piper's digging holes all over the lower field to bury our stuff! Tap her when she pops up to boop her on the nose."], ['vanessa', 'vanessa_0', "Don't boop Ace or Sam, though. They're just trying to help. Badly."]],
  spot: [['vanessa', 'vanessa_2', "Somebody's been messing with the farm. Find the five differences between the two pictures. Tap either side."], ['ace', 'ace_1', "*woof!* (Stuck? Blow the whistle. I've got a great nose.)"]],
  match3: [['ryan', 'ryan_2', "Swap two neighbors to line up three of the same thing. See the list on the left? Grab all of that before you run out of moves!"]],
  match4: [['ryan', 'ryan_4', 'Line up FOUR and you get a rooster rocket. Make a square and you get a flying chick. Tap them or swap them to set them off!'], ['vanessa', 'vanessa_2', "An L or a T makes a golden egg, and it goes boom. Get FIVE in a row for a rainbow egg. And if two power-ups end up side by side, swap them. Trust me."]],
  crate: [['vanessa', 'vanessa_3', "Ugh, who left all these crates here? Make matches right next to them to bust them open. The darker ones take two hits."]],
  snow: [['vanessa', 'vanessa_0', "We're snowed in! Make matches on top of the snow to clear it. The deep stuff takes two tries."]],
  chick: [['lana', 'lana_3', '*gasp* Bawk!'], ['vanessa', 'vanessa_3', "Oh no, there are chicks stuck in those cages! Make matches next to a cage to pop it open. Each one takes two hits."]],
  ice: [['ryan', 'ryan_0', "The frozen ones won't budge. Match them right where they are and they'll thaw out."]],
};

/** Ryan, when she taps the mended gate. It leads to the places later chapters will open. */
export const GATE: Line[] = [
  ['ryan', 'ryan_3', "Not yet! Let's finish up around here first, then we'll see what's out there."],
  ['ryan', 'ryan_2', "I've got big plans for the other side of this gate. Keep those stars coming!"],
  ['ryan', 'ryan_0', "It's locked for now. Piper's already been over there, of course. She won't tell me a thing."],
];
export const CHICKEN_LINE = 'Chicken, chicken, chicken.';
export const LINES: Record<string, string[]> = {
  hen: ['Bawk bawk!', 'Bawk?', 'BAWK!', 'Bawk bawk bagawk!', '...bawk.', 'Buh-gawk!'],
  henFunny: ["I've seen things. Mostly corn.", "Don't count on me. I haven't even hatched a plan.", 'Egg-scuse you!', 'Do I look like a nugget to you?', "I crossed the road once. It wasn't worth it."],
  ryan: ["She's just a little chicken!", 'The crispy top is a FEATURE.', 'Who wants pot pie?', "Recipe? I just kinda go for it.", "The secret's butter. It's always butter.", "I'm not lost! I'm farming."],
  vanessa: ["She's just a little chicken!", CHICKEN_LINE, "If it's on the clipboard, it's happening.", "Who left the gate open? Never mind, I know who.", 'One more level and then bed. I mean it this time.', "If one more chicken orders that mac and cheese, I'm moving to Chicken Town.", "I run this farm. I'm also in charge of snacks."],
  lana: ['Bawk! *giggle*', 'Ba ba ba!', '*waves*', 'Bawk bawk bawk!'],
  ace: ['*woof!* (Ball?)', '*pant pant* (Ball.)', "*woof* (You're my favorite. So is everybody else.)"],
  sam: ['*boof*', "*sniff* (Chicken. Two o'clock.)", "(I'm being SO good right now.)"],
};
export const CHEERS = ['Nice!', 'Egg-cellent!', 'Bawk-tastic!', 'Poultry in motion!', 'Clucking brilliant!', 'WING IT, MAMA!'];

/** Hens on the farm: sprite pair [standing, pecking] */
export const HENS: { name: string; a: number; b: number; s: number }[] = [
  { name: 'Henrietta', a: 0, b: 3, s: 1 }, { name: 'Professor Cluck', a: 1, b: 4, s: 1 }, { name: 'Nugget', a: 2, b: 5, s: .68 },
  { name: 'Hennifer', a: 7, b: 10, s: 1 }, { name: 'Sir Crows-a-Lot', a: 6, b: 9, s: 1.12 }, { name: 'Goldie Hen', a: 8, b: 11, s: 1 },
];
export const GOAT = ['*munch munch*', '*BLEHHH*', '(That was a mitten. Was.)', '*chews thoughtfully*', '*stares directly into your soul*'];
export const OPEN_GATE = ['The road to Chicken Town!', '*creeeak* It stays open now.', "Somebody's always walking up the road."];
