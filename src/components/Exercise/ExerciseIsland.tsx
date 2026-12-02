import { useState } from 'react';
import CodeEditor from '@/components/CodeEditor/CodeEditor';
import ParsonsIsland from '@/components/Parsons/ParsonsIsland';
import OpenTool from '@/components/Workspace/OpenTool';
import { useTranslations, type Lang } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import { openTool, useStore } from '@/lib/lesson-state';
import { replaceFunction } from '@/lib/parsons';
import { exerciseStore, replaceExerciseCode } from './store';
import type { ExerciseText } from './types';

interface Props {
  solution: string;
  text: ExerciseText;
  /** "Order the lines" help: the solution's function lines and a starting shuffle. */
  parsons: { lines: string[]; order: number[] } | null;
  lang: Lang;
}

const TRIES_BEFORE_SOLUTION = 2;

/**
 * PRIMM "Make" — explanation-pane part: help, in order of how much it gives away:
 * Hint → Order the lines → Show solution (after 2 checks). The editor is in the workspace.
 */
export default function ExerciseIsland({ solution, text, parsons, lang }: Props) {
  const t = useTranslations(lang);
  const { tries, done, code } = useStore(exerciseStore, (s) => s);
  const [showHint, setShowHint] = useState(false);
  const [showParsons, setShowParsons] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const canShowSolution = tries >= TRIES_BEFORE_SOLUTION && !done;

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        <OpenTool tool="exercise" lang={lang} />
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
            if (code !== null) replaceExerciseCode(replaceFunction(code, lines));
            setShowParsons(false);
            openTool('exercise');
          }}
        />
      )}

      {showSolution && canShowSolution && (
        <div className="code-card mt-3">
          <div className="code-head">{t('exercise.solutionLabel')}</div>
          <CodeEditor initialValue={solution} readOnly ariaLabel={t('exercise.solutionLabel')} />
        </div>
      )}
    </div>
  );
}
