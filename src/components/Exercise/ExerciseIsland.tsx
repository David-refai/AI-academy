import { useEffect, useState, type ReactNode } from 'react';
import CodeEditor from '@/components/CodeEditor/CodeEditor';
import McqQuestion from '@/components/Mcq/McqQuestion';
import type { McqData } from '@/components/Mcq/types';
import ParsonsIsland from '@/components/Parsons/ParsonsIsland';
import { useTranslations, type Lang } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import { replaceFunction } from '@/lib/parsons';
import { progressStore } from '@/lib/progress';
import ExerciseEditor from './ExerciseEditor';
import type { ExerciseText } from './types';

interface Props {
  exerciseId: string; // "2-1"
  lessonId: string; // "2.1"
  starter: string;
  /** Fingerprint of `starter`: a draft saved for another version of the exercise is ignored */
  draftVersion: string;
  /** The lesson's code file name, shown in the editor header ("tiny_llm.py") */
  filename: string;
  tests: string;
  solution: string;
  text: ExerciseText;
  /** «اختر الصحيح» help for a one-blank exercise (null otherwise). */
  choices: McqData | null;
  /** «رتّب السطور» help for a whole function: the solution's function lines and a starting shuffle. */
  parsons: { lines: string[]; order: number[] } | null;
  lang: Lang;
  /** The task from the MDX, shown at the top of the questions column */
  children?: ReactNode;
}

const TRIES_BEFORE_SOLUTION = 2;
const BLANK = '____';

/** Put `answer` in the first blank outside a comment. */
function fillBlank(code: string, answer: string): string {
  const lines = code.split('\n');
  const i = lines.findIndex((l) => l.split('#')[0].includes(BLANK));
  if (i >= 0) lines[i] = lines[i].replace(BLANK, answer);
  return lines.join('\n');
}

/** "`options.get`" → "options.get" */
const plainCode = (text: string) => text.replace(/`/g, '').trim();

/**
 * PRIMM "Make", split card: the task and help (in order of how much it gives away:
 * Hint → «اختر الصحيح» (one blank) or «رتّب السطور» (a whole function) → Show solution after
 * 2 checks) beside the editor and its results.
 */
export default function ExerciseIsland({
  exerciseId,
  lessonId,
  starter,
  draftVersion,
  filename,
  tests,
  solution,
  text,
  choices,
  parsons,
  lang,
  children,
}: Props) {
  const t = useTranslations(lang);
  const [code, setCode] = useState<string | null>(null);
  const [editorKey, setEditorKey] = useState(0);
  const [tries, setTries] = useState(0);
  const [done, setDone] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showParsons, setShowParsons] = useState(false);
  const [showChoices, setShowChoices] = useState(false);
  const [chosen, setChosen] = useState<number | undefined>(undefined);
  const [showSolution, setShowSolution] = useState(false);
  const canShowSolution = tries >= TRIES_BEFORE_SOLUTION && !done;

  // 1. Restore the learner's draft (through ProgressStore, never localStorage directly).
  useEffect(() => {
    let alive = true;
    Promise.all([progressStore.getDraft(exerciseId, draftVersion), progressStore.getLesson(lessonId)]).then(([draft, progress]) => {
      if (!alive) return;
      setCode(draft ?? starter);
      setDone(progress.completedSteps.includes('exercise'));
    });
    return () => {
      alive = false;
    };
  }, [exerciseId, draftVersion, lessonId, starter]);

  const save = (next: string) => {
    setCode(next);
    void progressStore.saveDraft(exerciseId, draftVersion, next);
  };

  return (
    <div className="split">
      <div className="split-side">
        {children && <div className="text-[14.5px]">{children}</div>}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowHint((v) => !v)} aria-expanded={showHint}>
            {t('exercise.hint')}
          </button>
          {choices && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setShowChoices((v) => !v)}
              aria-expanded={showChoices}
            >
              {t('exercise.choose')}
            </button>
          )}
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

        {showChoices && choices && (
          <div className="note">
            <McqQuestion
              data={choices}
              chosen={chosen}
              lang={lang}
              keepAnswerHidden
              onChoose={(i) => {
                setChosen(i);
                // The right option goes into the blank (remount the editor with the new code).
                if (i === choices.answer && code !== null) {
                  save(fillBlank(code, plainCode(choices.options[i].text)));
                  setEditorKey((k) => k + 1);
                }
              }}
            />
            {chosen !== undefined && chosen !== choices.answer && (
              <button type="button" className="btn btn-ghost btn-sm mt-2" onClick={() => setChosen(undefined)}>
                {t('exercise.chooseAgain')}
              </button>
            )}
          </div>
        )}

        {showParsons && parsons && (
          <ParsonsIsland
            lines={parsons.lines}
            initialOrder={parsons.order}
            lang={lang}
            onUse={(lines) => {
              // The arranged function replaces the one in the editor (remount with the new code).
              if (code !== null) {
                save(replaceFunction(code, lines));
                setEditorKey((k) => k + 1);
              }
              setShowParsons(false);
            }}
          />
        )}
      </div>
      <div>
        <ExerciseEditor
          lessonId={lessonId}
          code={code}
          editorKey={editorKey}
          onChange={save}
          starter={starter}
          filename={filename}
          onChecked={(passed) => {
            setTries((n) => n + 1);
            if (passed) setDone(true);
          }}
          tests={tests}
          text={text}
          lang={lang}
        />
        {showSolution && canShowSolution && (
          <div className="code-card mt-3">
            <div className="code-head">{t('exercise.solutionLabel')}</div>
            <CodeEditor initialValue={solution} readOnly ariaLabel={t('exercise.solutionLabel')} />
          </div>
        )}
      </div>
    </div>
  );
}
