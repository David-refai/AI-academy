import { useState } from 'react';
import McqQuestion from '@/components/Mcq/McqQuestion';
import { format, useTranslations, type Lang } from '@/i18n';
import { progressStore } from '@/lib/progress';
import type { QuizQuestion } from './types';

interface Props {
  lessonId: string;
  questions: QuizQuestion[];
  lang: Lang;
}

/** Multiple-choice quiz: one answer per question, every wrong option explains itself. */
export default function QuizIsland({ lessonId, questions, lang }: Props) {
  const t = useTranslations(lang);
  const [answers, setAnswers] = useState<Record<number, number>>({});

  const choose = (qi: number, oi: number) => {
    if (qi in answers) return;
    const next = { ...answers, [qi]: oi };
    setAnswers(next);
    if (Object.keys(next).length === questions.length) void progressStore.completeStep(lessonId, 'quiz');
  };

  const done = Object.keys(answers).length === questions.length;
  const correct = questions.filter((q, i) => answers[i] === q.answer).length;

  return (
    <div>
      {questions.map((q, qi) => (
        <McqQuestion
          key={qi}
          className="mt-4"
          data={q}
          prefix={`${qi + 1}.`}
          chosen={answers[qi]}
          onChoose={(oi) => choose(qi, oi)}
          lang={lang}
        />
      ))}
      <div className="mt-6 min-h-[1.5em] text-[22px] font-semibold" aria-live="polite">
        {done &&
          `${format(t('quiz.score'), { correct, total: questions.length })} ${
            correct === questions.length ? t('quiz.perfect') : t('quiz.review')
          }`}
      </div>
    </div>
  );
}
