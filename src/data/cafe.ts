// Chapter 2: ingredients, recipes, Chicken Town folks and the market's groceries. All words live here.
export type Ing = 'egg' | 'corn' | 'apple' | 'carrot' | 'beet' | 'milk' | 'flour' | 'cheese' | 'butter' | 'crab' | 'lemon';
export const INGS: Record<Ing, { name: string; art: string; price: number; from: string }> = {
  egg: { name: 'Eggs', art: 't0', price: 14, from: 'Puzzles and the nest' }, corn: { name: 'Corn', art: 't1', price: 14, from: 'Puzzles' },
  apple: { name: 'Apples', art: 't2', price: 14, from: 'Puzzles' }, carrot: { name: 'Carrots', art: 't3', price: 14, from: 'Puzzles' },
  beet: { name: 'Beets', art: 't4', price: 14, from: 'Puzzles' }, milk: { name: 'Milk', art: 'f_milk', price: 16, from: "Gertrude's pen" },
  flour: { name: 'Flour', art: 'f_flour', price: 18, from: 'The windmill' }, cheese: { name: 'Cheese', art: 'f_cheese', price: 24, from: "Gertrude's pen" },
  butter: { name: 'Butter', art: 'f_butter', price: 20, from: "Gertrude's pen" }, crab: { name: 'Crab', art: 'f_crab', price: 45, from: 'The fish truck' },
  lemon: { name: 'Lemons', art: 'f_lemon', price: 14, from: 'The fish truck' },
};
/** Prices sit above what a dish pays on purpose: groceries fill one gap, puzzles fill the pantry. tests/cafe.test.ts checks it. */
/** Match-3 colors 0-4 are these ingredients. Color 5 (mittens) is not food, though Gertrude disagrees. */
export const TILE_ING: Ing[] = ['egg', 'corn', 'apple', 'carrot', 'beet'];

export interface Recipe { id: string; name: string; art: string; by: string; note: string; steps: string[]; needs: Partial<Record<Ing, number>>; coins: number; how: string }
/** Her real favourites can replace any of these: edit the words, keep the id. */
export const RECIPES: Recipe[] = [
  { id: 'potpie', name: "Ryan's Chicken Pot Pie", art: 'i_pie', by: 'Ryan (Vanessa approved)', note: "Don't worry, nobody you know is in this. The chicken's from the store.", needs: { carrot: 2, corn: 2, flour: 1, butter: 1 }, coins: 70, how: 'Get the stove working',
    steps: ['Melt some butter. No, more than that.', "Stir in flour, broth and cream until it's thick and cozy.", 'Toss in chicken, carrots, peas and corn.', "Put the crust on, cut a little hen in the top for luck, and bake until it's golden."] },
  { id: 'cornbread', name: "Vanessa's Skillet Cornbread", art: 'f_cornbread', by: 'Vanessa', note: 'Goes with everything. Especially more cornbread.', needs: { corn: 3, egg: 1, milk: 1 }, coins: 50, how: 'Build the farm café',
    steps: ['Heat the cast iron skillet in the oven with a spoonful of butter.', 'Whisk cornmeal, flour, milk, an egg and a little honey.', 'Pour it into the hot skillet. Listen for the sizzle.', 'Bake until golden and slather on more butter.'] },
  { id: 'scramble', name: 'Sunday Morning Scramble', art: 'f_scramble', by: 'The whole family', note: 'Low and slow. Lana is in charge of stirring, which means Ryan is in charge of cleaning the floor.', needs: { egg: 3, cheese: 1 }, coins: 40, how: 'Fix the goat pen',
    steps: ['Whisk the eggs with a splash of milk.', 'Melt butter in a pan on low heat.', 'Stir gently, take them off while they still look a little wet.', 'Cheese and chives on top. Pajamas required.'] },
  { id: 'pancakes', name: "Lana's Pink Pancakes", art: 'f_pancakes', by: 'Lana (head taster)', note: "The secret is a little beet. Don't tell her, she thinks they're magic.", needs: { flour: 1, milk: 1, egg: 1, beet: 1 }, coins: 50, how: 'Fix the windmill',
    steps: ['Blend a little cooked beet with the milk until it turns pink.', 'Whisk in flour, an egg, sugar and baking powder.', 'Pour small circles on a buttered griddle.', 'Stack them high. Syrup, strawberries, giggles.'] },
  { id: 'mac', name: "Ryan's Famous Baked Mac & Cheese", art: 'f_mac', by: 'Ryan (Vanessa did NOT approve)', note: 'Vanessa says it\'s a crime against noodles. Chicken Town keeps ordering it anyway.', needs: { cheese: 2, milk: 1, flour: 1 }, coins: 55, how: "Let Ryan make his \"famous\" mac and cheese",
    steps: ['Boil the noodles. Ryan says "al dente." Vanessa says "crunchy."', 'Make a cheese sauce with butter, flour, milk and way too much cheese.', 'Pour it all in a dish and cover the top in breadcrumbs.', 'Bake until the top is very, very crispy. Ryan calls it "texture."'] },
  { id: 'cocoa', name: "Lana's Hot Cocoa", art: 'f_cocoa', by: 'Lana', note: 'Marshmallows are not optional.', needs: { milk: 2 }, coins: 30, how: 'Build Lana a cocoa stand',
    steps: ['Warm the milk slowly. Do not walk away. Ryan.', 'Whisk in cocoa and a little sugar.', 'Pour into the biggest mug you own.', 'Marshmallows. More marshmallows.'] },
  { id: 'crumble', name: "Granny Featherbottom's Apple Crumble", art: 'f_crumble', by: 'Granny Featherbottom', note: 'She gave you this after your fourth order. She does not give it to just anybody.', needs: { apple: 3, flour: 1, butter: 1 }, coins: 65, how: 'Serve 4 orders',
    steps: ['Slice the apples and toss them with cinnamon and sugar.', 'Rub cold butter into flour, oats and brown sugar until crumbly.', 'Pile the crumble over the apples.', 'Bake until it bubbles. Serve warm, ideally with a nap after.'] },
  { id: 'empanadas', name: "Grandma's Empanadas", art: 'f_empanadas', by: 'Grandma', note: 'Nobody makes them like Grandma. Nobody is allowed to try.', needs: { flour: 2, egg: 1, cheese: 1, corn: 1 }, coins: 85, how: 'Serve 6 orders',
    steps: ["Make Grandma's dough and let it rest. Grandma does not rest.", 'Cook the filling low and slow until the whole house smells amazing.', 'Spoon it onto circles of dough, fold, and crimp the edges with a fork.', 'Brush with egg and bake until golden. Make extra. There are never enough.'] },
  { id: 'cake', name: "Chef Le Coq's Carrot Cake", art: 'f_cake', by: 'Chef Le Coq', note: 'He only shared it because he wanted the mac and cheese recipe. Ryan said no.', needs: { carrot: 3, flour: 1, egg: 1 }, coins: 70, how: 'Serve 9 orders',
    steps: ['Grate the carrots. All of them.', 'Mix with flour, eggs, oil, sugar and lots of cinnamon.', 'Bake two layers and let them cool. Completely. Yes, completely.', 'Cream cheese frosting, and one tiny carrot on top for style.'] },
  { id: 'crab', name: "Vanessa's Crab Legs", art: 'f_crablegs', by: 'Vanessa', note: "Ryan's only job is cracking the shells. He is not good at his job.", needs: { crab: 2, butter: 1, lemon: 1 }, coins: 110, how: 'Bring the fish truck to the market',
    steps: ['Steam the crab legs until they turn bright red.', 'Melt a whole lot of butter with a little garlic.', 'Cut the lemon into wedges.', 'Crack, dip, squeeze, repeat. Napkins. So many napkins.'] },
];
export const recipe = (id: string): Recipe => RECIPES.find(r => r.id === id)!;

export interface Folk { id: string; name: string; art: string; likes: string[]; hi: string[]; thanks: string[]; /** What they say each time they grow a heart. */ pal: [string, string, string] }
export const FOLKS: Folk[] = [
  { id: 'mayor', name: 'Mayor Cluckington', art: 'v_mayor', likes: ['potpie', 'crab', 'empanadas'], hi: ['I shall have your finest dish. Make it two.', 'The Mayor is hungry. That is official business.'], thanks: ['Magnificent! I hereby declare it delicious.', 'I am putting this in my next speech.'], pal: ["You there! You are now my favorite café. It's official, I stamped something.", "I've named a bench after you. It's a small bench. Budget cuts.", "I'm giving you the key to Chicken Town. Please don't tell Piper it opens things."] },
  { id: 'granny', name: 'Granny Featherbottom', art: 'v_granny', likes: ['crumble', 'cocoa', 'potpie'], hi: ["Hello, dearie. I'll take whatever's warm.", "Don't rush on my account. I've got my knitting."], thanks: ['Just like I used to make. Almost.', "You're a treasure. Have a butterscotch."], pal: ["You remind me of me, dearie. Only with better knees.", "I knitted something for little Lana. It's a hat. Or a sock. It's one of those.", "You're family now, dearie. That means you have to call me every Sunday."] },
  { id: 'officer', name: 'Officer Peck', art: 'v_officer', likes: ['scramble', 'cornbread', 'mac'], hi: ["Have you seen a tan dog with a blinking collar? ...Also, I'm hungry.", 'Routine inspection. Of your menu.'], thanks: ['Case closed. Delicious.', "I'll be back. For seconds."], pal: ["Off the record? Best food in town.", "I let Piper go with a warning today. You've made me soft.", "I'm making you an honorary deputy. There's no badge. There's a sticker."] },
  { id: 'chef', name: 'Chef Le Coq', art: 'v_chef', likes: ['mac', 'cake', 'crab'], hi: ['Bonjour. I am only here to... investigate.', 'Do not tell anyone I was here.'], thanks: ['Mon dieu. It is... acceptable. Very acceptable.', '*chef\'s kiss* Do not tell my restaurant.'], pal: ["I came back. This means nothing.", "I have told one person about you. One! It was my mother.", "Fine. FINE. You are the better cook. If you repeat this, I will deny it."] },
  { id: 'peeps', name: 'The Peep Twins', art: 'v_peeps', likes: ['pancakes', 'cocoa', 'cornbread'], hi: ['Peep! We want the same thing!', 'Two of everything! Peep peep!'], thanks: ['PEEEEP! *happy dance*', 'Best. Day. EVER. Peep!'], pal: ["Peep! You're our best friend! And our OTHER best friend!", "We drew you a picture! It's you! You're the big one!", "When we grow up we wanna be YOU! Peep peep!"] },
  { id: 'rosie', name: 'Rosie Red', art: 'v_rosie', likes: ['cornbread', 'empanadas', 'cake'], hi: ["Howdy, neighbor! What's good today?", 'I walked all the way from town for this!'], thanks: ["Y'all are the best thing to happen to this road.", "I'm telling everybody about this place!"], pal: ["I'm saving you a seat at the next barn dance. Bring the little chicken!", "I told my cousins about y'all. I have forty-one cousins.", "Y'all aren't neighbors anymore. Y'all are flock."] },
];

/** Market upgrades bought with coins. */
export type Up = 'fish' | 'basket' | 'sails' | 'pen' | 'board' | 'menu';
export const UPGRADES: { id: Up; name: string; what: string; art: string; price: number }[] = [
  { id: 'fish', name: 'Chicken Town fish truck', what: 'Crab and lemons at the market, and a recipe from Vanessa', art: 'f_crab', price: 250 },
  { id: 'basket', name: 'Bigger picking basket', what: 'Every puzzle brings home one more of each crop', art: 'f_crate', price: 280 },
  { id: 'sails', name: 'New windmill sails', what: 'Grinds faster and holds 10 flour', art: 'mill1', price: 300 },
  { id: 'pen', name: "Gertrude's deluxe pen", what: 'Fills faster and holds more', art: 'goats1', price: 350 },
  { id: 'board', name: 'Bigger order board', what: 'A fourth customer can wait at the café', art: 'f_ticket', price: 300 },
  { id: 'menu', name: 'Fancy chalkboard menu', what: 'Every order pays 25% more', art: 'f_cornbread', price: 400 },
];
/** Orders served before each townsfolk recipe arrives. */
export const GIFTED: [number, string, string][] = [[4, 'crumble', 'granny'], [6, 'empanadas', ''], [9, 'cake', 'chef']];
export const ORDERS_PER_STAR = 3;
/** Prizes from the whole town, in between the recipes. After the last one they keep coming, every 6 orders. */
export interface Prize { coins?: number; gold?: number; spatula?: number; mitt?: number; ball?: number; label: string; art: string }
export const TRACK: [number, Prize][] = [
  [2, { spatula: 1, label: '1 spatula', art: 'i_spatula' }], [12, { gold: 1, label: '1 golden egg', art: 'i_gold' }], [15, { ball: 1, label: '1 tennis ball', art: 'i_ball' }],
  [18, { mitt: 1, label: '1 oven mitt', art: 'i_mitt' }], [24, { coins: 250, label: '250 coins', art: 'i_coin' }],
];
export const ENCORE: Prize[] = [{ coins: 60, spatula: 1, label: '1 spatula + 60 coins', art: 'i_spatula' }, { coins: 60, mitt: 1, label: '1 oven mitt + 60 coins', art: 'i_mitt' }, { coins: 60, ball: 1, label: '1 tennis ball + 60 coins', art: 'i_ball' }];
/** Serve this many in a day to ring the Supper Bell. */
export const BELL = 3, BELL_COINS = 75;
/** A customer grows a heart at each of these many visits. */
export const PAL_AT = [2, 5, 9], PAL_COINS = [40, 80, 150];
/** A recipe earns a star at each of these many times cooked. Each star adds 10% to what it pays. */
export const SKILL_AT = [3, 7, 15];
/** Order sizes: quick bite, regular, big. How long the hot tip lasts, in minutes. */
export const SIZES = [{ name: 'Quick bite', tip: 20 }, { name: '', tip: 60 }, { name: 'Big order', tip: 180 }];
