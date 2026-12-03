/** src/data/lessons/<id>/predict.<lang>.json (the code itself is the lesson's code file, tiny_llm.py). */
export interface PredictText {
  /** e.g. "ماذا سيطبع هذا الكود برأيك؟" */
  question: string;
  /** `output` is compared with what the code really prints. */
  options: Array<{ text: string; output: string }>;
  /** Shown after running, right or wrong. Supports **bold** and `code`. */
  explanation: string;
}
