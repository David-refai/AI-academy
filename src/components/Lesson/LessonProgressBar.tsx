import { useEffect, useState } from 'react';
import { format, useTranslations, type Lang } from '@/i18n';
import { progressStore, type LessonStep } from '@/lib/progress';

interface Props {
  lessonId: string;
  steps: LessonStep[];
  lang: Lang;
}

/** "1 of 3" and a thin bar in the sticky header. Updates live through ProgressStore. */
export default function LessonProgressBar({ lessonId, steps, lang }: Props) {
  const t = useTranslations(lang);
  const [done, setDone] = useState(0);

  useEffect(() => {
    const refresh = () =>
      progressStore.getLesson(lessonId).then((p) => setDone(steps.filter((s) => p.completedSteps.includes(s)).length));
    void refresh();
    return progressStore.subscribe((id) => {
      if (id === lessonId || id === '*') void refresh();
    });
  }, [lessonId, steps]);

  const total = steps.length;
  return (
    <>
      <span className="text-sub">{format(t('lesson.progress'), { done, total })}</span>
      <div
        className="h-1.5 w-[70px] overflow-hidden rounded-[3px] bg-line sm:w-[120px]"
        role="progressbar"
        aria-label={t('lesson.progressLabel')}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
      >
        <i className="block h-full bg-accent transition-[width] duration-600" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
      </div>
    </>
  );
}
