import renames from '@/data/lesson-renames.json';

/**
 * Lessons that changed number (docs/CURRICULUM.md draft 6: 1.1 → 2.1, 1.2 → 2.2).
 * One table, src/data/lesson-renames.json, drives everything that has to follow a renumbering:
 *  - `lessons`: old id → new id. ProgressStore moves saved progress, drafts and notes once
 *    (the `migration` name is remembered, so a later lesson with an old number is never touched).
 *  - `redirect`: old ids whose page /lessons/<old> still sends the learner to the new one.
 *    The build stops when one of them is a real lesson again (lesson-checks.ts checkRenames).
 *  - `drafts`: a draft whose starting code also changed: if it was saved for the old code
 *    (`from`), the same text edit is made in the learner's code and it is tagged `to`.
 */
export interface DraftRename {
  /** New draft id, e.g. "2-2-modify" */
  draft: string;
  /** Lesson folder and file whose fingerprint is `to`, e.g. "2-2", "tiny_llm.py" */
  lesson: string;
  file: string;
  /** codeVersion of the starting code before and after */
  from: string;
  to: string;
  /** [old text, new text] changed in the starting code */
  replace: [string, string];
}

export interface Renames {
  migration: string;
  lessons: Record<string, string>;
  redirect: string[];
  drafts: DraftRename[];
}

export const lessonRenames = renames as unknown as Renames;

/** "1.1" → "1-1" (URL, folder and draft form) */
export const toDataId = (lessonId: string) => lessonId.replace('.', '-');
