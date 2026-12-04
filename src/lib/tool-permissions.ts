import type { Access, Outcome, Setting } from '@/components/ToolPermissions/types';

/**
 * What happens when a connected Agent calls a tool (lesson 1.4). One rule for the Predict grid,
 * Modify and the request-journey simulation, so they cannot disagree:
 *   «اسمح دائمًا» (allow) → runs at once
 *   «اسألني أولًا» (ask)  → the Agent shows what it will do, and waits for your approval
 *   «امنع» (block)        → cannot run
 * The real names differ per tool (Claude: Always allow / Needs approval / Always ask / Blocked;
 * ChatGPT: Always ask / Allow read-only tools / Allow low-risk tools / Allow all tools). The lesson's
 * «جرّبها حقيقيًا» maps them, from the help pages (verified 2026-12-04).
 */
export const OUTCOME: Record<Setting, Outcome> = { allow: 'runs', ask: 'asks', block: 'blocked' };

export const SETTINGS: Setting[] = ['allow', 'ask', 'block'];
export const OUTCOMES: Outcome[] = ['runs', 'asks', 'blocked'];
export const ACCESSES: Access[] = ['read', 'write', 'delete'];

export const outcome = (setting: Setting): Outcome => OUTCOME[setting];

/**
 * The kind of a tool from the verb its name starts with (search_email → read). Build check 14
 * compares it with the `access` the data gives, so a tool that sends is never marked as one that reads.
 */
const VERBS: Record<Access, string[]> = {
  read: ['search', 'read', 'list', 'get', 'find'],
  write: ['send', 'create', 'update', 'write', 'share', 'move', 'add', 'reply', 'forward', 'upload'],
  delete: ['delete', 'trash', 'remove'],
};
export function accessFromName(name: string): Access | null {
  const verb = name.split('_')[0];
  return ACCESSES.find((a) => VERBS[a].includes(verb)) ?? null;
}

/** Which goals a set of settings meets. */
export function goalsMet(goals: Array<{ tool: string; outcome: Outcome }>, settings: Record<string, Setting>): boolean[] {
  return goals.map((g) => settings[g.tool] !== undefined && outcome(settings[g.tool]) === g.outcome);
}
