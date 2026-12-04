import { useEffect, useRef, useState } from 'react';
import { KindChip } from '@/components/ContextBuilder/ContextParts';
import { useTranslations, type Lang } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import { progressStore } from '@/lib/progress';
import type { PromptMakeData, PromptMakeDraft } from './types';

interface Props {
  lessonId: string;
  /** Draft key, e.g. "1-2-make" */
  draftId: string;
  data: PromptMakeData;
  lang: Lang;
}

/** The draft format; a new one only if PromptMakeDraft changes shape. */
const DRAFT_VERSION = 'prompt-make-1';
/** Shorter than this is not a prompt yet */
const MIN_LENGTH = 20;

const parse = (raw: string | null): PromptMakeDraft | null => {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as Partial<PromptMakeDraft>;
    return {
      text: typeof d.text === 'string' ? d.text : '',
      checked: Array.isArray(d.checked) ? d.checked.filter((x): x is string => typeof x === 'string') : [],
      tried: d.tried === true,
    };
  } catch {
    return null;
  }
};

/**
 * «اصنع» for a prompt (lesson 1.2): write it, tick the five elements, try it in a real tool, then
 * see a sample prompt for the same task. Saved as a draft through ProgressStore on every change.
 */
export default function PromptMakeIsland({ lessonId, draftId, data, lang }: Props) {
  const t = useTranslations(lang);
  const [draft, setDraft] = useState<PromptMakeDraft>({ text: '', checked: [], tried: false });
  const loaded = useRef(false);

  useEffect(() => {
    void progressStore.getDraft(draftId, DRAFT_VERSION).then((raw) => {
      const saved = parse(raw);
      if (saved) setDraft(saved);
      loaded.current = true;
    });
  }, [draftId]);

  const update = (next: PromptMakeDraft) => {
    setDraft(next);
    if (loaded.current) void progressStore.saveDraft(draftId, DRAFT_VERSION, JSON.stringify(next));
  };

  const hasText = draft.text.trim().length >= MIN_LENGTH;
  const allChecked = data.checklist.every((c) => draft.checked.includes(c.kind));
  const toggle = (kind: string) =>
    update({ ...draft, checked: draft.checked.includes(kind) ? draft.checked.filter((k) => k !== kind) : [...draft.checked, kind] });
  const tried = () => {
    update({ ...draft, tried: true });
    void progressStore.completeStep(lessonId, 'exercise');
  };

  return (
    <div className="split">
      <div className="split-side">
        <div className="note">{renderInline(data.instruction)}</div>
        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-1 p-0 text-[13px] font-semibold">{t('make.check')}</legend>
          <div className="flex flex-col gap-1.5">
            {data.checklist.map((c) => (
              <label key={c.kind} className="flex cursor-pointer items-start gap-2 text-[14px]">
                <input type="checkbox" className="mt-1" checked={draft.checked.includes(c.kind)} onChange={() => toggle(c.kind)} />
                <span>
                  <KindChip kind={c.kind} lang={lang} /> {renderInline(c.text)}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <p className="m-0 text-[13.5px] text-sub">{renderInline(data.askFirst)}</p>
      </div>

      <div className="card flex flex-col gap-2 p-4">
        <label htmlFor={`${draftId}-text`} className="text-[12.5px] text-sub">
          {data.label ?? t('make.label')}
        </label>
        <textarea
          id={`${draftId}-text`}
          className="prompt-input"
          dir="auto"
          value={draft.text}
          placeholder={t('make.placeholder')}
          onChange={(e) => update({ ...draft, text: e.target.value })}
        />
        <p className="m-0 text-[12.5px] text-sub">{t('make.saved')}</p>
        <p className="m-0 text-[14px]">{renderInline(data.tryIt)}</p>
        {draft.tried ? (
          <div className="flex flex-col gap-1.5" aria-live="polite">
            <p className="m-0 font-semibold text-success">{t('make.done')}</p>
            <p className="m-0 text-[13px] font-semibold">{t('make.sample')}</p>
            <pre className="prompt-sample" dir="auto">
              {data.sample.prompt}
            </pre>
            <p className="m-0 text-[13.5px] text-sub">{renderInline(data.sample.note)}</p>
          </div>
        ) : (
          <div>
            <button type="button" className="btn btn-sm" disabled={!hasText || !allChecked} onClick={tried}>
              {t('make.tried')}
            </button>
            {(!hasText || !allChecked) && (
              <p className="mt-1.5 mb-0 text-[13px] text-sub">{!hasText ? t('make.needText') : t('make.needAll')}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
