import { useState } from 'react';
import CodeEditor from '@/components/CodeEditor/CodeEditor';
import PythonStatusBadge from '@/components/CodeEditor/PythonStatusBadge';
import RunOutput from '@/components/CodeEditor/RunOutput';
import { format, useTranslations, type Lang } from '@/i18n';
import { runPython, type RunResult } from '@/lib/python';

interface Props {
  code: string;
  filename: string;
  lang: Lang;
  /** false for code that runs on the learner's computer, not in the browser (no «شغّل») */
  runnable?: boolean;
  /** Offer the file as a download («نزّل check_setup.py») */
  download?: boolean;
}

/** A read-only code example with "Copy" and "Run" buttons (and "Download" when asked). */
export default function CodeExampleIsland({ code, filename, lang, runnable = true, download = false }: Props) {
  const t = useTranslations(lang);
  const [result, setResult] = useState<RunResult | null>(null);
  const [running, setRunning] = useState(false);
  const [copyLabel, setCopyLabel] = useState(t('code.copy'));

  const run = async () => {
    setRunning(true);
    setResult(await runPython(code));
    setRunning(false);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopyLabel(t('code.copied'));
    } catch {
      setCopyLabel(t('code.copyFailed'));
    }
    setTimeout(() => setCopyLabel(t('code.copy')), 1600);
  };

  return (
    <div className="code-card">
      <div className="code-head">
        <span dir="ltr">{filename}</span>
        <span className="flex-1" />
        {runnable && <PythonStatusBadge lang={lang} />}
        <button type="button" className="btn btn-ghost btn-sm" onClick={copy}>
          {copyLabel}
        </button>
        {download && (
          <a className="btn btn-sm no-underline" href={`data:text/x-python;charset=utf-8,${encodeURIComponent(`${code}\n`)}`} download={filename}>
            {format(t('setup.download'), { file: filename })}
          </a>
        )}
        {runnable && (
          <button type="button" className="btn btn-sm" onClick={run} disabled={running}>
            {running ? t('code.running') : t('code.run')}
          </button>
        )}
      </div>
      <CodeEditor initialValue={code} readOnly ariaLabel={t('code.readonlyLabel')} />
      <RunOutput result={result} lang={lang} />
    </div>
  );
}
