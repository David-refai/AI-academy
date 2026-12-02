import { getCollection, type CollectionEntry } from 'astro:content';
import type { Lang } from '@/i18n';

export type Lesson = CollectionEntry<'lessons'>;

/** "1.1" → 1001, so lessons sort by level, then by number (1.2 before 1.10). */
const order = (lesson: Lesson) => {
  const [level, n] = lesson.data.id.split('.').map(Number);
  return level * 1000 + n;
};

/** All lessons of one language, in curriculum order. */
export async function getLessons(lang: Lang): Promise<Lesson[]> {
  const lessons = await getCollection('lessons', (e) => e.id.startsWith(`${lang}/`));
  return lessons.sort((a, b) => order(a) - order(b));
}

/** URL of a lesson page: /lessons/1-1 (Arabic) or /en/lessons/1-1. */
export function lessonHref(lesson: Lesson, lang: Lang): string {
  const slug = lesson.data.id.replace('.', '-');
  return lang === 'ar' ? `/lessons/${slug}` : `/${lang}/lessons/${slug}`;
}
