import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { format, useTranslations, type Lang, type TranslationKey } from '@/i18n';
import { progressStore } from '@/lib/progress';

export const EDITOR_TOUR_FLAG = 'editor-tour-seen';

interface TourStep {
  target: RefObject<HTMLElement | null>;
  text: TranslationKey;
}

interface Props {
  /** The card that holds the editor: the tour starts when it is mostly on screen. */
  container: RefObject<HTMLElement | null>;
  steps: TourStep[];
  lang: Lang;
}

/**
 * First-time tour of a writable editor (3 short steps, docs/LESSON_TEMPLATE.md).
 * Shown once in the whole site: the "seen" flag is stored through ProgressStore.
 */
export default function EditorTour({ container, steps, lang }: Props) {
  const t = useTranslations(lang);
  const [step, setStep] = useState<number | null>(null);
  const [box, setBox] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const dialog = useRef<HTMLDivElement>(null);

  // 1. Start once, when the editor card is visible and the tour was never seen.
  useEffect(() => {
    const el = container.current;
    if (!el) return;
    let cancelled = false;
    let observer: IntersectionObserver | null = null;
    void progressStore.getFlag(EDITOR_TOUR_FLAG).then((seen) => {
      if (seen || cancelled) return;
      observer = new IntersectionObserver(
        (entries) => {
          // Mostly visible: 60% of the card, or half the screen for a card taller than the screen.
          const enough = entries.some(
            (e) => e.intersectionRatio >= 0.6 || e.intersectionRect.height >= window.innerHeight * 0.5,
          );
          if (enough) {
            observer?.disconnect();
            setStep(0);
          }
        },
        { threshold: [0.1, 0.25, 0.4, 0.6] },
      );
      observer.observe(el);
    });
    return () => {
      cancelled = true;
      observer?.disconnect();
    };
  }, [container]);

  const finish = useCallback(() => {
    setStep(null);
    void progressStore.setFlag(EDITOR_TOUR_FLAG);
  }, []);

  // 2. Follow the current target on scroll and resize.
  useLayoutEffect(() => {
    if (step === null) return;
    const target = steps[step]?.target.current;
    if (!target) return;
    const measure = () => {
      const r = target.getBoundingClientRect();
      setBox({ top: r.top, left: r.left, width: r.width, height: r.height });
    };
    measure();
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, [step, steps]);

  // 3. Keyboard: Esc skips. Focus moves to the dialog so screen readers announce it.
  useEffect(() => {
    if (step === null) return;
    dialog.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && finish();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [step, finish]);

  if (step === null || !box) return null;

  const last = step === steps.length - 1;
  const popoverWidth = Math.min(320, window.innerWidth - 32);
  const below = box.top + box.height + 180 < window.innerHeight;
  const left = Math.max(16, Math.min(box.left + box.width - popoverWidth, window.innerWidth - popoverWidth - 16));

  return (
    <>
      {/* Ring around the current target */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed z-40 rounded-[14px] transition-all duration-300"
        style={{
          top: box.top - 6,
          left: box.left - 6,
          width: box.width + 12,
          height: box.height + 12,
          boxShadow: '0 0 0 3px var(--blue), 0 0 0 9999px color-mix(in srgb, #000 35%, transparent)',
        }}
      />
      <div
        ref={dialog}
        role="dialog"
        aria-label={t('tour.label')}
        tabIndex={-1}
        className="card fixed z-50 rounded-[18px] p-5 text-base outline-none"
        style={{
          width: popoverWidth,
          left,
          ...(below ? { top: box.top + box.height + 16 } : { bottom: window.innerHeight - box.top + 16 }),
        }}
      >
        <div className="mb-1 text-sm text-sub">{format(t('tour.step'), { current: step + 1, total: steps.length })}</div>
        <p className="m-0 mb-4">{t(steps[step].text)}</p>
        <div className="flex gap-2.5">
          <button type="button" className="btn btn-sm" onClick={() => (last ? finish() : setStep(step + 1))}>
            {last ? t('tour.done') : t('tour.next')}
          </button>
          {!last && (
            <button type="button" className="btn btn-ghost btn-sm" onClick={finish}>
              {t('tour.skip')}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
