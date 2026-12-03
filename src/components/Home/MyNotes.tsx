import { useEffect, useState } from 'react';
import { format, useTranslations, type Lang } from '@/i18n';
import { progressStore, type LessonNote } from '@/lib/progress';
import type { HomeLesson } from '@/lib/units';

interface Props {
  /** Every lesson of the curriculum, for titles and links */
  lessons: HomeLesson[];
  lang: Lang;
}

/** "2026-12-03 19:20" in the learner's own time zone */
function localTime(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * «ملاحظاتي» row in the continue card (docs/DESIGN.md): count · Copy as Markdown · Show.
 * Hidden while there are no notes. The Markdown groups notes by lesson, each note with its
 * section, date, a link to the section and the attached code.
 */
export default function MyNotes({ lessons, lang }: Props) {
  const t = useTranslations(lang);
  const [notes, setNotes] = useState<LessonNote[]>([]);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);

  useEffect(() => {
    const refresh = () => progressStore.getNotes().then(setNotes);
    void refresh();
    return progressStore.subscribe((id) => {
      if (id === 'notes' || id === '*') void refresh();
    });
  }, []);

  if (notes.length === 0) return null;

  const lessonOf = (id: string) => lessons.find((l) => l.id === id);
  const sectionHref = (n: LessonNote) => {
    const href = lessonOf(n.lessonId)?.href;
    return href ? `${href}#${n.sectionId}` : null;
  };

  const markdown = () => {
    const out = [`# ${t('notes.mdTitle')}`];
    const byLesson = new Map<string, LessonNote[]>();
    for (const n of notes) byLesson.set(n.lessonId, [...(byLesson.get(n.lessonId) ?? []), n]);
    // Lessons in curriculum order ("1.10" after "1.2"), notes in the order they were written.
    const lessonOrder = (id: string) => id.split('.').reduce((n, part) => n * 1000 + Number(part), 0);
    for (const [lessonId, list] of [...byLesson].sort((a, b) => lessonOrder(a[0]) - lessonOrder(b[0]))) {
      out.push('', `## ${format(t('notes.mdLesson'), { id: lessonId, title: lessonOf(lessonId)?.title ?? '' })}`);
      for (const n of [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt))) {
        const href = sectionHref(n);
        out.push('', `### ${n.sectionTitle} · ${localTime(n.createdAt)}`);
        if (href) out.push(`${window.location.origin}${href}`);
        out.push('', n.text);
        if (n.code) out.push('', t('notes.mdCode'), '```python', n.code.trimEnd(), '```');
      }
    }
    return out.join('\n') + '\n';
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(markdown());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setOpen(true); // clipboard blocked: at least show the notes
    }
  };

  return (
    <div className="mt-4 border-t border-line pt-3 text-[13.5px]">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-semibold">{format(t('notes.count'), { n: notes.length })}</span>
        <span className="flex-1" />
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => void copy()}>
          {copied ? t('notes.copied') : t('notes.copy')}
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          {open ? t('notes.hide') : t('notes.show')}
        </button>
      </div>
      {open && (
        <ul className="m-0 mt-3 grid list-none gap-2 p-0">
          {[...notes].reverse().map((n) => {
            const href = sectionHref(n);
            return (
              <li key={n.id} className="rounded-[10px] bg-alt px-3 py-2.5">
                <div className="flex flex-wrap items-baseline gap-x-2 text-[12.5px] text-sub">
                  {href ? (
                    <a href={href} className="font-semibold text-accent no-underline hover:underline">
                      {n.lessonId} · {n.sectionTitle}
                    </a>
                  ) : (
                    <span className="font-semibold">
                      {n.lessonId} · {n.sectionTitle}
                    </span>
                  )}
                  <span dir="ltr" className="tabular-nums">
                    {localTime(n.createdAt)}
                  </span>
                  <span className="flex-1" />
                  <button
                    type="button"
                    className={`rounded px-1.5 text-[12.5px] ${confirming === n.id ? 'font-semibold text-error' : 'text-sub hover:text-error'}`}
                    onClick={() => {
                      if (confirming === n.id) {
                        void progressStore.deleteNote(n.id);
                        setConfirming(null);
                      } else setConfirming(n.id);
                    }}
                    onBlur={() => setConfirming((c) => (c === n.id ? null : c))}
                  >
                    {confirming === n.id ? t('notes.confirmDelete') : t('notes.delete')}
                  </button>
                </div>
                <p className="m-0 mt-1 whitespace-pre-wrap">{n.text}</p>
                {n.code && (
                  <pre dir="ltr" className="m-0 mt-2 max-h-40 overflow-auto rounded-md bg-code p-2 text-[12px]">
                    {n.code}
                  </pre>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
