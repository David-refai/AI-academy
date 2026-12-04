import type { McqData } from '@/components/Mcq/types';

/** The five elements of a good prompt (lesson 1.2), and a card that has nothing to do with the task. */
export type ContextKind = 'task' | 'background' | 'criteria' | 'format' | 'example' | 'noise';

/** A piece the learner can add to the prompt. */
export interface ContextCard {
  id: string;
  kind: ContextKind;
  text: string;
  /**
   * Words only this card can bring into the reply (e.g. a skill from the CV). The build checks
   * that the reply holds them with the card, and never without it (the model does not invent).
   */
  facts?: string[];
}

/** One version of a reply part, used when every card in `when` is in the prompt. */
export interface ReplyVariant {
  when?: string[];
  /** Empty text hides the part (e.g. the long paragraphs once the format card asks for 150 words). */
  text: string;
}

/** A paragraph of the reply: the first variant whose cards are all present; none → no paragraph. */
export interface ReplySegment {
  variants: ReplyVariant[];
}

/** What «عدّل» asks of the reply, checked on its text. */
export interface ContextGoal {
  label: string;
  contains?: string[];
  maxWords?: number;
}

/**
 * src/data/lessons/<id>/context-builder.<lang>.json (lesson 1.2): a prompt, cards that add context
 * to it, and a reply written in advance from parts. The replies are examples, not a model: the
 * lesson says so beside the reply, and the build checks they tell one story (lesson-checks.ts, 11).
 */
export interface ContextBuilderData {
  /** The weak prompt, e.g. «اكتب لي رسالة تقديم لوظيفة.» */
  request: string;
  cards: ContextCard[];
  reply: ReplySegment[];
  /** Shown beside every reply: «هذا رد نموذجي…» */
  note: string;
  predict: McqData;
  investigate: McqData[];
  modify: {
    instruction: string;
    goals: ContextGoal[];
    /** The fewest cards that meet every goal (for the build check; never shown) */
    need: string[];
    reflection: McqData;
  };
}

/** One line of the prompt or the reply, with the element it came from (null = the weak prompt). */
export interface ContextLine {
  kind: ContextKind | null;
  text: string;
}
