import { useEffect, useState } from 'react';
import { useTranslations, type Lang } from '@/i18n';
import { progressStore } from '@/lib/progress';

interface Props {
  lessonId: string;
  lang: Lang;
}

/**
 * «ظهرت ✓ في كل السطور»: the learner ran check_setup.py on their own computer and says it passed.
 * Completes the lesson's "setup" step (the check cannot run in the browser).
 */
export default function SetupDone({ lessonId, lang }: Props) {
  const t = useTranslations(lang);
  const [done, setDone] = useState(false);

  useEffect(() => {
    void progressStore.getLesson(lessonId).then((p) => setDone(p.completedSteps.includes('setup')));
  }, [lessonId]);

  return done ? (
    <p className="mt-3 mb-0 font-semibold text-success" role="status">
      {t('setup.saved')}
    </p>
  ) : (
    <button
      type="button"
      className="btn mt-3"
      onClick={() => {
        void progressStore.completeStep(lessonId, 'setup');
        setDone(true);
      }}
    >
      {t('setup.done')}
    </button>
  );
}
