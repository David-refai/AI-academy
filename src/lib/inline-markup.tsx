import { Fragment, type ReactNode } from 'react';

/**
 * Tiny, safe markup for short texts stored in data files (quiz, exercise, simulation):
 *   **bold**   →  <b>bold</b>
 *   `code`     →  <code>code</code>
 * Everything else is plain text, so data files can never inject HTML.
 */
export function renderInline(text: string): ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) return <b key={i}>{part.slice(2, -2)}</b>;
    if (part.startsWith('`') && part.endsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>;
    return <Fragment key={i}>{part}</Fragment>;
  });
}
