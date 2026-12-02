import { useTranslations, type Lang } from '@/i18n';
import { usePythonStatus } from '@/lib/python/usePythonStatus';

/** Small text in a code card header: "Preparing Python…" → "Python ready ✓". */
export default function PythonStatusBadge({ lang }: { lang: Lang }) {
  const t = useTranslations(lang);
  const status = usePythonStatus();
  if (status === 'loading') return <span aria-live="polite">{t('python.loading')}</span>;
  if (status === 'ready') return <span aria-live="polite" className="text-success">{t('python.ready')}</span>;
  return null;
}
