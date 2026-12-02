import { useEffect } from 'react';
import CodeEditor from '@/components/CodeEditor/CodeEditor';
import McqQuestion from '@/components/Mcq/McqQuestion';
import OpenTool from '@/components/Workspace/OpenTool';
import { format, useTranslations, type Lang } from '@/i18n';
import { lessonState, useStore } from '@/lib/lesson-state';
import { investigateStore } from './store';
import type { InvestigateQuestion } from './types';

interface Props {
  code: string;
  questions: InvestigateQuestion[];
  lang: Lang;
}

/**
 * PRIMM "Investigate" — explanation-pane part: one question at a time.
 * Its lines are highlighted in the workspace code (and in the mini copy on small screens).
 */
export default function InvestigateIsland({ code, questions, lang }: Props) {
  const t = useTranslations(lang);
  const { current, answers } = useStore(investigateStore, (s) => s);

  const q = questions[current];
  const answered = answers[current] !== undefined;
  const last = current === questions.length - 1;

  // Each question highlights its own lines in the workspace.
  useEffect(() => {
    lessonState.set({ highlight: { tool: 'investigate', lines: q.lines } });
  }, [q]);

  return (
    <div>
      <div className="code-card mb-3 lg:hidden">
        <CodeEditor initialValue={code} readOnly ariaLabel={t('code.readonlyLabel')} highlightLines={q.lines} />
      </div>

      <p className="m-0 mb-1 text-[13px] text-sub">
        {format(t('investigate.position'), { current: current + 1, total: questions.length })}
      </p>
      <McqQuestion
        key={current}
        data={q}
        chosen={answers[current]}
        onChoose={(i) => investigateStore.set((s) => ({ answers: { ...s.answers, [current]: i } }))}
        lang={lang}
      />

      <div className="mt-3 flex flex-wrap items-center gap-2" aria-live="polite">
        {answered &&
          (last ? (
            <p className="m-0 font-semibold text-success">{t('investigate.done')}</p>
          ) : (
            <button type="button" className="btn btn-sm" onClick={() => investigateStore.set({ current: current + 1 })}>
              {t('investigate.next')}
            </button>
          ))}
        <OpenTool tool="investigate" lang={lang} />
      </div>
    </div>
  );
}
