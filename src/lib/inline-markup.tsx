import { Fragment, type ReactNode } from 'react';

/**
 * Tiny, safe markup for short texts stored in data files (quiz, exercise, simulation):
 *   **bold**   →  <b>bold</b>
 *   `code`     →  <code>code</code>
 *   [[text|/lessons/2-3]]  →  a link to another lesson or unit (lessonJson makes these from [[2.3]],
 *                             src/lib/lesson-ref.ts); only site paths starting with "/" become links
 * Everything else is plain text, so data files can never inject HTML.
 */
export function renderInline(text: string): ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[\[[^\]|]+\|\/(?!\/)[^\]\s]*\]\])/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) return <b key={i}>{part.slice(2, -2)}</b>;
    if (part.startsWith('`') && part.endsWith('`')) return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith('[[') && part.endsWith(']]')) {
      const [label, href] = part.slice(2, -2).split('|');
      return (
        <a key={i} className="lesson-ref" href={href}>
          {label}
        </a>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}
