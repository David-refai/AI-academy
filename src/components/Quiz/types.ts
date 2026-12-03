import type { McqData } from '@/components/Mcq/types';

/** src/data/lessons/<id>/quiz.<lang>.json — an array of questions. */
export interface QuizQuestion extends McqData {
  /**
   * Id of the lesson section that explains this question, e.g. "idea". The quick review of later
   * lessons links there after a wrong answer (docs/LESSON_TEMPLATE.md). Checked at build time.
   */
  section: string;
}
