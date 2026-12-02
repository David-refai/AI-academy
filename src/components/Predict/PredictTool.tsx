import CodeEditor from '@/components/CodeEditor/CodeEditor';
import PythonStatusBadge from '@/components/CodeEditor/PythonStatusBadge';
import RunOutput from '@/components/CodeEditor/RunOutput';
import { useHighlight } from '@/components/Workspace/useHighlight';
import { useTranslations, type Lang } from '@/i18n';
import { useStore } from '@/lib/lesson-state';
import { predictStore, runPredict } from './store';

interface Props {
  lessonId: string;
  code: string;
  filename: string;
  lang: Lang;
}

/** Workspace part of Predict: the code, «شغّل» (after a guess) and the output. */
export default function PredictTool({ lessonId, code, filename, lang }: Props) {
  const t = useTranslations(lang);
  const { guess, result, running } = useStore(predictStore, (s) => s);
  const highlight = useHighlight('predict');

  return (
    <div className="code-card">
      <div className="code-head">
        <span dir="ltr">{filename}</span>
        <span className="flex-1" />
        <PythonStatusBadge lang={lang} />
        {guess !== null && (
          <button type="button" className="btn btn-sm" onClick={() => runPredict(code, lessonId)} disabled={running}>
            {running ? t('code.running') : t('code.run')}
          </button>
        )}
      </div>
      <CodeEditor initialValue={code} readOnly ariaLabel={t('code.readonlyLabel')} highlightLines={highlight} />
      <RunOutput result={result} lang={lang} />
    </div>
  );
}
