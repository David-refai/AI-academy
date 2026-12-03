import { useState } from 'react';
import CodeEditor from '@/components/CodeEditor/CodeEditor';
import PythonStatusBadge from '@/components/CodeEditor/PythonStatusBadge';
import RunOutput from '@/components/CodeEditor/RunOutput';
import { format, useTranslations, type Lang } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import { useHighlight } from '@/lib/lesson-state';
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
 * PRIMM "Predict" + "Run": the question and guesses, then the code with its output
 * right under it, then the comparison. «شغّل» only appears once the learner has guessed.
 */
export default function PredictIsland({ lessonId, code, filename, text, lang }: Props) {
  const t = useTranslations(lang);
  const [guess, setGuess] = useState<number | null>(null);
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const highlight = useHighlight('predict');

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
    <div>
      <p className="m-0 mb-2 font-semibold">{renderInline(text.question)}</p>
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={text.question}>
        {text.options.map((o, i) => (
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
        {guess === null && <span className="text-[13px] text-sub">{t('predict.chooseFirst')}</span>}
      </div>

      <div className="code-card mt-3">
        <div className="code-head">
          <span dir="ltr">{filename}</span>
          <span className="flex-1" />
          <PythonStatusBadge lang={lang} />
          {guess !== null && (
            <button type="button" className="btn btn-sm" onClick={run} disabled={running}>
              {running ? t('code.running') : t('code.run')}
            </button>
          )}
        </div>
        <CodeEditor initialValue={code} readOnly ariaLabel={t('code.readonlyLabel')} highlightLines={highlight} />
        <RunOutput result={result} lang={lang} />
      </div>

      {actual !== null && chosen && (
        <p className="mt-3 mb-0" aria-live="polite">
          {right ? (
            <span className="font-semibold text-success">{t('predict.correct')}</span>
          ) : (
            <span className="font-semibold text-error">{format(t('predict.diff'), { guess: chosen.output, actual })}</span>
          )}{' '}
          {renderInline(text.explanation)}
        </p>
      )}
    </div>
  );
}
