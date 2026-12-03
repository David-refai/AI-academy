import { useEffect, useState } from 'react';
import { format, useTranslations, type Lang } from '@/i18n';
import { progressStore, type LessonStep } from '@/lib/progress';

interface Props {
  lessonId: string;
  steps: LessonStep[];
  lang: Lang;
}

/** "●●●○○ 3/5" in the top bar: one dot per lesson step. Updates live through ProgressStore. */
export default function LessonProgressBar({ lessonId, steps, lang }: Props) {
  const t = useTranslations(lang);
  const [done, setDone] = useState<LessonStep[]>([]);

  useEffect(() => {
    const refresh = () => progressStore.getLesson(lessonId).then((p) => setDone(p.completedSteps));
    void refresh();
    return progressStore.subscribe((id) => {
      if (id === lessonId || id === '*') void refresh();
    });
  }, [lessonId]);

  const count = steps.filter((s) => done.includes(s)).length;
  const total = steps.length;
  return (
    <div
      className="flex items-center gap-2 text-[13px] text-sub"
      role="progressbar"
      aria-label={t('lesson.progressLabel')}
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={count}
      aria-valuetext={format(t('lesson.progress'), { done: count, total })}
    >
      <span className="flex gap-1.5" aria-hidden="true">
        {steps.map((s) => (
          <i
            key={s}
            className={`block size-[9px] rounded-full transition-colors ${done.includes(s) ? 'bg-accent' : 'bg-line'}`}
          />
        ))}
      </span>
      <span dir="ltr" className="font-medium text-ink tabular-nums">{format(t('lesson.progressShort'), { done: count, total })}</span>
    </div>
  );
}
