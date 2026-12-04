import { format, useTranslations, type Lang } from '@/i18n';
import unitsAr from '@/data/units.ar.json';
import unitsEn from '@/data/units.en.json';

/**
 * A reference from one lesson to another lesson or unit (docs/LESSON_TEMPLATE.md):
 *   MDX:   <LessonRef id="2.3" />   <LessonRef unit="3" />
 *   JSON:  [[2.3]]                  [[unit:3]]
 * It reads «الدرس 2.3» / «الوحدة 3». A lesson that is written becomes a link to its page; one that
 * is not written yet stays plain text, so a reference never leads to a missing page. A unit links to
 * its block on the home page. An id that is not in the curriculum stops the build: the lessons of
 * src/data/units.<lang>.json, plus the lesson tables of docs/CURRICULUM.md for units that list no
 * lessons there yet (4–7 today). Used at build time only.
 */
export type RefTarget = { lesson: string } | { unit: string };

const units: Record<Lang, Array<{ level: number; lessons?: Array<{ id: string }> }>> = { ar: unitsAr, en: unitsEn };

/** Lesson ids in the tables of docs/CURRICULUM.md: rows that start with "| 6.3 |". */
const curriculumDoc = Object.values(import.meta.glob<string>('/docs/CURRICULUM.md', { query: '?raw', import: 'default', eager: true }))[0] ?? '';
const plannedIds = new Set([...curriculumDoc.matchAll(/^\|\s*(\d+\.\d+)\s*\|/gm)].map((m) => m[1]));

/** Written lessons, by file name (src/content/lessons/<lang>/level-N/lesson-2-3.mdx → "ar:2.3"), with their text. */
const written = new Map(
  Object.entries(import.meta.glob<string>('/src/content/lessons/*/*/*.mdx', { query: '?raw', import: 'default', eager: true })).map(([p, text]) => {
    const m = /\/lessons\/(\w+)\/[^/]+\/lesson-(\d+)-(\d+)\.mdx$/.exec(p);
    return [m ? `${m[1]}:${m[2]}.${m[3]}` : p, text];
  }),
);

const prefix = (lang: Lang) => (lang === 'ar' ? '' : `/${lang}`);

/** The text and, when there is a page to go to, the link of a reference. Throws for an unknown id. */
export function resolveRef(target: RefTarget, lang: Lang, section?: string): { text: string; href: string | null } {
  const t = useTranslations(lang);
  if ('unit' in target) {
    const n = Number(target.unit);
    if (!units[lang].some((u) => u.level === n)) throw new Error(`Reference to unit ${target.unit}, which is not in src/data/units.${lang}.json`);
    return { text: format(t('ref.unit'), { n }), href: `${prefix(lang)}/#unit-${n}` };
  }
  const id = target.lesson;
  if (!units[lang].some((u) => u.lessons?.some((l) => l.id === id)) && !plannedIds.has(id))
    throw new Error(`Reference to lesson ${id}, which is not in src/data/units.${lang}.json or docs/CURRICULUM.md`);
  const page = written.get(`${lang}:${id}`);
  if (section && page !== undefined && !page.includes(`id="${section}"`))
    throw new Error(`Reference to section "${section}" of lesson ${id}, which has no such section`);
  const href = page !== undefined ? `${prefix(lang)}/lessons/${id.replace('.', '-')}${section ? `#${section}` : ''}` : null;
  return { text: format(t('ref.lesson'), { id }), href };
}

/** [[2.3]] or [[unit:3]] inside a JSON text. */
const JSON_REF = /\[\[(?:unit:(\d+)|(\d+\.\d+))\]\]/g;

/**
 * Turns every [[…]] reference in a JSON text into what renderInline shows: [[text|href]] for a
 * link, or the plain text. Applied by lessonJson to every string of a lesson's data.
 */
export function resolveJsonRefs(text: string, lang: Lang): string {
  return text.replace(JSON_REF, (_, unit: string | undefined, lesson: string | undefined) => {
    const { text: label, href } = resolveRef(unit ? { unit } : { lesson: lesson! }, lang);
    return href ? `[[${label}|${href}]]` : label;
  });
}

/**
 * «الدرس 2.3», «الوحدة 3», «في 1.4» or "lesson 2.3" written by hand instead of a reference (build
 * check 12). Matches in prose only: the caller removes comments and code first.
 */
export const HAND_REF =
  /(?:الدرس|الدروس|درس|[Ll]esson)\s+\d+\.\d+|(?:الوحدة|[Uu]nit)\s+\d+(?![\p{N}.])|(?<![\p{L}\p{N}.])في\s+\d+\.\d+(?![\p{N}.])/u;
