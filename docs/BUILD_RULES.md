# Build rules

Each rule has the mistake behind it and, where there is one, the test that guards it.

## Saving
1. **Save first, animate second.** A reward is saved in the same instant its cost is paid, before any animation, story or wait. *Closing the game mid-build used to lose recipes, groceries, even the second letter piece.* New job rewards go in `src/systems/progress.ts`. Tests: "closing the game…".
2. **Repair on load.** If a finished job owes something, `owed()` hands it over on the next visit.
3. **Never trust a stored save.** New fields need a default in `fresh()`; `heal()` fills in anything missing or damaged.
4. **Phone clocks move backwards.** Any timer must cope with a start time in the future. Note the day when a daily puzzle starts, not when it ends.

## Scenes and popups
5. **Reset every flag in `create()`.** Phaser reuses scene objects. *Leaving mid-action used to disable decorations until a reload.*
6. **A finished puzzle closes its own questions.** *"Leave?" could stay open after a win and cost a heart.*
7. **Close popups by their own handle,** never `document.querySelector('.veil')`.
8. **No dead ends.** Every popup, closed any way at all, must leave her somewhere she can play. Closing with the X does the same follow-up as the button.
9. **Kill endless animations with the thing they animate** (only the endless ones: code may be waiting for the others to finish), and never put one on a button: a moving target is hard to tap.

## Words and pictures
10. **Words never cover what they explain, and nothing ever covers the words.** Pass a `look` to `playStory`/`talk`. Layering counts: *Kitchen Rush drew its cards over the instructions.* Tests: "every farm job…", "every how-to…", at three sizes.
10b. **Whoever is talking is on screen, all of them.** *At the fence, Piper spoke from above the screen with only her paws showing. The test checked that nobody covered the gate, but not that she could be seen.* Wide pictures only stand on the text box when it is at the bottom. Tests: "every farm job…", with a notch.
10c. **Speech bubbles place themselves.** `bubble()` stays on screen, off the buttons and off everybody's face, and keeps doing so while people and the camera move. To move the speaker, change its `at`; never move the bubble. On the farm, use `balloon()`. Tests: `tests/words.spec.ts`.
10d. **Place visitors by what is on screen, not by a spot on the map.** *Piper ran past at a fixed height, so from the lower field only her words showed up.*
11. **No pop-up messages over live play.** Timed puzzles answer next to the thing she tapped. Messages wait while somebody is talking.
12. **Look at real screenshots at 844x390 and 667x375.** Tests passed while the instructions were unreadable. 1rem is about 8 points on a phone, so words she acts on are 1.2rem or bigger.
13. **She plays muted.** Every sound needs words or a picture too.

## Touch
14. **Nothing she swipes goes in the top 30 points.** That strip belongs to the iPhone. Use `edgeTop()`.
14b. **The same goes for buttons, and they need about 48 points to tap.** *The X on menus was 28 points wide and sat in the iPhone's strip, so it took two or three tries.* Test: "the X closes every menu…".
15. **Handle being interrupted.** Listen for `interrupted`: drop the drag, stop the clock. Handle `relayout` in every scene.

15b. **The farm zooms.** In `hub.ts`, ask `vw`/`vh` for what is on screen, never `view.W` or `H`. Words keep one size on screen at any zoom. Tests: "pinch zoom…", "speech bubbles keep…".

15c. **Never draw a second copy of someone.** *Sam used to run past while he was also asleep.* Scenes live in `src/scenes/moments.ts` and move the real character (`Actor` in `systems/actors.ts`): walk over, act, walk home. Start them with `run()`, wait only with the `Play` helpers (`p.wait`, `p.tween`, `go`), and draw props with `p.prop`, so they can stop at any moment. Tests: "campfire…", "three chicken taps…", "scenes stop cleanly…".
15d. **When the map grows,** add its paths to `NODES` and `EDGES` in `systems/paths.ts`, and anything solid to `boxes()` in `hub.ts`. Test: "from home, everyone can walk…".
15e. **New poses:** cut them with `poses()` in `tools/build_assets.py`, so one character keeps one size in every picture.

15f. **A new decoration scene** goes in `MOMENTS` in `scenes/moments.ts`, with a line in `SCENES` in the tests. Anything it changes on the farm (moves a sled, swaps a picture) needs `p.undo(...)` first, so stopping halfway puts it back. Tests: "the real family…", "works in every spot…".
15g. **New pictures must be on the loading list in `title.ts`.** *The tire swing vanished mid-scene, and nothing reported an error.* The scene tests now fail on a missing picture.

## Café and economy
16. **Every puzzle serves a goal she can see.** Orders say what is missing, puzzles bring exactly that, and the win offers to serve it. *Random orders and unrelated drops felt pointless.*
16b. **Never make her remember one screen while using another.** The kitchen marks what the café is waiting for.
17. **Always a next thing.** Serving moves the star, the next town prize, a customer's hearts and the Supper Bell.
18. **Reward being quick, never punish being slow.** Tips cool off; customers never leave; time away never costs a tip.
19. **Coins never replace puzzles.** Groceries cost more than the dish pays and are limited per day. *Buying cornbread groceries used to turn a profit.* Tests: "the economy cannot be cheated".
20. **The loop never runs dry.** There is always a puzzle that gives ingredients, even after the last level.

## Testing and publishing
20b. Run long browser tests with `caffeinate -d -i`. *When the Mac's display slept, Chrome closed and tests failed for no reason.*
21. Run `npm test`, `npm run build`, then `npm run smoke`. After changing puzzles, run `npm run sim`.
22. Tests open `./`, never `/`: the live game sits in a subfolder. `LIVE=<address> npm run smoke` tests the published copy.
22b. **Go easy on GitHub.** *108 live tests each downloaded every picture, and GitHub blocked the whole house for a while (error 429).* Compare the live files with `dist` once, then run the live tests: they take pictures from `dist`, so build the published commit first. A wall of 2.5 minute timeouts means blocked, not broken.
23. After restarting a scene in a test, wait for its `create` event. Otherwise the test runs on the old one.
24. In tests, a tap can register a moment after `tap()` returns. Wait for what should appear; never check once with `isVisible()`.
25. Before publishing, check that a save from the previous version still loads.
