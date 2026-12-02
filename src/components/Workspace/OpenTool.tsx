import { useTranslations, type Lang } from '@/i18n';
import { openTool, type ToolName } from '@/lib/lesson-state';

/** Small screens only: «افتح في المحرر» switches to the code tab with this tool. */
export default function OpenTool({ tool, lang, className = '' }: { tool: ToolName; lang: Lang; className?: string }) {
  const t = useTranslations(lang);
  return (
    <button type="button" className={`btn btn-ghost btn-sm lg:hidden ${className}`} onClick={() => openTool(tool)}>
      {t('code.openInEditor')}
    </button>
  );
}
