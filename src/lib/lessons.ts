import { getCollection, type CollectionEntry } from 'astro:content';
import type { Lang } from '@/i18n';
import { hasLessonFile } from '@/lib/lesson-data';
import type { LessonStep } from '@/lib/progress';

export type Lesson = CollectionEntry<'lessons'>;

/** "2.1" → 2001, so lessons sort by level, then by number (2.2 before 2.10). */
const order = (lesson: Lesson) => {
  const [level, n] = lesson.data.id.split('.').map(Number);
  return level * 1000 + n;
};

/** All lessons of one language, in curriculum order. */
export async function getLessons(lang: Lang): Promise<Lesson[]> {
  const lessons = await getCollection('lessons', (e) => e.id.startsWith(`${lang}/`));
  return lessons.sort((a, b) => order(a) - order(b));
}

/** URL of a lesson page: /lessons/2-1 (Arabic) or /en/lessons/2-1. */
export function lessonHref(lesson: Lesson, lang: Lang): string {
  const slug = lesson.data.id.replace('.', '-');
  return lang === 'ar' ? `/lessons/${slug}` : `/${lang}/lessons/${slug}`;
}

/**
 * The parts of a lesson that count towards its progress (the dots in the top bar,
 * and "started ◐ 3/5" on the home page). A part counts if the lesson has its data file.
 */
export function lessonSteps(lesson: Lesson, lang: Lang): LessonStep[] {
  const dataId = lesson.data.id.replace('.', '-'); // "2-1"
  const steps: LessonStep[] = [];
  if (lesson.data.has_simulation) steps.push('simulation');
  // The agent playground (1.0) and the concept cards (1.1) have a Predict part and a Modify part in one file.
  const agent = hasLessonFile(dataId, `agent-playground.${lang}.json`) || hasLessonFile(dataId, `classify.${lang}.json`);
  if (agent || hasLessonFile(dataId, `predict.${lang}.json`) || hasLessonFile(dataId, `terminal-predict.${lang}.json`)) steps.push('predict');
  if (agent || hasLessonFile(dataId, `modify.${lang}.json`)) steps.push('modify');
  if (hasLessonFile(dataId, 'exercise.py')) steps.push('exercise');
  if (hasLessonFile(dataId, 'check_setup.py')) steps.push('setup');
  if (hasLessonFile(dataId, `quiz.${lang}.json`)) steps.push('quiz');
  return steps;
}
