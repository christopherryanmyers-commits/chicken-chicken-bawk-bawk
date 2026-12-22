// Finishing a farm job. Everything a job hands over is saved in the same instant the star is spent,
// before any animation or story, so closing the game halfway can never lose a recipe or a reward.
import { save, flush, EGG_MS } from './save';
import { DAIRY_MS, MILL_MS, fillOrders, receive } from './cafe';

/** Recipes a finished job hands you. */
export const JOB_RECIPES: Record<string, string[]> = { cook: ['potpie'], cafe: ['cornbread'], goats: ['scramble'], mill: ['pancakes'], mac: ['mac'], cocoa: ['cocoa'] };
export function finishJob(t: { id: string; cost: number }, choice: number, now = Date.now()): boolean {
  if (save.tasks[t.id] !== undefined || save.stars < t.cost) return false;
  save.stars -= t.cost; save.tasks[t.id] = choice; owed();
  if (t.id === 'coop') save.nestAt = now - EGG_MS * 4;
  if (t.id === 'cafe') { receive({ egg: 4, corn: 5, carrot: 2, milk: 2, flour: 2, butter: 2 }); save.hereAt = now; fillOrders(); }
  if (t.id === 'goats') save.dairyAt = now - DAIRY_MS * 3; if (t.id === 'mill') save.millAt = now - MILL_MS * 3;
  flush(); return true;
}
/** Hand over any recipe a finished job or a bought upgrade should have given. Also mends farms the old version shortchanged. */
export function owed(): void {
  for (const [id, list] of Object.entries(JOB_RECIPES)) if (save.tasks[id] !== undefined) for (const r of list) if (!save.recipes.includes(r)) save.recipes.push(r);
  if (save.up.fish && !save.recipes.includes('crab')) save.recipes.push('crab');
  // A timer that never started would read as "full since 1970", which is fine, but a missing one must not be stuck.
  if (save.tasks.goats !== undefined && !save.dairyAt) save.dairyAt = Date.now() - DAIRY_MS * 3; if (save.tasks.mill !== undefined && !save.millAt) save.millAt = Date.now() - MILL_MS * 3;
  flush();
}
