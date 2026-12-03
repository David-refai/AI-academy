import { useEffect, useId, useRef, useState } from 'react';
import { EditorView } from '@codemirror/view';
import { useTranslations, type Lang } from '@/i18n';
import { progressStore } from '@/lib/progress';

interface Props {
  sectionId: string;
  sectionTitle: string;
  lang: Lang;
}

/**
 * The section's editor (the first editable one, else the first), read straight from the page,
 * so no island has to share its state. Null if the section has no editor yet.
 */
function sectionEditor(sectionId: string): EditorView | null {
  const editors = Array.from(document.querySelectorAll<HTMLElement>(`#${CSS.escape(sectionId)} .cm-editor`));
  const views = editors.map((el) => EditorView.findFromDOM(el)).filter((v): v is EditorView => v !== null);
  return views.find((v) => v.contentDOM.isContentEditable) ?? views[0] ?? null;
}

/**
 * «هذا غير واضح» (docs/LESSON_TEMPLATE.md, DESIGN.md): a small button at the top of a section that
 * opens a card to write a note. In a section with an editor, the current code is attached unless
 * the learner unticks it. Notes are saved through ProgressStore and exported from the home page.
 */
export default function UnclearButton({ sectionId, sectionTitle, lang }: Props) {
  const t = useTranslations(lang);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [hasEditor, setHasEditor] = useState(false);
  const [attach, setAttach] = useState(true);
  const [saved, setSaved] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const cardId = useId();

  // 1. On open: focus the field and see whether the section has an editor to attach.
  useEffect(() => {
    if (!open) return;
    // A code card is in the HTML from the start, even before its editor island has loaded.
    setHasEditor(document.querySelector(`#${CSS.escape(sectionId)} .code-card`) !== null);
    field.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onClick = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, [open, sectionId]);

  // 2. «حُفظت ملاحظتك ✓» shows for a moment, then the button comes back.
  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(false), 2500);
    return () => clearTimeout(timer);
  }, [saved]);

  const save = async () => {
    const note = text.trim();
    if (!note) return;
    // The lesson id comes from the page (LessonLayout's <main data-lesson="1.1">).
    const lessonId = document.querySelector<HTMLElement>('[data-lesson]')?.dataset.lesson ?? '';
    const code = attach && hasEditor ? sectionEditor(sectionId)?.state.doc.toString() : undefined;
    await progressStore.addNote({ lessonId, sectionId, sectionTitle, text: note, ...(code ? { code } : {}) });
    setText('');
    setOpen(false);
    setSaved(true);
  };

  return (
    <div ref={box} className="unclear">
      {saved ? (
        <span className="unclear-saved" role="status">
          {t('unclear.saved')}
        </span>
      ) : (
        <button
          type="button"
          className="unclear-btn"
          aria-expanded={open}
          aria-controls={cardId}
          onClick={() => setOpen((v) => !v)}
        >
          {t('unclear.button')}
        </button>
      )}
      {open && (
        <div id={cardId} className="unclear-card card shadow-soft" role="dialog" aria-label={t('unclear.title')}>
          <label className="block text-[13px] font-semibold" htmlFor={`${cardId}-text`}>
            {t('unclear.title')}
          </label>
          <textarea
            id={`${cardId}-text`}
            ref={field}
            rows={3}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={t('unclear.placeholder')}
            className="unclear-field"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) void save();
            }}
          />
          {hasEditor && (
            <label className="mt-1.5 flex items-center gap-2 text-[13px] text-sub">
              <input type="checkbox" checked={attach} onChange={(e) => setAttach(e.target.checked)} />
              {t('unclear.attachCode')}
            </label>
          )}
          <div className="mt-2.5 flex gap-2">
            <button type="button" className="btn btn-sm" onClick={() => void save()} disabled={!text.trim()}>
              {t('unclear.save')}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>
              {t('unclear.cancel')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
