import type { ContextBuilderData, ContextLine, ContextGoal } from '@/components/ContextBuilder/types';

/**
 * The prompt and the reply for a set of cards (lesson 1.2). Used by the «توقّع» and «عدّل» parts,
 * and by the build to check the simulation, so all three show the same texts.
 */

/** The prompt: the weak request, then the chosen cards in the data's order. */
export function composePrompt(data: ContextBuilderData, cardIds: string[]): ContextLine[] {
  return [
    { kind: null, text: data.request },
    ...data.cards.filter((c) => cardIds.includes(c.id)).map((c) => ({ kind: c.kind, text: c.text })),
  ];
}

/** The reply: per paragraph, the first variant whose cards are all chosen. Its color is its last card's kind. */
export function composeReply(data: ContextBuilderData, cardIds: string[]): ContextLine[] {
  const lines: ContextLine[] = [];
  for (const segment of data.reply) {
    const variant = segment.variants.find((v) => (v.when ?? []).every((id) => cardIds.includes(id)));
    if (!variant || !variant.text) continue;
    const last = variant.when?.at(-1);
    lines.push({ kind: data.cards.find((c) => c.id === last)?.kind ?? null, text: variant.text });
  }
  return lines;
}

/** Words, as a reader counts them (markup and line breaks are spaces). */
export const wordCount = (text: string) => text.replace(/[*`]/g, ' ').split(/\s+/).filter(Boolean).length;

export const replyText = (lines: ContextLine[]) => lines.map((l) => l.text).join('\n');

/** Whether the reply meets each goal of «عدّل». */
export function goalsMet(goals: ContextGoal[], lines: ContextLine[]): boolean[] {
  const text = replyText(lines);
  return goals.map(
    (g) => (g.contains ?? []).every((w) => text.includes(w)) && (g.maxWords === undefined || wordCount(text) <= g.maxWords),
  );
}
