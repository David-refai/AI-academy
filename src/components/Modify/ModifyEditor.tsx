import { useEffect, useRef, useState } from 'react';
import CodeEditor, { editorHeight } from '@/components/CodeEditor/CodeEditor';
import PythonStatusBadge from '@/components/CodeEditor/PythonStatusBadge';
import RunOutput from '@/components/CodeEditor/RunOutput';
import EditorTour from '@/components/EditorTour/EditorTour';
import { useTranslations, type Lang } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import { useHighlight } from '@/lib/lesson-state';
import { progressStore } from '@/lib/progress';
import { runPython, type RunResult } from '@/lib/python';
import { parseResults, visibleOutput } from '@/lib/python/results';
import type { ModifyText } from './types';

interface Props {
  draftId: string; // "2-1-modify"
  draftVersion: string;
  code: string;
  check: string;
  filename: string;
  checks: ModifyText['checks'];
  lang: Lang;
  /** Called once every check passes. */
  onPassed: () => void;
}

/** The editor of Modify: the editable code, Reset / Run / Check, and what is still missing. */
export default function ModifyEditor({ draftId, draftVersion, code, check, filename, checks, lang, onPassed }: Props) {
  const t = useTranslations(lang);
  const [initialCode, setInitialCode] = useState<string | null>(null);
  const [editorKey, setEditorKey] = useState(0);
  const [current, setCurrent] = useState('');
  const [result, setResult] = useState<RunResult | null>(null);
  const [missing, setMissing] = useState<string[] | null>(null);
  const [running, setRunning] = useState(false);
  const highlight = useHighlight('modify');

  const card = useRef<HTMLDivElement>(null);
  const editorBox = useRef<HTMLDivElement>(null);
  const runButton = useRef<HTMLButtonElement>(null);
  const checkButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    void progressStore.getDraft(draftId, draftVersion).then((draft) => {
      setInitialCode(draft ?? code);
      setCurrent(draft ?? code);
    });
  }, [draftId, draftVersion, code]);

  const onChange = (next: string) => {
    setCurrent(next);
    void progressStore.saveDraft(draftId, draftVersion, next);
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
    const notYet = results ? Object.keys(results).filter((n) => !results[n]) : null;
    setMissing(notYet);
    if (notYet?.length === 0) onPassed();
  };

  const reset = () => {
    setInitialCode(code);
    setCurrent(code);
    setEditorKey((k) => k + 1);
    setResult(null);
    setMissing(null);
    void progressStore.saveDraft(draftId, draftVersion, code);
  };

  return (
    <>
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
            <div className="bg-code" style={{ height: editorHeight(code) }} />
          ) : (
            <CodeEditor
              key={editorKey}
              initialValue={initialCode}
              onChange={onChange}
              ariaLabel={t('code.editorLabel')}
              highlightLines={highlight}
            />
          )}
        </div>
        <RunOutput result={result} lang={lang} />
        {missing !== null && (
          <div className="code-panel" aria-live="polite">
            {missing.length === 0 ? (
              <span className="font-semibold text-success">{t('modify.done')}</span>
            ) : (
              <>
                <span className="font-semibold text-error">{t('modify.notYet')}</span>
                <ul className="m-0 mt-1 list-none p-0">
                  {missing.map((name) => (
                    <li key={name}>• {renderInline(checks[name] ?? name)}</li>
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

      <EditorTour
        container={card}
        lang={lang}
        steps={[
          { target: editorBox, text: 'tour.editor' },
          { target: runButton, text: 'tour.run' },
          { target: checkButton, text: 'tour.check' },
        ]}
      />
    </>
  );
}
