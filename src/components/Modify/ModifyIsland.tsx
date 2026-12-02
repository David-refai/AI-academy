import { useEffect, useRef, useState } from 'react';
import CodeEditor from '@/components/CodeEditor/CodeEditor';
import PythonStatusBadge from '@/components/CodeEditor/PythonStatusBadge';
import RunOutput from '@/components/CodeEditor/RunOutput';
import EditorTour from '@/components/EditorTour/EditorTour';
import McqQuestion from '@/components/Mcq/McqQuestion';
import { useTranslations, type Lang } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import { progressStore } from '@/lib/progress';
import { runPython, type RunResult } from '@/lib/python';
import { parseResults, visibleOutput } from '@/lib/python/results';
import type { ModifyText } from './types';

interface Props {
  draftId: string; // "1-1-modify"
  lessonId: string;
  code: string;
  check: string;
  filename: string;
  text: ModifyText;
  lang: Lang;
}

/**
 * PRIMM "Modify": one small, precise change to the code, checked automatically,
 * then a "what changed and why?" question.
 */
export default function ModifyIsland({ draftId, lessonId, code, check, filename, text, lang }: Props) {
  const t = useTranslations(lang);
  const [initialCode, setInitialCode] = useState<string | null>(null);
  const [editorKey, setEditorKey] = useState(0);
  const [current, setCurrent] = useState('');
  const [result, setResult] = useState<RunResult | null>(null);
  const [missing, setMissing] = useState<string[] | null>(null);
  const [running, setRunning] = useState(false);
  const [why, setWhy] = useState<number | undefined>(undefined);

  const card = useRef<HTMLDivElement>(null);
  const editorBox = useRef<HTMLDivElement>(null);
  const runButton = useRef<HTMLButtonElement>(null);
  const checkButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    void progressStore.getDraft(draftId).then((draft) => {
      setInitialCode(draft ?? code);
      setCurrent(draft ?? code);
    });
  }, [draftId, code]);

  const onChange = (next: string) => {
    setCurrent(next);
    void progressStore.saveDraft(draftId, next);
  };

  const run = async () => {
    setRunning(true);
    setResult(await runPython(current));
    setRunning(false);
  };

  const verify = async () => {
    setRunning(true);
    const r = await runPython(`${current}\n\n${check}`);
    setRunning(false);
    setResult({ ...r, output: visibleOutput(r.output) });
    const results = r.ok ? parseResults(r.output) : null;
    setMissing(results ? Object.keys(results).filter((n) => !results[n]) : null);
  };

  const reset = () => {
    setInitialCode(code);
    setCurrent(code);
    setEditorKey((k) => k + 1);
    setResult(null);
    setMissing(null);
    void progressStore.saveDraft(draftId, code);
  };

  const choose = (i: number) => {
    setWhy(i);
    void progressStore.completeStep(lessonId, 'modify');
  };

  const passed = missing !== null && missing.length === 0;

  return (
    <div>
      <div className="note mt-0">{renderInline(text.instruction)}</div>

      <div className="code-card" ref={card}>
        <div className="code-head">
          <span dir="ltr">{filename}</span>
          <span className="flex-1" />
          <PythonStatusBadge lang={lang} />
          <button type="button" className="btn btn-ghost btn-sm" onClick={reset}>
            {t('modify.reset')}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={run} disabled={running} ref={runButton}>
            {t('code.run')}
          </button>
          <button type="button" className="btn btn-sm" onClick={verify} disabled={running} ref={checkButton}>
            {running ? t('code.running') : t('code.check')}
          </button>
        </div>
        <div ref={editorBox}>
          {initialCode === null ? (
            <div className="min-h-[320px] bg-code" />
          ) : (
            <CodeEditor key={editorKey} initialValue={initialCode} onChange={onChange} ariaLabel={t('code.editorLabel')} />
          )}
        </div>
        <RunOutput result={result} lang={lang} />
        {missing !== null && (
          <div className="code-panel" aria-live="polite">
            {passed ? (
              <span className="font-semibold text-success">{t('modify.done')}</span>
            ) : (
              <>
                <span className="font-semibold text-error">{t('modify.notYet')}</span>
                <ul className="m-0 mt-1 list-none p-0">
                  {missing.map((name) => (
                    <li key={name}>• {renderInline(text.checks[name] ?? name)}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
        {missing === null && result && !result.ok && !result.timedOut && (
          <div className="code-panel">
            <span className="font-semibold text-error">{t('exercise.codeError')}</span> {t('exercise.codeErrorHelp')}
          </div>
        )}
      </div>

      {passed && (
        <>
          <p className="mt-6 mb-0 font-semibold">{t('modify.why')}</p>
          <McqQuestion className="mt-2" data={text.reflection} chosen={why} onChoose={choose} lang={lang} />
        </>
      )}

      <EditorTour
        container={card}
        lang={lang}
        steps={[
          { target: editorBox, text: 'tour.editor' },
          { target: runButton, text: 'tour.run' },
          { target: checkButton, text: 'tour.check' },
        ]}
      />
    </div>
  );
}
