import { useEffect, useState } from 'react';
import { format, useTranslations, type Lang, type TranslationKey } from '@/i18n';
import { lessonState, useStore } from '@/lib/lesson-state';
import { progressStore, type LessonStep } from '@/lib/progress';

interface Props {
  lessonId: string;
  steps: LessonStep[];
  lang: Lang;
}

/**
 * The 4px strip under the lesson bar (docs/design-refs/navbars.png "ب"): one segment per
 * lesson part (simulation · predict · modify · exercise · quiz). Green = done, blue = the
 * part being read now, grey = not started. Updates live through ProgressStore.
 */
export default function LessonProgressBar({ lessonId, steps, lang }: Props) {
  const t = useTranslations(lang);
  const [done, setDone] = useState<LessonStep[]>([]);
  const section = useStore(lessonState, (s) => s.section);
  // The server does not know which section is on screen; the first browser render must match it
  // (no hydration warning), so the current section is shown only after mounting.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  useEffect(() => {
    const refresh = () => progressStore.getLesson(lessonId).then((p) => setDone(p.completedSteps));
    void refresh();
    return progressStore.subscribe((id) => {
      if (id === lessonId || id === '*') void refresh();
    });
  }, [lessonId]);

  const count = steps.filter((s) => done.includes(s)).length;
  return (
    <div
      className="lesson-strip"
      role="progressbar"
      aria-label={t('lesson.progressLabel')}
      aria-valuemin={0}
      aria-valuemax={steps.length}
      aria-valuenow={count}
      aria-valuetext={format(t('lesson.progress'), { done: count, total: steps.length })}
    >
      {steps.map((s) => {
        const state = done.includes(s) ? 'is-done' : mounted && s === section ? 'is-current' : '';
        return <i key={s} className={state} title={t(`step.${s}` as TranslationKey)} />;
      })}
    </div>
  );
}
