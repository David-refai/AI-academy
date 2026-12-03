import type { McqData } from '@/components/Mcq/types';

/** src/data/lessons/<id>/investigate.<lang>.json — 2–3 questions, each about specific lines of the lesson's code file (tiny_llm.py). */
export type InvestigateQuestion = McqData & {
  /** 1-based lines to highlight in the code, e.g. [6] */
  lines: number[];
};
