/**
 * src/data/lessons/<id>/classify.<lang>.json (lesson 1.1): PRIMM on concepts instead of code.
 * Predict: which kind is each situation? Modify: a situation changes a little; is it another kind now?
 * Texts support **bold** and `code`.
 */
export interface ClassifyType {
  /** e.g. "agent" */
  id: string;
  /** e.g. "Agent" */
  label: string;
}

export interface ClassifyCase {
  situation: string;
  /** A `types[].id` */
  answer: string;
  /** Who decides the next step here (shown after answering) */
  decider: string;
  /** Shown after answering, right or wrong */
  explanation: string;
  /** Why a wrong type is wrong, by type id */
  why?: Record<string, string>;
}

export interface ClassifyItem extends ClassifyCase {
  /** Referenced by twists, e.g. "morning" */
  id: string;
}

export interface ClassifyTwist extends ClassifyCase {
  /** The item it changes (its `id`); the build checks the kind really changes */
  of: string;
}

export interface ClassifyData {
  types: ClassifyType[];
  items: ClassifyItem[];
  twists: ClassifyTwist[];
}
