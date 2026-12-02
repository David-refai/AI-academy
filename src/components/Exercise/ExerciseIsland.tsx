import { useEffect, useState } from 'react';
import CodeEditor from '@/components/CodeEditor/CodeEditor';
import PythonStatusBadge from '@/components/CodeEditor/PythonStatusBadge';
import RunOutput from '@/components/CodeEditor/RunOutput';
import { format, useTranslations, type Lang } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import { progressStore } from '@/lib/progress';
import { runPython, type RunResult } from '@/lib/python';
import type { ExerciseText } from './types';

interface Props {
  exerciseId: string; // "1-1"
  lessonId: string; // "1.1"
  starter: string;
  solution: string;
  tests: string;
  text: ExerciseText;
  lang: Lang;
}

type Verdict =
  | { kind: 'error' }
  | { kind: 'passed' }
  | { kind: 'failed'; passed: number; total: number; failures: string[] };

const RESULT_PREFIX = '__R__';
const TRIES_BEFORE_SOLUTION = 2;

/** Parse "__R__like:1,i:0" → { like: true, i: false } */
function parseResults(output: string): Record<string, boolean> | null {
  const line = output.split('\n').find((l) => l.startsWith(RESULT_PREFIX));
  if (!line) return null;
  return Object.fromEntries(
    line
      .slice(RESULT_PREFIX.length)
      .split(',')
      .map((pair) => pair.split(':'))
      .map(([name, ok]) => [name, ok === '1']),
  );
}

export default function ExerciseIsland({ exerciseId, lessonId, starter, solution, tests, text, lang }: Props) {
  const t = useTranslations(lang);
  const [initialCode, setInitialCode] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [result, setResult] = useState<RunResult | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [running, setRunning] = useState(false);
  const [tries, setTries] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [alreadyDone, setAlreadyDone] = useState(false);

  // 1. Restore the learner's draft (through ProgressStore, never localStorage directly).
  useEffect(() => {
    let alive = true;
    Promise.all([progressStore.getDraft(exerciseId), progressStore.getLesson(lessonId)]).then(
      ([draft, progress]) => {
        if (!alive) return;
        setInitialCode(draft ?? starter);
        setCode(draft ?? starter);
        setAlreadyDone(progress.completedSteps.includes('exercise'));
      },
    );
    return () => {
      alive = false;
    };
  }, [exerciseId, lessonId, starter]);

  const onChange = (next: string) => {
    setCode(next);
    void progressStore.saveDraft(exerciseId, next);
  };

  // 2. Run the learner's code with the tests appended, then read the "__R__" line.
  const check = async () => {
    setRunning(true);
    const run = await runPython(`${code}\n\n${tests}`);
    setRunning(false);
    setTries((n) => n + 1);

    const results = run.ok ? parseResults(run.output) : null;
    const visibleOutput = run.output
      .split('\n')
      .filter((l) => !l.startsWith(RESULT_PREFIX))
      .join('\n');
    setResult({ ...run, output: visibleOutput });

    if (run.timedOut) {
      setVerdict(null); // the output panel already explains the timeout
      return;
    }
    if (!results) {
      setVerdict({ kind: 'error' });
      return;
    }
    const names = Object.keys(results);
    const failures = names.filter((n) => !results[n]);
    if (failures.length === 0) {
      setVerdict({ kind: 'passed' });
      setAlreadyDone(true);
      await progressStore.completeStep(lessonId, 'exercise');
    } else {
      setVerdict({ kind: 'failed', passed: names.length - failures.length, total: names.length, failures });
    }
  };

  const canShowSolution = tries >= TRIES_BEFORE_SOLUTION && !alreadyDone;

  return (
    <>
      <div className="code-card">
        <div className="code-head">
          <span dir="ltr">exercise.py</span>
          <span className="flex-1" />
          <PythonStatusBadge lang={lang} />
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowHint((v) => !v)} aria-expanded={showHint}>
            {t('exercise.hint')}
          </button>
          <button type="button" className="btn btn-sm" onClick={check} disabled={running || initialCode === null}>
            {running ? t('code.running') : t('exercise.check')}
          </button>
        </div>

        {initialCode === null ? (
          <div className="min-h-[320px] bg-code" />
        ) : (
          <CodeEditor initialValue={initialCode} onChange={onChange} ariaLabel={t('code.editorLabel')} />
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
            {verdict.kind === 'error' && (
              <>
                <span className="font-semibold text-error">{t('exercise.codeError')}</span>{' '}
                {t('exercise.codeErrorHelp')}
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

            {canShowSolution && verdict.kind !== 'passed' && (
              <div className="mt-4">
                {!showSolution ? (
                  <button type="button" className="btn btn-ghost" onClick={() => setShowSolution(true)}>
                    {t('exercise.showSolution')}
                  </button>
                ) : (
                  <div className="overflow-hidden rounded-[14px]">
                    <CodeEditor initialValue={solution} readOnly ariaLabel={t('exercise.solutionLabel')} />
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {showHint && (
        <div className="note">
          {t('exercise.hintPrefix')} {renderInline(text.hint)}
        </div>
      )}
      <p className="mt-3.5 text-sm text-sub">{t('python.note')}</p>
    </>
  );
}
