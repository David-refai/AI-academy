import type { McqData } from '@/components/Mcq/types';

/**
 * src/data/lessons/<id>/context-reach.<lang>.json (lesson 1.3): what reaches a new chat.
 * Where a piece of information is kept decides whether a later chat gets it (src/lib/context-reach.ts):
 *   instructions = project instructions, files = project files   → every chat in the project, always
 *   chat = said or attached in one chat of the project            → maybe (memory, chat search), not guaranteed
 *   temporary = a temporary chat (outside projects)                → never
 */
export type Place = 'instructions' | 'files' | 'chat' | 'temporary';
/** A new chat in the same project, or a new chat outside it */
export type Target = 'project' | 'outside';
export type Reach = 'always' | 'maybe' | 'never';

export interface ReachItem {
  id: string;
  text: string;
  /** A file cannot be pasted into the instructions, a sentence is not a file */
  kind: 'text' | 'file';
}

export interface ContextReachData {
  /** Predict: the project as it is, then guess every cell of the grid */
  predict: {
    scene: string;
    items: Array<{ item: string; place: Place }>;
    /** Shown with the answers: why, and how the two tools differ */
    note: string;
  };
  investigate: McqData[];
  items: ReachItem[];
  modify: {
    instruction: string;
    /** Every item starts here */
    start: Place;
    goals: Array<{ label: string; item: string; target: Target; reach: Reach }>;
    reflection: McqData;
    /** The placement the lesson has in mind (build check 13: it meets every goal) */
    solution: Record<string, Place>;
  };
}
