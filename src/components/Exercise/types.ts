/**
 * src/data/lessons/<id>/exercise.<lang>.json
 *
 * tests.py must print one line:  __R__<name>:<1|0>,<name>:<1|0>,...
 * and every <name> needs a message in `tests` explaining what is expected.
 */
export interface ExerciseText {
  /** Shown on request. Supports **bold** and `code`. */
  hint: string;
  /** Extra sentence after "all tests passed". */
  successNote?: string;
  /** Test name → what the learner should fix, e.g. "like": "After `like` ..." */
  tests: Record<string, string>;
}
