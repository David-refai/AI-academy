/** src/data/lessons/<id>/quiz.<lang>.json — an array of questions. Texts support **bold** and `code`. */
export interface QuizQuestion {
  question: string;
  options: Array<{
    text: string;
    /** Why this option is wrong (empty for the right one). */
    why?: string;
  }>;
  /** Index of the right option. */
  answer: number;
  /** Shown after answering, right or wrong. */
  explanation: string;
}
