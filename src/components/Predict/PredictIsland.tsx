import CodeEditor from '@/components/CodeEditor/CodeEditor';
import RunOutput from '@/components/CodeEditor/RunOutput';
import OpenTool from '@/components/Workspace/OpenTool';
import { format, useTranslations, type Lang } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import { useStore } from '@/lib/lesson-state';
import { predictStore, runPredict } from './store';
import type { PredictText } from './types';

interface Props {
  lessonId: string;
  code: string;
  text: PredictText;
  lang: Lang;
}

/**
 * PRIMM "Predict" + "Run" — the explanation-pane part: question, guesses, comparison.
 * The code itself is in the workspace (PredictTool); small screens also get a mini copy here.
 * «شغّل» only appears once the learner commits to a prediction.
 */
export default function PredictIsland({ lessonId, code, text, lang }: Props) {
  const t = useTranslations(lang);
  const { guess, result, running } = useStore(predictStore, (s) => s);

  const actual = result?.ok ? result.output.trim() : null;
  const chosen = guess === null ? null : text.options[guess];
  const right = chosen !== null && actual !== null && chosen.output.trim() === actual;

  return (
    <div>
      <div className="code-card mb-3 lg:hidden">
        <CodeEditor initialValue={code} readOnly ariaLabel={t('code.readonlyLabel')} />
      </div>

      <p className="m-0 mb-2 font-semibold">{renderInline(text.question)}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={text.question}>
        {text.options.map((o, i) => (
          <button
            key={i}
            type="button"
            className={`opt ${guess === i ? 'is-chosen' : ''}`}
            onClick={() => predictStore.set({ guess: i })}
            disabled={result !== null}
            aria-pressed={guess === i}
          >
            {renderInline(o.text)}
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {guess === null ? (
          <p className="m-0 text-[13px] text-sub">{t('predict.chooseFirst')}</p>
        ) : (
          <button type="button" className="btn btn-sm" onClick={() => runPredict(code, lessonId)} disabled={running}>
            {running ? t('code.running') : t('code.run')}
          </button>
        )}
        <OpenTool tool="predict" lang={lang} />
      </div>

      {result && (
        <div className="code-card mt-3 lg:hidden">
          <RunOutput result={result} lang={lang} />
        </div>
      )}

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
