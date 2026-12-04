import type { Place, Reach, Target } from '@/components/ContextReach/types';

/**
 * Does a piece of information reach a new chat? (lesson 1.3). One rule for both tools, from their
 * help pages (verified 2026-12-04):
 *  - project instructions and files are added to every chat in the project, and to no other chat;
 *  - what you say or attach in one chat is not shared automatically. Memory may carry a note of it
 *    (Claude also outside the project unless «Use account memory» is off; ChatGPT with «Default
 *    memory»), and on paid plans Claude can search the project's chats, and ChatGPT's project
 *    chats can refer to each other. So: maybe, never guaranteed;
 *  - a temporary chat is saved neither to memory nor to history.
 */
export const REACH: Record<Place, Record<Target, Reach>> = {
  instructions: { project: 'always', outside: 'never' },
  files: { project: 'always', outside: 'never' },
  chat: { project: 'maybe', outside: 'maybe' },
  temporary: { project: 'never', outside: 'never' },
};

export const PLACES: Place[] = ['instructions', 'files', 'chat', 'temporary'];
export const TARGETS: Target[] = ['project', 'outside'];
export const REACHES: Reach[] = ['always', 'maybe', 'never'];

export const reach = (place: Place, target: Target): Reach => REACH[place][target];

/** Places an item may go: a file is not pasted into the instructions, a sentence is not a file. */
export const placesFor = (kind: 'text' | 'file'): Place[] =>
  PLACES.filter((p) => (kind === 'file' ? p !== 'instructions' : p !== 'files'));

/** Which goals a placement meets. */
export function goalsMet(goals: Array<{ item: string; target: Target; reach: Reach }>, placement: Record<string, Place>): boolean[] {
  return goals.map((g) => placement[g.item] !== undefined && reach(placement[g.item], g.target) === g.reach);
}
