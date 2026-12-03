import { useEffect, useState } from 'react';
import CodeEditor from '@/components/CodeEditor/CodeEditor';
import PythonStatusBadge from '@/components/CodeEditor/PythonStatusBadge';
import RunOutput from '@/components/CodeEditor/RunOutput';
import { useHighlight } from '@/components/Workspace/useHighlight';
import { format, useTranslations, type Lang } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import { useStore } from '@/lib/lesson-state';
import { progressStore } from '@/lib/progress';
import { runPython, type RunResult } from '@/lib/python';
import { parseResults, visibleOutput } from '@/lib/python/results';
import { exerciseStore } from './store';
import type { ExerciseText } from './types';

interface Props {
  exerciseId: string; // "1-1"
  lessonId: string; // "1.1"
  starter: string;
  tests: string;
  text: ExerciseText;
  lang: Lang;
}

type Verdict =
  | { kind: 'error' }
  | { kind: 'blank' }
  | { kind: 'passed' }
  | { kind: 'failed'; passed: number; total: number; failures: string[] };

/** Faded exercises mark the parts to write with this blank. */
const BLANK = '____';
/** True if a blank is still in the code (comments are ignored). */
const hasBlank = (code: string) => code.split('\n').some((line) => line.split('#')[0].includes(BLANK));

/** Workspace part of the exercise: editor, «شغّل», «تحقّق», output and test results. */
export default function ExerciseTool({ exerciseId, lessonId, starter, tests, text, lang }: Props) {
  const t = useTranslations(lang);
  const { code, editorKey } = useStore(exerciseStore, (s) => s);
  const [result, setResult] = useState<RunResult | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [running, setRunning] = useState(false);
  const highlight = useHighlight('exercise');

  // 1. Restore the learner's draft (through ProgressStore, never localStorage directly).
  useEffect(() => {
    let alive = true;
    Promise.all([progressStore.getDraft(exerciseId), progressStore.getLesson(lessonId)]).then(([draft, progress]) => {
      if (!alive) return;
      exerciseStore.set({ code: draft ?? starter, done: progress.completedSteps.includes('exercise') });
    });
    return () => {
      alive = false;
    };
  }, [exerciseId, lessonId, starter]);

  // 2. "Order the lines" replaced the code (new editorKey): save it as the draft.
  useEffect(() => {
    const current = exerciseStore.get().code;
    if (editorKey > 0 && current !== null) void progressStore.saveDraft(exerciseId, current);
  }, [editorKey, exerciseId]);

  const onChange = (next: string) => {
    exerciseStore.set({ code: next });
    void progressStore.saveDraft(exerciseId, next);
  };

  const run = async () => {
    setRunning(true);
    setResult(await runPython(code ?? ''));
    setRunning(false);
  };

  // 3. «تحقّق»: run with the tests appended, then read the "__R__" line.
  const check = async () => {
    const current = code ?? '';
    if (hasBlank(current)) {
      setVerdict({ kind: 'blank' });
      return;
    }
    setRunning(true);
    const r = await runPython(`${current}\n\n${tests}`);
    setRunning(false);
    exerciseStore.set((s) => ({ tries: s.tries + 1 }));
    setResult({ ...r, output: visibleOutput(r.output) });

    if (r.timedOut) {
      setVerdict(null); // the output panel already explains the timeout
      return;
    }
    const results = r.ok ? parseResults(r.output) : null;
    if (!results) {
      setVerdict({ kind: 'error' });
      return;
    }
    const names = Object.keys(results);
    const failures = names.filter((n) => !results[n]);
    if (failures.length === 0) {
      setVerdict({ kind: 'passed' });
      exerciseStore.set({ done: true });
      await progressStore.completeStep(lessonId, 'exercise');
    } else {
      setVerdict({ kind: 'failed', passed: names.length - failures.length, total: names.length, failures });
    }
  };

  return (
    <div className="code-card">
      <div className="code-head">
        <span dir="ltr">exercise.py</span>
        <span className="flex-1" />
        <PythonStatusBadge lang={lang} />
        <button type="button" className="btn btn-ghost btn-sm" onClick={run} disabled={running || code === null}>
          {t('code.run')}
        </button>
        <button type="button" className="btn btn-sm" onClick={check} disabled={running || code === null}>
          {running ? t('code.running') : t('code.check')}
        </button>
      </div>

      {code === null ? (
        <div className="code-body min-h-[260px] bg-code" />
      ) : (
        <CodeEditor
          key={editorKey}
          initialValue={code}
          onChange={onChange}
          ariaLabel={t('code.editorLabel')}
          highlightLines={highlight}
        />
      )}

      <RunOutput result={result} lang={lang} />

      {verdict && (
        <div className="code-panel" aria-live="polite">
          {verdict.kind === 'passed' && (
            <>
              <span className="font-semibold text-success">{t('exercise.allPassed')}</span>{' '}
              {text.successNote && renderInline(text.successNote)}
            </>
          )}
          {verdict.kind === 'blank' && <span className="text-error">{renderInline(t('exercise.blankLeft'))}</span>}
          {verdict.kind === 'error' && (
            <>
              <span className="font-semibold text-error">{t('exercise.codeError')}</span> {t('exercise.codeErrorHelp')}
            </>
          )}
          {verdict.kind === 'failed' && (
            <>
              <span className="font-semibold text-error">
                {format(t('exercise.someFailed'), { passed: verdict.passed, total: verdict.total })}
              </span>
              <ul className="m-0 mt-1 list-none p-0">
                {verdict.failures.map((name) => (
                  <li key={name}>• {renderInline(text.tests[name] ?? name)}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}
