import { useEffect, useRef, useState } from 'react';
import { KindChip } from '@/components/ContextBuilder/ContextParts';
import { format, useTranslations, type Lang, type TranslationKey } from '@/i18n';
import { renderInline } from '@/lib/inline-markup';
import { progressStore } from '@/lib/progress';
import { BODY_MAX_LINES, checkSkill, DESCRIPTION_MAX, NAME_MAX, SKILL_FILE_NAME, SKILL_RULES } from '@/lib/skill-md';
import { makeZip } from '@/lib/zip';
import type { SkillMakeData, SkillMakeDraft } from './types';

interface Props {
  lessonId: string;
  /** Draft key, e.g. "1-5-make" */
  draftId: string;
  data: SkillMakeData;
  lang: Lang;
}

/** The draft format; a new one only if SkillMakeDraft changes shape. */
const DRAFT_VERSION = 'skill-make-1';

const parse = (raw: string | null): SkillMakeDraft | null => {
  if (!raw) return null;
  try {
    const d = JSON.parse(raw) as Partial<SkillMakeDraft>;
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
 * «اصنع» for a Skill (lesson 1.5): write SKILL.md, see the checks the browser can do, tick the five
 * elements, download the folder as a ZIP (the folder at its root, as Claude's upload asks), try it in
 * a real tool, then see a sample. Saved as a draft through ProgressStore on every change.
 */
export default function SkillMakeIsland({ lessonId, draftId, data, lang }: Props) {
  const t = useTranslations(lang);
  const [draft, setDraft] = useState<SkillMakeDraft>({ text: data.template, checked: [], tried: false });
  const loaded = useRef(false);

  useEffect(() => {
    void progressStore.getDraft(draftId, DRAFT_VERSION).then((raw) => {
      const saved = parse(raw);
      if (saved) setDraft(saved);
      loaded.current = true;
    });
  }, [draftId]);

  const update = (next: SkillMakeDraft) => {
    setDraft(next);
    if (loaded.current) void progressStore.saveDraft(draftId, DRAFT_VERSION, JSON.stringify(next));
  };

  const rules = checkSkill(draft.text, data.folder);
  const valid = SKILL_RULES.every((r) => rules[r]);
  const allChecked = data.checklist.every((c) => draft.checked.includes(c.kind));
  const toggle = (kind: string) =>
    update({ ...draft, checked: draft.checked.includes(kind) ? draft.checked.filter((k) => k !== kind) : [...draft.checked, kind] });
  const tried = () => {
    update({ ...draft, tried: true });
    void progressStore.completeStep(lessonId, 'exercise');
  };

  const download = () => {
    const zip = makeZip([{ path: `${data.folder}/` }, { path: `${data.folder}/${SKILL_FILE_NAME}`, text: draft.text }]);
    const url = URL.createObjectURL(new Blob([zip], { type: 'application/zip' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${data.folder}.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const values = { name: data.folder, nameMax: NAME_MAX, descMax: DESCRIPTION_MAX, lines: BODY_MAX_LINES };

  return (
    <div className="split">
      <div className="split-side">
        <div className="note">{renderInline(data.instruction)}</div>
        <fieldset className="m-0 border-0 p-0">
          <legend className="mb-1 p-0 text-[13px] font-semibold">{t('skillMake.check')}</legend>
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
        <label htmlFor={`${draftId}-text`} className="text-[12.5px] text-sub" dir="ltr">
          {data.folder}/{SKILL_FILE_NAME}
        </label>
        <textarea
          id={`${draftId}-text`}
          className="prompt-input skill-input"
          dir="auto"
          spellCheck={false}
          value={draft.text}
          onChange={(e) => update({ ...draft, text: e.target.value })}
        />
        <p className="m-0 text-[12.5px] text-sub">{t('make.saved')}</p>
        <ul className="m-0 flex list-none flex-col gap-0.5 p-0 text-[13px]" aria-live="polite">
          {SKILL_RULES.map((r) => (
            <li key={r} className={rules[r] ? 'text-success' : 'text-sub'}>
              <span aria-hidden="true">{rules[r] ? '✓' : '✗'}</span> {renderInline(format(t(`skillMake.rule.${r}` as TranslationKey), values))}
              <span className="sr-only"> {rules[r] ? t('ctx.goalMet') : t('ctx.goalNotMet')}</span>
            </li>
          ))}
        </ul>
        <div>
          <button type="button" className="btn btn-ghost btn-sm" disabled={!valid} onClick={download}>
            {format(t('skillMake.download'), { file: `${data.folder}.zip` })}
          </button>
          {!valid && <p className="mt-1.5 mb-0 text-[13px] text-sub">{t('skillMake.needValid')}</p>}
        </div>
        <p className="m-0 text-[14px]">{renderInline(data.tryIt)}</p>
        {draft.tried ? (
          <div className="flex flex-col gap-1.5" aria-live="polite">
            <p className="m-0 font-semibold text-success">{t('make.done')}</p>
            <p className="m-0 text-[13px] font-semibold">{t('skillMake.sample')}</p>
            <pre className="prompt-sample" dir="auto">
              {data.sample.skill}
            </pre>
            <p className="m-0 text-[13.5px] text-sub">{renderInline(data.sample.note)}</p>
          </div>
        ) : (
          <div>
            <button type="button" className="btn btn-sm" disabled={!valid || !allChecked} onClick={tried}>
              {t('make.tried')}
            </button>
            {valid && !allChecked && <p className="mt-1.5 mb-0 text-[13px] text-sub">{t('make.needAll')}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
