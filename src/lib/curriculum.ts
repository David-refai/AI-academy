import type { Lang } from '@/i18n';
import unitsAr from '@/data/units.ar.json';
import unitsEn from '@/data/units.en.json';

/**
 * The curriculum order of the lessons that units.<lang>.json lists (docs/CURRICULUM.md):
 * unit by unit, then lesson by lesson inside each unit. This is the order the learner walks,
 * so it decides what counts as "an earlier lesson" (the quick review only asks about those).
 */
const units: Record<Lang, Array<{ lessons?: Array<{ id: string }> }>> = { ar: unitsAr, en: unitsEn };

export function curriculumOrder(lang: Lang): string[] {
  return units[lang].flatMap((u) => u.lessons?.map((l) => l.id) ?? []);
}

/** Position of a lesson in the curriculum, or -1 if units.<lang>.json does not list it. */
export const curriculumIndex = (id: string, lang: Lang) => curriculumOrder(lang).indexOf(id);

/** True if lesson `a` comes before lesson `b` in the curriculum. */
export function comesBefore(a: string, b: string, lang: Lang): boolean {
  const ia = curriculumIndex(a, lang);
  const ib = curriculumIndex(b, lang);
  return ia !== -1 && ib !== -1 && ia < ib;
}
