import type { Lang } from '@/i18n';
import type { LessonStep } from '@/lib/progress';
import { getLessons, lessonHref, lessonSteps } from '@/lib/lessons';
import unitsAr from '@/data/units.ar.json';
import unitsEn from '@/data/units.en.json';

/**
 * The curriculum's units (docs/CURRICULUM.md "levels") for the home page.
 * src/data/units.<lang>.json describes every unit; lessons that are written come from
 * the lessons collection, the rest show as "coming soon". Units without a lesson list
 * (3–6 today) are shown folded: title, outcome, project. Each unit's project is its
 * JobAgent stage (docs/PROJECT_TEMPLATE.md); the last unit's is the final project. Used at build time only.
 */
interface UnitFile {
  level: number;
  title: string;
  outcome: string;
  optional?: boolean;
  lessons?: Array<{ id: string; title: string; required?: boolean }>;
  project: string;
  finalProject?: boolean;
}

export interface HomeLesson {
  id: string; // "1.1"
  title: string;
  /** null = not written yet ("coming soon") */
  href: string | null;
  minutes: number | null;
  /** Required even though its unit is optional (lesson 0.0) */
  required: boolean;
  /** Parts that count towards progress (empty for lessons not written yet) */
  steps: LessonStep[];
}

export interface HomeUnit {
  level: number;
  title: string;
  outcome: string;
  optional: boolean;
  project: string;
  finalProject: boolean;
  /** null = folded unit (no lesson cards yet) */
  lessons: HomeLesson[] | null;
}

const files: Record<Lang, UnitFile[]> = { ar: unitsAr, en: unitsEn };

export async function getUnits(lang: Lang): Promise<HomeUnit[]> {
  const written = new Map((await getLessons(lang)).map((l) => [l.data.id, l]));
  const listed = new Set(files[lang].flatMap((u) => u.lessons?.map((l) => l.id) ?? []));
  for (const id of written.keys()) {
    if (!listed.has(id)) throw new Error(`Lesson ${id} is missing from src/data/units.${lang}.json`);
  }

  return files[lang].map((unit) => ({
    level: unit.level,
    title: unit.title,
    outcome: unit.outcome,
    optional: unit.optional ?? false,
    project: unit.project,
    finalProject: unit.finalProject ?? false,
    lessons:
      unit.lessons?.map(({ id, title, required = false }) => {
        const lesson = written.get(id);
        return lesson
          ? {
              id,
              title: lesson.data.title,
              href: lessonHref(lesson, lang),
              minutes: lesson.data.duration_min,
              steps: lessonSteps(lesson, lang),
              required,
            }
          : { id, title, href: null, minutes: null, steps: [], required };
      }) ?? null,
  }));
}
