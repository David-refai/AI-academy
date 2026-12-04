import { useState } from 'react';
import { format, useTranslations, type Lang } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import { progressStore } from '@/lib/progress';
import type { ClassifyCase, ClassifyData } from './types';

interface Props {
  lessonId: string;
  data: ClassifyData;
  /** "explore" = Predict (+ why); "modify" = changed situations */
  part: 'explore' | 'modify';
  lang: Lang;
}

/**
 * PRIMM on concepts (lesson 1.1): a card per situation, the kinds as buttons, then who decides
 * the next step and why. Answering every card completes the step ("predict" or "modify").
 */
export default function ClassifyIsland({ lessonId, data, part, lang }: Props) {
  const t = useTranslations(lang);
  const cases = part === 'explore' ? data.items : data.twists;
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const label = (id: string) => data.types.find((x) => x.id === id)?.label ?? id;

  const choose = (i: number, type: string) => {
    const next = { ...answers, [i]: type };
    setAnswers(next);
    if (Object.keys(next).length === cases.length)
      void progressStore.completeStep(lessonId, part === 'explore' ? 'predict' : 'modify');
  };

  const done = Object.keys(answers).length;
  return (
    <div className="mt-3.5 flex flex-col gap-3">
      <p className="m-0 text-[13px] text-sub" aria-live="polite">
        {format(t('classify.progress'), { done, total: cases.length })}
      </p>
      {cases.map((c, i) => {
        const original = part === 'modify' ? data.items.find((x) => x.id === (c as { of?: string }).of) : undefined;
        const originalN = original ? data.items.indexOf(original) + 1 : 0;
        return (
          <div key={i} className="card p-4">
            {original && (
              <div className="mb-3 rounded-[10px] bg-alt px-3 py-2 text-[13.5px] text-sub">
                <span className="font-semibold">{format(t('classify.original'), { n: originalN, type: label(original.answer) })}</span>{' '}
                {renderInline(original.situation)}
              </div>
            )}
            <p className="m-0 text-[15px]">
              {original && <span className="font-semibold">{t('classify.changed')} </span>}
              {renderInline(c.situation)}
            </p>
            <p className="mt-3 mb-1.5 text-[13.5px] font-semibold">{original ? t('classify.questionModify') : t('classify.question')}</p>
            <Choices c={c} chosen={answers[i]} onChoose={(type) => choose(i, type)} data={data} lang={lang} />
          </div>
        );
      })}
    </div>
  );
}

function Choices({
  c,
  chosen,
  onChoose,
  data,
  lang,
}: {
  c: ClassifyCase;
  chosen: string | undefined;
  onChoose: (type: string) => void;
  data: ClassifyData;
  lang: Lang;
}) {
  const t = useTranslations(lang);
  const answered = chosen !== undefined;
  return (
    <>
      <div className="flex flex-wrap gap-2" role="group">
        {data.types.map((type) => {
          const state = !answered ? '' : type.id === c.answer ? 'is-right' : type.id === chosen ? 'is-wrong' : '';
          return (
            <button
              key={type.id}
              type="button"
              className={`opt ${state}`}
              onClick={() => onChoose(type.id)}
              disabled={answered}
              aria-pressed={chosen === type.id}
            >
              {type.label}
            </button>
          );
        })}
      </div>
      {answered && (
        <div className="mt-2.5 text-[14px]" aria-live="polite">
          <p className="m-0">
            {chosen === c.answer ? (
              <span className="font-semibold text-success">{t('quiz.correct')} </span>
            ) : (
              c.why?.[chosen] && <>{renderInline(c.why[chosen])} </>
            )}
          </p>
          <p className="mt-1.5 mb-0">
            <span className="font-semibold">{t('classify.decider')} </span>
            {renderInline(c.decider)}
          </p>
          <p className="mt-1.5 mb-0 text-sub">{renderInline(c.explanation)}</p>
        </div>
      )}
    </>
  );
}
