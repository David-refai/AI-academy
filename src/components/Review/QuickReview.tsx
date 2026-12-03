import { useEffect, useState } from 'react';
import McqQuestion from '@/components/Mcq/McqQuestion';
import type { QuizQuestion } from '@/components/Quiz/types';
import { format, useTranslations, type Lang } from '@/i18n';
import { progressStore } from '@/lib/progress';

/** An earlier lesson whose quiz questions can come back in a review. */
export interface ReviewLesson {
  lessonId: string;
  title: string;
  href: string;
  questions: QuizQuestion[];
}

interface Props {
  /** Earlier written lessons with a quiz, in curriculum order (the previous lesson last). */
  lessons: ReviewLesson[];
  lang: Lang;
}

interface Picked {
  lesson: ReviewLesson;
  question: QuizQuestion;
}

const TOTAL = 3;

/** A shuffled copy (Fisher–Yates). */
function shuffle<T>(list: T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** The same question with its options in a new order; `answer` follows the right option. */
function shuffleOptions(q: QuizQuestion): QuizQuestion {
  const order = shuffle(q.options.map((_, i) => i));
  return { ...q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
}

/**
 * «مراجعة سريعة» at the top of a lesson (docs/LESSON_TEMPLATE.md): up to 3 questions from earlier
 * quizzes, one from the previous lesson and the rest from the lesson opened longest ago. Options are
 * shuffled every time. A wrong answer links to the section that explains it. Not part of progress,
 * and it can be skipped. Client-only, since the questions change on every visit.
 */
export default function QuickReview({ lessons, lang }: Props) {
  const t = useTranslations(lang);
  const [picked, setPicked] = useState<Picked[]>([]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [skipped, setSkipped] = useState(false);

  // 1. Choose the questions once the learner's history is known.
  useEffect(() => {
    void progressStore.getAll().then((all) => {
      const opened = new Map(all.map((p) => [p.lessonId, p.lastOpenedAt]));
      const previous = lessons.at(-1);
      if (!previous) return;
      // Among the other lessons the learner has opened, the one opened longest ago.
      const oldest = lessons
        .slice(0, -1)
        .filter((l) => opened.get(l.lessonId))
        .sort((a, b) => opened.get(a.lessonId)!.localeCompare(opened.get(b.lessonId)!))[0];
      const fromPrevious = shuffle(previous.questions).map((question) => ({ lesson: previous, question }));
      const fromOldest = oldest ? shuffle(oldest.questions).map((question) => ({ lesson: oldest, question })) : [];
      // One from the previous lesson, then the oldest lesson, then the previous lesson again if needed.
      const list = [...fromPrevious.slice(0, 1), ...fromOldest, ...fromPrevious.slice(1)].slice(0, TOTAL);
      setPicked(list.map((p) => ({ ...p, question: shuffleOptions(p.question) })));
    });
  }, [lessons]);

  if (skipped || picked.length === 0) return null;
  const done = Object.keys(answers).length === picked.length;

  return (
    <aside className="card my-5 p-5" aria-labelledby="quick-review-title">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id="quick-review-title" className="m-0 text-[17px]">
          {t('review.title')}
        </h2>
        <span className="text-[13px] text-sub">{t('review.note')}</span>
        <span className="flex-1" />
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSkipped(true)}>
          {done ? t('review.close') : t('review.skip')}
        </button>
      </div>
      {picked.map(({ lesson, question }, i) => {
        const chosen = answers[i];
        const wrong = chosen !== undefined && chosen !== question.answer;
        return (
          <div key={i} className="mt-4">
            <McqQuestion
              data={question}
              prefix={`${i + 1}.`}
              chosen={chosen}
              onChoose={(oi) => setAnswers((a) => (i in a ? a : { ...a, [i]: oi }))}
              lang={lang}
            />
            {wrong && (
              <a href={`${lesson.href}#${question.section}`} className="mt-2 inline-block text-[13.5px] font-semibold text-accent">
                {format(t('review.goBack'), { id: lesson.lessonId, title: lesson.title })}
              </a>
            )}
          </div>
        );
      })}
    </aside>
  );
}
