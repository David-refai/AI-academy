import { useEffect, useRef, useState } from 'react';
import { useTranslations, type Lang } from '@/i18n';
import { lessonState, useStore } from '@/lib/lesson-state';
import { progressStore, type LessonStep } from '@/lib/progress';
import { GLOSSARY_HREF } from '@/lib/glossary';

interface Props {
  lessonId: string;
  steps: LessonStep[];
  home: string;
  lang: Lang;
}

interface Entry {
  id: string;
  title: string;
}

/** ☰ menu in the top bar: the lesson's sections, with ✓ on the finished ones, then the glossary. */
export default function LessonIndex({ lessonId, steps, home, lang }: Props) {
  const t = useTranslations(lang);
  const [open, setOpen] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [done, setDone] = useState<string[]>([]);
  const box = useRef<HTMLDivElement>(null);
  const current = useStore(lessonState, (s) => s.section);

  // 1. Sections come from the page itself (<Section> marks them with data-section).
  useEffect(() => {
    const found = Array.from(document.querySelectorAll<HTMLElement>('[data-section]'));
    setEntries(found.map((s) => ({ id: s.id, title: s.dataset.title ?? '' })));
  }, []);

  // 2. ✓ marks follow ProgressStore.
  useEffect(() => {
    const refresh = () => progressStore.getLesson(lessonId).then((p) => setDone(p.completedSteps));
    void refresh();
    return progressStore.subscribe((id) => {
      if (id === lessonId || id === '*') void refresh();
    });
  }, [lessonId]);

  // 3. Close on Esc or a click outside.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onClick = (e: MouseEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClick);
    };
  }, [open]);

  const isDone = (id: string) => steps.includes(id as LessonStep) && done.includes(id as LessonStep);

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        className="bar-btn"
        aria-expanded={open}
        aria-controls="lesson-index"
        onClick={() => setOpen((v) => !v)}
      >
        <span aria-hidden="true">☰</span> {t('lesson.sections')}
      </button>
      {open && (
        <nav id="lesson-index" aria-label={t('lesson.index')} className="card absolute end-0 top-[38px] z-30 w-[260px] p-1.5 shadow-soft">
          <a href={home} className="block rounded-lg px-3 py-1.5 text-[13px] text-sub no-underline hover:bg-alt">
            {t('site.name')}
          </a>
          <ol className="m-0 list-none p-0">
            {entries.map((e) => (
              <li key={e.id}>
                <a
                  href={`#${e.id}`}
                  aria-current={e.id === current ? 'location' : undefined}
                  className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-[14px] no-underline hover:bg-alt ${
                    e.id === current ? 'bg-alt font-semibold text-accent' : 'text-ink'
                  }`}
                  onClick={() => setOpen(false)}
                >
                  <span className="flex-1">{e.title}</span>
                  {isDone(e.id) && <span className="text-success">✓</span>}
                </a>
              </li>
            ))}
          </ol>
          {lang === 'ar' && (
            <a
              href={GLOSSARY_HREF}
              className="mt-1 block rounded-lg border-t border-line px-3 py-1.5 text-[13px] text-sub no-underline hover:bg-alt"
            >
              {t('nav.glossary')}
            </a>
          )}
        </nav>
      )}
    </div>
  );
}
