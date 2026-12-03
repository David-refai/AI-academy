import { useEffect, useState, type ReactNode } from 'react';
import { useTranslations, type Lang } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import { OS_LIST } from '@/lib/os-tabs';
import { progressStore } from '@/lib/progress';
import type { PerOs, TerminalPredictItem } from './types';

interface Props {
  lessonId: string;
  data: TerminalPredictItem;
  /** Position of this item in the lesson's file, and how many items the file has */
  item: number;
  count: number;
  lang: Lang;
}

/** Items finished on this page, shared by every TerminalPredict island (one module instance). */
const finished = new Set<string>();

/** Windows commands are typed in PowerShell (LESSON_TEMPLATE.md «دروس التثبيت»). */
const SHELL = { mac: 'Terminal', windows: 'PowerShell', linux: 'Terminal' } as const;

/**
 * Pick a prediction → the command appears → run it in your own terminal → «شغّلته» shows what
 * you should see, marks your prediction and explains. Per-system texts follow the page's
 * Mac · Windows · Linux choice (src/lib/pref-tabs.ts).
 */
export default function TerminalPredictIsland({ lessonId, data, item, count, lang }: Props) {
  const t = useTranslations(lang);
  const [chosen, setChosen] = useState<number | null>(null);
  const [ran, setRan] = useState(false);

  // Tabs drawn by this island get their selected state from the page.
  useEffect(() => {
    document.dispatchEvent(new Event('pref-tabs:sync'));
  }, [chosen, ran]);

  const run = () => {
    setRan(true);
    finished.add(`${lessonId}:${item}`);
    const all = Array.from({ length: count }, (_, i) => finished.has(`${lessonId}:${i}`)).every(Boolean);
    if (all) void progressStore.completeStep(lessonId, 'predict');
  };

  /** One block per system (with tabs), or a single block when the text is the same everywhere. */
  const perOs = (value: PerOs, block: (text: string, os: (typeof OS_LIST)[number] | null) => ReactNode) =>
    typeof value === 'string' ? (
      block(value, null)
    ) : (
      <div className="os-tabs my-2">
        <div className="os-tablist" data-os-tablist role="tablist" aria-label={t('os.label')}>
          {OS_LIST.map((os) => (
            <button key={os} type="button" role="tab" className="os-tab" data-os-tab={os} tabIndex={-1}>
              {t(`os.${os}`)}
            </button>
          ))}
        </div>
        {OS_LIST.map((os) => (
          <div key={os} className="os-panel" role="tabpanel" data-os-panel={os}>
            <p className="os-panel-label">{t(`os.${os}`)}</p>
            {block(value[os], os)}
          </div>
        ))}
      </div>
    );

  const optionClass = (i: number) => {
    if (!ran) return chosen === i ? 'opt is-chosen' : 'opt';
    if (i === data.answer) return 'opt is-right';
    return chosen === i ? 'opt is-wrong' : 'opt';
  };

  return (
    <div className="card my-4 p-4">
      <p className="m-0 mb-1 text-[12.5px] font-semibold text-sub">{t('predict.badge')}</p>
      <p className="m-0 mb-2 font-semibold">{renderInline(data.question)}</p>
      <div className="flex flex-col gap-1.5" role="group" aria-label={data.question}>
        {data.options.map((o, i) => (
          <button key={i} type="button" className={optionClass(i)} onClick={() => setChosen(i)} disabled={ran} aria-pressed={chosen === i}>
            {renderInline(o.text)}
          </button>
        ))}
      </div>

      {chosen === null ? (
        <p className="mt-3 mb-0 text-[13.5px] text-sub">{t('tpredict.chooseFirst')}</p>
      ) : (
        <>
          <p className="mt-4 mb-0 text-[14px] font-semibold">{t('tpredict.run')}</p>
          {perOs(data.command, (text, os) => (
            <div className="code-card">
              <div className="code-head">
                <span dir="ltr">{os ? SHELL[os] : 'Terminal'}</span>
              </div>
              <pre className="term-cmd">{text}</pre>
            </div>
          ))}
          {!ran && (
            <button type="button" className="btn btn-sm mt-1" onClick={run}>
              {t('tpredict.ran')}
            </button>
          )}
        </>
      )}

      {ran && (
        <div className="mt-3" aria-live="polite">
          <p className={`m-0 font-semibold ${chosen === data.answer ? 'text-success' : 'text-error'}`}>
            {chosen === data.answer ? t('tpredict.right') : t('tpredict.wrong')}
          </p>
          <p className="mt-2 mb-0 text-[14px] font-semibold">{t('tpredict.expected')}</p>
          {perOs(data.output, (text) => (
            <pre className="term-out code-card m-0">{text}</pre>
          ))}
          <p className="mt-2 mb-0 text-[14.5px]">{renderInline(data.explanation)}</p>
        </div>
      )}
    </div>
  );
}
