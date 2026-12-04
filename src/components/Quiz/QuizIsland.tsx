import { useEffect, useState } from 'react';
import McqQuestion from '@/components/Mcq/McqQuestion';
import { format, useTranslations, type Lang } from '@/i18n';
import { progressStore } from '@/lib/progress';
import { shuffleOptions } from '@/lib/shuffle';
import type { QuizQuestion } from './types';

interface Props {
  lessonId: string;
  questions: QuizQuestion[];
  lang: Lang;
}

/**
 * Multiple-choice quiz: one answer per question, every wrong option explains itself.
 * Options are shuffled after the page loads (docs/LESSON_TEMPLATE.md «اختبار قصير»): the server
 * and the first browser render use the data order, so hydration matches; then each question gets a
 * new order, and its `answer` follows the right option.
 */
export default function QuizIsland({ lessonId, questions, lang }: Props) {
  const t = useTranslations(lang);
  const [shown, setShown] = useState<QuizQuestion[]>(questions);
  const [answers, setAnswers] = useState<Record<number, number>>({});

  useEffect(() => setShown(questions.map(shuffleOptions)), [questions]);

  const choose = (qi: number, oi: number) => {
    if (qi in answers) return;
    const next = { ...answers, [qi]: oi };
    setAnswers(next);
    if (Object.keys(next).length === questions.length) void progressStore.completeStep(lessonId, 'quiz');
  };

  const done = Object.keys(answers).length === questions.length;
  const correct = shown.filter((q, i) => answers[i] === q.answer).length;

  return (
    <div>
      {shown.map((q, qi) => (
        <McqQuestion
          key={qi}
          className="mt-5"
          data={q}
          prefix={`${qi + 1}.`}
          chosen={answers[qi]}
          onChoose={(oi) => choose(qi, oi)}
          lang={lang}
        />
      ))}
      <div className="mt-5 min-h-[1.5em] text-[16px] font-semibold" aria-live="polite">
        {done &&
          `${format(t('quiz.score'), { correct, total: questions.length })} ${
            correct === questions.length ? t('quiz.perfect') : t('quiz.review')
          }`}
      </div>
    </div>
  );
}
