import type { McqData } from '@/components/Mcq/types';

/**
 * src/data/lessons/<id>/exercise.<lang>.json
 *
 * The help follows the task (LESSON_TEMPLATE.md): an exercise with a blank (____) in
 * exercise.py needs `choices` («اختر الصحيح»); one without blanks gets «رتّب السطور».
 *
 * tests.py must print one line:  __R__<name>:<1|0>,<name>:<1|0>,...
 * and every <name> needs a message in `tests` explaining what is expected.
 */
export interface ExerciseText {
  /** Shown on request: names a specific earlier stage and question. Supports **bold** and `code`. */
  hint: string;
  /**
   * «اختر الصحيح» for a one-blank exercise: 3 options written as `code`. The right one is put
   * into the blank; each wrong one explains in `why` what it would do.
   */
  choices?: McqData;
  /** Extra sentence after "all tests passed". */
  successNote?: string;
  /** Test name → what the learner should fix, e.g. "like": "After `like` ..." */
  tests: Record<string, string>;
}
