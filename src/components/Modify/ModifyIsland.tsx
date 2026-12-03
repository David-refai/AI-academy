import { useState } from 'react';
import McqQuestion from '@/components/Mcq/McqQuestion';
import { useTranslations, type Lang } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import { progressStore } from '@/lib/progress';
import ModifyEditor from './ModifyEditor';
import type { ModifyText } from './types';

interface Props {
  lessonId: string;
  draftId: string; // "1-1-modify"
  code: string;
  check: string;
  filename: string;
  text: ModifyText;
  lang: Lang;
}

/**
 * PRIMM "Modify": the precise instruction, the editor, then (once the check passes)
 * the "what changed, and why?" question that completes the step.
 */
export default function ModifyIsland({ lessonId, draftId, code, check, filename, text, lang }: Props) {
  const t = useTranslations(lang);
  const [passed, setPassed] = useState(false);
  const [why, setWhy] = useState<number | undefined>(undefined);

  const choose = (i: number) => {
    setWhy(i);
    void progressStore.completeStep(lessonId, 'modify');
  };

  return (
    <div>
      <div className="note">{renderInline(text.instruction)}</div>
      <ModifyEditor
        draftId={draftId}
        code={code}
        check={check}
        filename={filename}
        checks={text.checks}
        lang={lang}
        onPassed={() => setPassed(true)}
      />
      {passed && (
        <div className="mt-4">
          <McqQuestion data={text.reflection} prefix={t('modify.why')} chosen={why} onChoose={choose} lang={lang} />
        </div>
      )}
    </div>
  );
}
