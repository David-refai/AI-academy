import { useState } from 'react';
import CodeEditor from '@/components/CodeEditor/CodeEditor';
import McqQuestion from '@/components/Mcq/McqQuestion';
import { format, useTranslations, type Lang } from '@/i18n';
import type { InvestigateQuestion } from './types';

interface Props {
  code: string;
  filename: string;
  questions: InvestigateQuestion[];
  lang: Lang;
}

/** PRIMM "Investigate": the code with the current question's lines highlighted, one question at a time. */
export default function InvestigateIsland({ code, filename, questions, lang }: Props) {
  const t = useTranslations(lang);
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});

  const q = questions[current];
  const answered = answers[current] !== undefined;
  const last = current === questions.length - 1;

  return (
    <div>
      <div className="code-card">
        <div className="code-head">
          <span dir="ltr">{filename}</span>
        </div>
        <CodeEditor initialValue={code} readOnly ariaLabel={t('code.readonlyLabel')} highlightLines={q.lines} />
      </div>

      <p className="mt-3 mb-1 text-[13px] text-sub">
        {format(t('investigate.position'), { current: current + 1, total: questions.length })}
      </p>
      <McqQuestion
        key={current}
        data={q}
        chosen={answers[current]}
        onChoose={(i) => setAnswers((a) => ({ ...a, [current]: i }))}
        lang={lang}
      />

      <div className="mt-3" aria-live="polite">
        {answered &&
          (last ? (
            <p className="m-0 font-semibold text-success">{t('investigate.done')}</p>
          ) : (
            <button type="button" className="btn btn-sm" onClick={() => setCurrent(current + 1)}>
              {t('investigate.next')}
            </button>
          ))}
      </div>
    </div>
  );
}
