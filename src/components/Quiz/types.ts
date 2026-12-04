import type { McqData } from '@/components/Mcq/types';

/** src/data/lessons/<id>/quiz.<lang>.json — an array of questions. */
export interface QuizQuestion extends McqData {
  /**
   * Id of the lesson section that explains this question, e.g. "idea". The quick review of later
   * lessons links there after a wrong answer (docs/LESSON_TEMPLATE.md). Checked at build time.
   */
  section: string;
  /**
   * Keep the options in the data order. Options are shuffled on every page load, so the learner
   * cannot answer from an option's place; only a question that needs its order (e.g. «كل ما سبق»)
   * sets this.
   */
  fixedOrder?: boolean;
}
