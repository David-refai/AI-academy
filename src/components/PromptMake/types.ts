import type { ContextKind } from '@/components/ContextBuilder/types';

/**
 * src/data/lessons/<id>/prompt-make.<lang>.json (lesson 1.2, «اصنع»): the learner writes a prompt
 * for a real task of theirs. A free text cannot be graded automatically, so the learner ticks the
 * five elements, tries it in a real tool, then compares it with a sample prompt for the same task.
 */
export interface PromptMakeData {
  instruction: string;
  /** One line per element of a good prompt, in order */
  checklist: Array<{ kind: Exclude<ContextKind, 'noise'>; text: string }>;
  /** «اسألني قبل أن تبدأ» */
  askFirst: string;
  /** Where and how to try it */
  tryIt: string;
  /** Shown after «جرّبته» */
  sample: { prompt: string; note: string };
}

/** What is saved as the draft (ProgressStore.saveDraft), as JSON. */
export interface PromptMakeDraft {
  text: string;
  checked: string[];
  tried: boolean;
}
