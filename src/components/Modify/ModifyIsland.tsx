import { useState } from 'react';
import McqQuestion from '@/components/Mcq/McqQuestion';
import { useTranslations, type Lang } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import { progressStore } from '@/lib/progress';
import ModifyEditor from './ModifyEditor';
import type { ModifyText } from './types';

interface Props {
  lessonId: string;
  draftId: string; // "2-1-modify"
  /** Fingerprint of `code`: a draft saved for another version is ignored */
  draftVersion: string;
  code: string;
  check: string;
  filename: string;
  text: ModifyText;
  lang: Lang;
}

/**
 * PRIMM "Modify", split card: instruction (and, once the check passes, the "what changed,
 * and why?" question that completes the step) beside the editor.
 */
export default function ModifyIsland({ lessonId, draftId, draftVersion, code, check, filename, text, lang }: Props) {
  const t = useTranslations(lang);
  const [passed, setPassed] = useState(false);
  const [why, setWhy] = useState<number | undefined>(undefined);

  const choose = (i: number) => {
    setWhy(i);
    void progressStore.completeStep(lessonId, 'modify');
  };

  return (
    <div className="split">
      <div className="split-side">
        <div className="note">{renderInline(text.instruction)}</div>
        {passed && (
          <McqQuestion data={text.reflection} prefix={t('modify.why')} chosen={why} onChoose={choose} lang={lang} />
        )}
      </div>
      <ModifyEditor
        draftId={draftId}
        draftVersion={draftVersion}
        code={code}
        check={check}
        filename={filename}
        checks={text.checks}
        lang={lang}
        onPassed={() => setPassed(true)}
      />
    </div>
  );
}
