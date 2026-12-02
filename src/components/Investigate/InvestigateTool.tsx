import CodeEditor from '@/components/CodeEditor/CodeEditor';
import { useHighlight } from '@/components/Workspace/useHighlight';
import { useTranslations, type Lang } from '@/i18n';

interface Props {
  code: string;
  filename: string;
  lang: Lang;
}

/** Workspace part of Investigate: the code with the current question's lines highlighted. */
export default function InvestigateTool({ code, filename, lang }: Props) {
  const t = useTranslations(lang);
  const highlight = useHighlight('investigate');
  return (
    <div className="code-card">
      <div className="code-head">
        <span dir="ltr">{filename}</span>
      </div>
      <CodeEditor initialValue={code} readOnly ariaLabel={t('code.readonlyLabel')} highlightLines={highlight} />
    </div>
  );
}
