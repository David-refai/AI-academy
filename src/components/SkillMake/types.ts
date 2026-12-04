import type { ContextKind } from '@/components/ContextBuilder/types';

/**
 * src/data/lessons/<id>/skill-make.<lang>.json (lesson 1.5, «اصنع»): the learner writes a SKILL.md.
 * The browser checks what can be checked (frontmatter, name, description length: src/lib/skill-md.ts),
 * the learner ticks the five elements in the body, downloads the folder as a ZIP, tries it in a real
 * tool, then compares it with a sample.
 */
export interface SkillMakeData {
  instruction: string;
  /** The Skill folder's name; `name` in the frontmatter must equal it */
  folder: string;
  /** What the editor starts with (build check 17: it does not pass the checks yet) */
  template: string;
  /** One line per element of a good prompt, now the sections of the Skill */
  checklist: Array<{ kind: Exclude<ContextKind, 'noise'>; text: string }>;
  /** A line under the checklist */
  askFirst: string;
  /** Where and how to try it */
  tryIt: string;
  /** Shown after «جرّبته» (build check 17: it passes every check) */
  sample: { skill: string; note: string };
}

/** What is saved as the draft (ProgressStore.saveDraft), as JSON. */
export interface SkillMakeDraft {
  text: string;
  checked: string[];
  tried: boolean;
}
