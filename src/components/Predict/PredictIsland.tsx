import { useState } from 'react';
import CodeEditor from '@/components/CodeEditor/CodeEditor';
import PythonStatusBadge from '@/components/CodeEditor/PythonStatusBadge';
import RunOutput from '@/components/CodeEditor/RunOutput';
import { format, useTranslations, type Lang } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import { progressStore } from '@/lib/progress';
import { runPython, type RunResult } from '@/lib/python';
import type { PredictText } from './types';

interface Props {
  lessonId: string;
  code: string;
  filename: string;
  text: PredictText;
  lang: Lang;
}

/**
 * PRIMM stages "Predict" and "Run" in one card:
 * the code has no Run button until the learner commits to a prediction.
 */
export default function PredictIsland({ lessonId, code, filename, text, lang }: Props) {
  const t = useTranslations(lang);
  const [guess, setGuess] = useState<number | null>(null);
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);

  const run = async () => {
    setRunning(true);
    const r = await runPython(code);
    setResult(r);
    setRunning(false);
    if (r.ok) await progressStore.completeStep(lessonId, 'predict');
  };

  const actual = result?.ok ? result.output.trim() : null;
  const chosen = guess === null ? null : text.options[guess];
  const right = chosen !== null && actual !== null && chosen.output.trim() === actual;

  return (
    <div className="code-card">
      <div className="code-head">
        <span dir="ltr">{filename}</span>
        <span className="flex-1" />
        {guess !== null && (
          <>
            <PythonStatusBadge lang={lang} />
            <button type="button" className="btn btn-sm" onClick={run} disabled={running}>
              {running ? t('code.running') : t('code.run')}
            </button>
          </>
        )}
      </div>
      <CodeEditor initialValue={code} readOnly ariaLabel={t('code.readonlyLabel')} />

      <div className="code-panel">
        <p className="m-0 mb-1 font-semibold">{renderInline(text.question)}</p>
        <div className="flex flex-wrap gap-2.5" role="group" aria-label={text.question}>
          {text.options.map((o, i) => (
            <button
              key={i}
              type="button"
              className={`btn ${guess === i ? '' : 'btn-ghost'}`}
              onClick={() => setGuess(i)}
              disabled={result !== null}
              aria-pressed={guess === i}
            >
              {renderInline(o.text)}
            </button>
          ))}
        </div>
        {guess === null && <p className="mt-2.5 mb-0 text-sm text-sub">{t('predict.chooseFirst')}</p>}
      </div>

      <RunOutput result={result} lang={lang} />

      {actual !== null && chosen && (
        <div className="code-panel" aria-live="polite">
          {right ? (
            <span className="font-semibold text-success">{t('predict.correct')}</span>
          ) : (
            <span className="font-semibold text-error">
              {format(t('predict.diff'), { guess: chosen.output, actual })}
            </span>
          )}{' '}
          {renderInline(text.explanation)}
        </div>
      )}
    </div>
  );
}
