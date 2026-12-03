import type { Os } from '@/lib/os-tabs';

/** Text that is the same on every system, or one text per system. */
export type PerOs = string | Record<Os, string>;

/**
 * src/data/lessons/<id>/terminal-predict.<lang>.json: an array of these.
 * PRIMM Predict for commands that run on the learner's computer (not in the browser):
 * pick a prediction → run the command in your own terminal → compare with what you should see.
 * Texts support **bold** and `code`.
 */
export interface TerminalPredictItem {
  question: string;
  options: Array<{ text: string }>;
  /** Index of the right option */
  answer: number;
  /** The command(s) to type */
  command: PerOs;
  /** What the terminal prints */
  output: PerOs;
  /** Shown with the output, right or wrong */
  explanation: string;
}
