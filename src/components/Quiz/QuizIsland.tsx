import { useState } from 'react';
import { format, useTranslations, type Lang } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import { progressStore } from '@/lib/progress';
import type { QuizQuestion } from './types';

interface Props {
  lessonId: string;
  questions: QuizQuestion[];
  lang: Lang;
}

const optionClass = (state: 'idle' | 'right' | 'wrong') =>
  [
    'block w-full text-start rounded-[14px] mt-2 px-4 py-3 min-h-12 text-[17px] transition-colors',
    state === 'right' && 'bg-success/15 text-success font-semibold',
    state === 'wrong' && 'bg-error/15 text-error',
    state === 'idle' && 'bg-alt text-ink hover:brightness-[0.98] cursor-pointer',
  ]
    .filter(Boolean)
    .join(' ');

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
      {questions.map((q, qi) => {
        const chosen = answers[qi];
        const answered = chosen !== undefined;
        return (
          <div key={qi} className="card mt-4 p-6">
            <h3 className="m-0 mb-3.5 text-lg font-semibold">
              {qi + 1}. {renderInline(q.question)}
            </h3>
            {q.options.map((o, oi) => {
              const state = !answered ? 'idle' : oi === q.answer ? 'right' : oi === chosen ? 'wrong' : 'idle';
              return (
                <button
                  key={oi}
                  type="button"
                  className={optionClass(state)}
                  onClick={() => choose(qi, oi)}
                  disabled={answered}
                  aria-pressed={chosen === oi}
                >
                  {renderInline(o.text)}
                </button>
              );
            })}
            {answered && (
              <p className="mt-2.5 mb-0 text-[15px] text-sub" aria-live="polite">
                {chosen === q.answer ? `${t('quiz.correct')} ` : q.options[chosen]?.why ? <>{renderInline(q.options[chosen].why!)} </> : null}
                {renderInline(q.explanation)}
              </p>
            )}
          </div>
        );
      })}
      <div className="mt-6 min-h-[1.5em] text-[22px] font-semibold" aria-live="polite">
        {done &&
          `${format(t('quiz.score'), { correct, total: questions.length })} ${
            correct === questions.length ? t('quiz.perfect') : t('quiz.review')
          }`}
      </div>
    </div>
  );
}
