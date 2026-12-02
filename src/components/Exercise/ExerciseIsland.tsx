import { useEffect, useState } from 'react';
import CodeEditor from '@/components/CodeEditor/CodeEditor';
import PythonStatusBadge from '@/components/CodeEditor/PythonStatusBadge';
import RunOutput from '@/components/CodeEditor/RunOutput';
import ParsonsIsland from '@/components/Parsons/ParsonsIsland';
import { format, useTranslations, type Lang } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import { replaceFunction } from '@/lib/parsons';
import { progressStore } from '@/lib/progress';
import { runPython, type RunResult } from '@/lib/python';
import { parseResults, visibleOutput } from '@/lib/python/results';
import type { ExerciseText } from './types';

interface Props {
  exerciseId: string; // "1-1"
  lessonId: string; // "1.1"
  starter: string;
  solution: string;
  tests: string;
  text: ExerciseText;
  /** "Order the lines" help: the solution's function lines and a starting shuffle. */
  parsons: { lines: string[]; order: number[] } | null;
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
const hasBlank = (code: string) =>
  code.split('\n').some((line) => line.split('#')[0].includes(BLANK));
const TRIES_BEFORE_SOLUTION = 2;

/**
 * PRIMM "Make". Help comes in order: Hint → Order the lines → Show solution (after 2 tries).
 */
export default function ExerciseIsland({ exerciseId, lessonId, starter, solution, tests, text, parsons, lang }: Props) {
  const t = useTranslations(lang);
  const [initialCode, setInitialCode] = useState<string | null>(null);
  const [editorKey, setEditorKey] = useState(0);
  const [code, setCode] = useState('');
  const [result, setResult] = useState<RunResult | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [running, setRunning] = useState(false);
  const [tries, setTries] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [showParsons, setShowParsons] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [alreadyDone, setAlreadyDone] = useState(false);

  // 1. Restore the learner's draft (through ProgressStore, never localStorage directly).
  useEffect(() => {
    let alive = true;
    Promise.all([progressStore.getDraft(exerciseId), progressStore.getLesson(lessonId)]).then(([draft, progress]) => {
      if (!alive) return;
      setInitialCode(draft ?? starter);
      setCode(draft ?? starter);
      setAlreadyDone(progress.completedSteps.includes('exercise'));
    });
    return () => {
      alive = false;
    };
  }, [exerciseId, lessonId, starter]);

  const onChange = (next: string) => {
    setCode(next);
    void progressStore.saveDraft(exerciseId, next);
  };

  const replaceCode = (next: string) => {
    setInitialCode(next);
    setEditorKey((k) => k + 1);
    onChange(next);
  };

  // 2. «Run»: just run the code, no tests.
  const run = async () => {
    setRunning(true);
    setResult(await runPython(code));
    setRunning(false);
  };

  // 3. «Check»: run with the tests appended, then read the "__R__" line.
  const check = async () => {
    if (hasBlank(code)) {
      setVerdict({ kind: 'blank' });
      return;
    }
    setRunning(true);
    const r = await runPython(`${code}\n\n${tests}`);
    setRunning(false);
    setTries((n) => n + 1);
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
          <button type="button" className="btn btn-ghost btn-sm" onClick={run} disabled={running || initialCode === null}>
            {t('code.run')}
          </button>
          <button type="button" className="btn btn-sm" onClick={check} disabled={running || initialCode === null}>
            {running ? t('code.running') : t('code.check')}
          </button>
        </div>

        {initialCode === null ? (
          <div className="min-h-[320px] bg-code" />
        ) : (
          <CodeEditor key={editorKey} initialValue={initialCode} onChange={onChange} ariaLabel={t('code.editorLabel')} />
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

      {/* 4. Help, in order of how much it gives away */}
      <div className="mt-3.5 flex flex-wrap gap-2.5">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowHint((v) => !v)} aria-expanded={showHint}>
          {t('exercise.hint')}
        </button>
        {parsons && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setShowParsons((v) => !v)}
            aria-expanded={showParsons}
          >
            {t('parsons.open')}
          </button>
        )}
        {canShowSolution && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowSolution(true)} disabled={showSolution}>
            {t('exercise.showSolution')}
          </button>
        )}
      </div>

      {showHint && (
        <div className="note">
          {t('exercise.hintPrefix')} {renderInline(text.hint)}
        </div>
      )}

      {showParsons && parsons && (
        <ParsonsIsland
          lines={parsons.lines}
          initialOrder={parsons.order}
          lang={lang}
          onUse={(lines) => {
            replaceCode(replaceFunction(code, lines));
            setShowParsons(false);
          }}
        />
      )}

      {showSolution && canShowSolution && (
        <div className="code-card">
          <div className="code-head">{t('exercise.solutionLabel')}</div>
          <CodeEditor initialValue={solution} readOnly ariaLabel={t('exercise.solutionLabel')} />
        </div>
      )}

      <p className="mt-3.5 text-sm text-sub">{t('python.note')}</p>
    </>
  );
}
