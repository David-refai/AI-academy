import { useEffect, useState } from 'react';
import { useTranslations, type Lang } from '@/i18n';
import { progressStore, type LessonStep } from '@/lib/progress';

interface Props {
  lessonId: string;
  steps: LessonStep[];
  next: { href: string; label: string } | null;
  lang: Lang;
}

/**
 * Next-lesson card with the "I finished the lesson" button.
 * If something is not done yet, the button scrolls to it (sections have ids = step names).
 */
export default function LessonFinishIsland({ lessonId, steps, next, lang }: Props) {
  const t = useTranslations(lang);
  const [missing, setMissing] = useState<LessonStep[]>(steps);

  useEffect(() => {
    const refresh = () =>
      progressStore.getLesson(lessonId).then((p) => setMissing(steps.filter((s) => !p.completedSteps.includes(s))));
    void refresh();
    return progressStore.subscribe((id) => {
      if (id === lessonId || id === '*') void refresh();
    });
  }, [lessonId, steps]);

  const finish = () => {
    if (missing.length) document.getElementById(missing[0])?.scrollIntoView();
  };

  return (
    <div className="card mt-7 flex flex-wrap items-center justify-between gap-4 px-6.5 py-5.5">
      <div>
        <div className="text-sm text-sub">{t('lesson.next')}</div>
        {next ? (
          <a href={next.href} className="text-xl font-bold text-ink no-underline hover:text-accent">
            {next.label}
          </a>
        ) : (
          <b className="text-xl">{t('lesson.nextSoon')}</b>
        )}
      </div>
      <button type="button" className="btn" onClick={finish}>
        {missing.length ? t('lesson.finish') : t('lesson.finished')}
      </button>
    </div>
  );
}
