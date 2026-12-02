/** One multiple-choice question (quiz, investigate, modify). Texts support **bold** and `code`. */
export interface McqData {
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
