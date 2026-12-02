import { useTranslations, type Lang } from '@/i18n';
import type { RunResult } from '@/lib/python';

/** The output panel under a code card: printed text, an error, or a timeout message. */
export default function RunOutput({ result, lang }: { result: RunResult | null; lang: Lang }) {
  const t = useTranslations(lang);
  if (!result) return null;

  if (result.timedOut) return <pre className="code-out is-error">{t('python.timeout')}</pre>;
  if (!result.ok) {
    const text = [result.output.trim(), result.error ?? t('python.error')].filter(Boolean).join('\n');
    return <pre className="code-out is-error">{text}</pre>;
  }
  return <pre className="code-out">{result.output.trim() || t('code.noOutput')}</pre>;
}
