import { useEffect, useState, type ReactNode } from 'react';
import CodeEditor from '@/components/CodeEditor/CodeEditor';
import PythonStatusBadge from '@/components/CodeEditor/PythonStatusBadge';
import RunOutput from '@/components/CodeEditor/RunOutput';
import { format, useTranslations, type Lang, type TranslationKey } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import { useHighlight } from '@/lib/lesson-state';
import { progressStore } from '@/lib/progress';
import { runPython, type RunResult } from '@/lib/python';
import type { InvestigateQuestion } from './investigate-types';
import type { PredictText } from './predict-types';

interface Props {
  lessonId: string;
  code: string;
  filename: string;
  predict: PredictText;
  questions: InvestigateQuestion[];
  lang: Lang;
  /** Extra text from the MDX, shown at the top of the questions column */
  children?: ReactNode;
}

/** "السطر 6" or "الأسطر 4–10" */
function linesLabel(lines: number[], t: (key: TranslationKey) => string): string {
  if (lines.length === 0) return '';
  const from = Math.min(...lines);
  const to = Math.max(...lines);
  return from === to ? format(t('code.line'), { n: from }) : format(t('code.lines'), { from, to });
}

/**
 * PRIMM Predict + Run + Investigate in one split card (docs/design-refs/section-side-by-side-wide.png):
 *  - questions column: «Predict before you run» box (guess → «شغّل» → comparison), then
 *    clickable investigate cards; the open card shows its options
 *  - code column: the code with the highlighted lines and their description in the header,
 *    the output, then the open question's explanation once answered
 */
export default function ExploreIsland({ lessonId, code, filename, predict, questions, lang, children }: Props) {
  const t = useTranslations(lang);
  const [guess, setGuess] = useState<number | null>(null);
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [open, setOpen] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [lines, setLines] = useState<number[]>(questions[0]?.lines ?? []);

  // «السطر 3» links in this section highlight their line instead.
  const linked = useHighlight('predict');
  useEffect(() => {
    if (linked.length) setLines(linked);
  }, [linked]);

  const choose = (i: number) => {
    setOpen(i);
    setLines(questions[i].lines);
  };

  const run = async () => {
    setRunning(true);
    const r = await runPython(code);
    setResult(r);
    setRunning(false);
    if (r.ok) await progressStore.completeStep(lessonId, 'predict');
  };

  const actual = result?.ok ? result.output.trim() : null;
  const chosen = guess === null ? null : predict.options[guess];
  const right = chosen !== null && actual !== null && chosen.output.trim() === actual;

  const q = questions[open];
  const answer = answers[open];
  const answered = q !== undefined && answer !== undefined;
  const why = answered && answer !== q.answer ? q.options[answer]?.why : undefined;

  return (
    <div className="split">
      <div className="split-side">
        {children && <div className="text-[14.5px]">{children}</div>}

        {/* 1. Predict, then run */}
        <div className="predict-box">
          <span className="predict-badge">{t('predict.badge')}</span>
          <p className="mt-2 mb-2 font-semibold">{renderInline(predict.question)}</p>
          <div className="flex flex-col gap-1.5" role="group" aria-label={predict.question}>
            {predict.options.map((o, i) => (
              <button
                key={i}
                type="button"
                className={`opt ${guess === i ? 'is-chosen' : ''}`}
                onClick={() => setGuess(i)}
                disabled={result !== null}
                aria-pressed={guess === i}
              >
                {renderInline(o.text)}
              </button>
            ))}
          </div>
          <div className="mt-2.5">
            {guess === null ? (
              <p className="m-0 text-[13px] text-sub">{t('predict.chooseFirst')}</p>
            ) : (
              result === null && (
                <button type="button" className="btn btn-sm" onClick={run} disabled={running}>
                  {running ? t('code.running') : t('code.run')}
                </button>
              )
            )}
          </div>
          {actual !== null && chosen && (
            <p className="mt-2 mb-0 text-[14px]" aria-live="polite">
              {right ? (
                <span className="font-semibold text-success">{t('predict.correct')}</span>
              ) : (
                <span className="font-semibold text-error">
                  {format(t('predict.diff'), { guess: chosen.output, actual })}
                </span>
              )}{' '}
              {renderInline(predict.explanation)}
            </p>
          )}
        </div>

        {/* 2. Investigate: one card per question; the open one shows its options */}
        {questions.map((question, i) => {
          const isOpen = i === open;
          const card = (
            <>
              <span className="q-card-label">{format(t('investigate.card'), { n: i + 1 })}</span>
              <span className="mt-0.5 block text-[14.5px] font-semibold">{renderInline(question.question)}</span>
            </>
          );
          if (!isOpen) {
            return (
              <button key={i} type="button" className="q-card" onClick={() => choose(i)}>
                {card}
                <span className="q-card-hint">{t('investigate.cardHint')}</span>
              </button>
            );
          }
          return (
            <div key={i} className="q-card is-open" aria-current="step">
              {card}
              <div className="mt-2 flex flex-col gap-1.5" role="group" aria-label={question.question}>
                {question.options.map((o, j) => {
                  const state = answers[i] === undefined ? '' : j === question.answer ? 'is-right' : j === answers[i] ? 'is-wrong' : '';
                  return (
                    <button
                      key={j}
                      type="button"
                      className={`opt ${state}`}
                      onClick={() => setAnswers((a) => ({ ...a, [i]: j }))}
                      disabled={answers[i] !== undefined}
                      aria-pressed={answers[i] === j}
                    >
                      {renderInline(o.text)}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. The code, its output, and the open question's explanation */}
      <div className="code-card">
        <div className="code-head">
          <span dir="ltr" className="font-mono">
            {filename}
          </span>
          <span className="flex-1" />
          {lines.length > 0 && <span>{format(t('code.highlighting'), { lines: linesLabel(lines, t) })}</span>}
          <PythonStatusBadge lang={lang} />
        </div>
        <CodeEditor initialValue={code} readOnly ariaLabel={t('code.readonlyLabel')} highlightLines={lines} />
        <RunOutput result={result} lang={lang} />
        {answered && (
          <div className="code-panel" aria-live="polite">
            {answer === q.answer ? (
              <span className="font-semibold text-success">{t('quiz.correct')} </span>
            ) : (
              why && <>{renderInline(why)} </>
            )}
            {renderInline(q.explanation)}
          </div>
        )}
      </div>
    </div>
  );
}
