import { useState } from 'react';
import McqQuestion from '@/components/Mcq/McqQuestion';
import OpenTool from '@/components/Workspace/OpenTool';
import { useTranslations, type Lang } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import { useStore } from '@/lib/lesson-state';
import { progressStore } from '@/lib/progress';
import { modifyStore } from './store';
import type { ModifyText } from './types';

interface Props {
  lessonId: string;
  text: ModifyText;
  lang: Lang;
}

/**
 * PRIMM "Modify" — explanation-pane part: the precise instruction, then (once the
 * workspace check passes) the "what changed, and why?" question that completes the step.
 */
export default function ModifyIsland({ lessonId, text, lang }: Props) {
  const t = useTranslations(lang);
  const passed = useStore(modifyStore, (s) => s.passed);
  const [why, setWhy] = useState<number | undefined>(undefined);

  const choose = (i: number) => {
    setWhy(i);
    void progressStore.completeStep(lessonId, 'modify');
  };

  return (
    <div>
      <div className="note">{renderInline(text.instruction)}</div>
      <OpenTool tool="modify" lang={lang} />
      {passed && (
        <div className="mt-4">
          <p className="m-0 mb-1 text-[13px] font-semibold text-success">{t('modify.done')}</p>
          <McqQuestion data={text.reflection} prefix={t('modify.why')} chosen={why} onChoose={choose} lang={lang} />
        </div>
      )}
    </div>
  );
}
