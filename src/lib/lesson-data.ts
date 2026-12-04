import type { Lang } from '@/i18n';
import { resolveJsonRefs } from '@/lib/lesson-ref';

/**
 * Lesson data files live in src/data/lessons/<id>/ (docs/TECH.md):
 *   <name>.py (the lesson's one code file, e.g. tiny_llm.py), exercise.py, tests.py,
 *   modify-check.py                                     → shared by all languages
 *   quiz.ar.json, simulation.ar.json, exercise.ar.json → one per language
 * The one code file runs through the whole lesson (LESSON_TEMPLATE.md): Predict, Investigate
 * and Modify show it as is, and exercise.py is the same file with blanks (____).
 * Used at build time only (from .astro files).
 */
const pythonFiles = import.meta.glob<string>('/src/data/lessons/*/*.py', {
  query: '?raw',
  import: 'default',
  eager: true,
});
const jsonFiles = import.meta.glob<unknown>('/src/data/lessons/*/*.json', {
  import: 'default',
  eager: true,
});

/** Raw text of a Python file, e.g. lessonCode("2-1", "example.py"). */
export function lessonCode(id: string, file: string): string {
  const code = pythonFiles[`/src/data/lessons/${id}/${file}`];
  if (code === undefined) throw new Error(`Missing lesson file: src/data/lessons/${id}/${file}`);
  return code;
}

/** Text data for one language, falling back to Arabic: lessonJson("2-1", "quiz", "en"). */
export function lessonJson<T>(id: string, name: string, lang: Lang): T {
  const data =
    jsonFiles[`/src/data/lessons/${id}/${name}.${lang}.json`] ??
    jsonFiles[`/src/data/lessons/${id}/${name}.ar.json`];
  if (data === undefined) throw new Error(`Missing lesson file: src/data/lessons/${id}/${name}.ar.json`);
  return withRefs(data, lang) as T;
}

/** A copy of the data with every [[2.3]] / [[unit:3]] reference resolved (src/lib/lesson-ref.ts). */
function withRefs(value: unknown, lang: Lang): unknown {
  if (typeof value === 'string') return value.includes('[[') ? resolveJsonRefs(value, lang) : value;
  if (Array.isArray(value)) return value.map((v) => withRefs(v, lang));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, withRefs(v, lang)]));
  return value;
}

/** Every JSON file of a lesson as written, references not resolved (for build check 12). */
export function rawLessonJson(id: string): Array<{ file: string; data: unknown }> {
  const prefix = `/src/data/lessons/${id}/`;
  return Object.entries(jsonFiles)
    .filter(([p]) => p.startsWith(prefix))
    .map(([p, data]) => ({ file: p.slice(prefix.length), data }));
}

/** "2-1" (folder / URL form) → "2.1" (frontmatter id, used by ProgressStore). */
export const toLessonId = (id: string) => id.replace('-', '.');

/** Files with a fixed role; any other .py file in the folder is the lesson's code file. */
const ROLE_FILES = ['exercise.py', 'tests.py', 'modify-check.py', 'check_setup.py'];

/** Name of the lesson's one code file ("tiny_llm.py"), or null if the lesson has no code. */
export function lessonCodeFile(id: string): string | null {
  const prefix = `/src/data/lessons/${id}/`;
  const files = Object.keys(pythonFiles)
    .filter((p) => p.startsWith(prefix))
    .map((p) => p.slice(prefix.length))
    .filter((f) => !ROLE_FILES.includes(f));
  if (files.length > 1) throw new Error(`src/data/lessons/${id}/ has more than one code file: ${files.join(', ')}`);
  return files[0] ?? null;
}

/** The lesson's code file and its text; throws if there is none. */
export function lessonMainCode(id: string): { filename: string; code: string } {
  const filename = lessonCodeFile(id);
  if (!filename) throw new Error(`src/data/lessons/${id}/ has no code file`);
  return { filename, code: lessonCode(id, filename) };
}

/**
 * A short fingerprint of a starting code (FNV-1a). Saved drafts carry it, so a draft from an
 * older version of an exercise is ignored instead of hiding the new one.
 */
export function codeVersion(code: string): string {
  let h = 2166136261;
  for (const c of code) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(36);
}

/** Does src/data/lessons/<id>/<file> exist? e.g. hasLessonFile("2-1", "exercise.py") */
export function hasLessonFile(id: string, file: string): boolean {
  const path = `/src/data/lessons/${id}/${file}`;
  return path in pythonFiles || path in jsonFiles;
}
