import type { QuizQuestion } from '@/components/Quiz/types';

/** A shuffled copy (Fisher–Yates). Browser only: the server must render the data order. */
export function shuffle<T>(list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * The same question with its options in a new order (docs/LESSON_TEMPLATE.md «اختبار قصير»).
 * `answer` follows the right option itself, not its old place, so it stays right after the shuffle.
 * A question with `fixedOrder: true` (e.g. «كل ما سبق») keeps its order.
 */
export function shuffleOptions(q: QuizQuestion): QuizQuestion {
  if (q.fixedOrder) return q;
  const right = q.options[q.answer];
  const options = shuffle(q.options);
  return { ...q, options, answer: options.indexOf(right) };
}
