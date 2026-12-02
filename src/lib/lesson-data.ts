import type { Lang } from '@/i18n';

/**
 * Lesson data files live in src/data/lessons/<id>/ (docs/TECH.md):
 *   example.py, exercise.py, solution.py, tests.py   → shared by all languages
 *   quiz.ar.json, simulation.ar.json, exercise.ar.json → one per language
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

/** Raw text of a Python file, e.g. lessonCode("1-1", "example.py"). */
export function lessonCode(id: string, file: string): string {
  const code = pythonFiles[`/src/data/lessons/${id}/${file}`];
  if (code === undefined) throw new Error(`Missing lesson file: src/data/lessons/${id}/${file}`);
  return code;
}

/** Text data for one language, falling back to Arabic: lessonJson("1-1", "quiz", "en"). */
export function lessonJson<T>(id: string, name: string, lang: Lang): T {
  const data =
    jsonFiles[`/src/data/lessons/${id}/${name}.${lang}.json`] ??
    jsonFiles[`/src/data/lessons/${id}/${name}.ar.json`];
  if (data === undefined) throw new Error(`Missing lesson file: src/data/lessons/${id}/${name}.ar.json`);
  return data as T;
}

/** "1-1" (folder / URL form) → "1.1" (frontmatter id, used by ProgressStore). */
export const toLessonId = (id: string) => id.replace('-', '.');

/** Does src/data/lessons/<id>/<file> exist? e.g. hasLessonFile("1-1", "exercise.py") */
export function hasLessonFile(id: string, file: string): boolean {
  const path = `/src/data/lessons/${id}/${file}`;
  return path in pythonFiles || path in jsonFiles;
}
