import type { McqData } from '@/components/Mcq/types';

/**
 * src/data/lessons/<id>/modify.<lang>.json
 * The code is the lesson's code file (tiny_llm.py); modify-check.py prints "__R__<name>:<1|0>,...".
 */
export interface ModifyText {
  /** Precise instruction: line number, what to change, to what. Supports **bold** and `code`. */
  instruction: string;
  /** Check name → what is still missing. */
  checks: Record<string, string>;
  /** "What changed, and why?" — asked after the change is correct. */
  reflection: McqData;
}
