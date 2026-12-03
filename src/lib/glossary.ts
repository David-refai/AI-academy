import glossaryAr from '@/data/glossary.ar.json';

/**
 * The glossary (docs/LESSON_TEMPLATE.md): every technical term used in a written lesson,
 * with a short definition. It grows with each lesson. Arabic only for now (DESIGN.md).
 * Texts may use the same tiny markup as other data files: **bold** and `code`.
 */
export type GlossaryCategory = 'ai' | 'python' | 'tools';

export interface GlossaryTerm {
  id: string; // anchor on /glossary and the id used by <Term id="…">
  category: GlossaryCategory; // AI concepts, Python, tools (Terminal, Ollama, later venv, pip, Git)
  term: string; // as programmers write it ("Token", "`max()`")
  ar: string; // Arabic name, "" when the term is used as is
  def: string; // one or two sentences
  lesson: string; // first lesson that uses it ("1.1")
}

export const GLOSSARY_HREF = '/glossary';
export const glossaryCategories: GlossaryCategory[] = ['ai', 'python', 'tools'];

const terms = glossaryAr as GlossaryTerm[];

export function getGlossary(): GlossaryTerm[] {
  return terms;
}

/** One term; throws at build time so a misspelt <Term id> can never ship. */
export function getTerm(id: string): GlossaryTerm {
  const term = terms.find((t) => t.id === id);
  if (!term) throw new Error(`Term "${id}" is missing from src/data/glossary.ar.json`);
  return term;
}

/** "1.1" → /lessons/1-1 (Arabic) */
export function termLessonHref(term: GlossaryTerm): string {
  return `/lessons/${term.lesson.replace('.', '-')}`;
}

/** **bold** and `code` → HTML, everything else escaped (for set:html in .astro files). */
export function inlineHtml(text: string): string {
  const escaped = text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  return escaped
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/`([^`]+)`/g, '<code>$1</code>');
}
