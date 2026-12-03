import { format, useTranslations, type Lang } from '@/i18n';
import { GLOSSARY_HREF } from '@/lib/glossary';

interface Props {
  lang: Lang;
  /** Which link is the current page */
  current: 'curriculum' | 'glossary';
  /** Lessons finished / lessons in units 0–2 (left out on pages that do not read progress) */
  progress?: { done: number; total: number };
  /** The last lesson opened (or the first one), null if no lesson exists yet */
  continueHref?: string | null;
}

/**
 * Site bar (60px) — docs/design-refs/navbars.png "أ": logo, Curriculum · My progress · Projects
 * (anchors on the home page) · Glossary (Arabic only for now), overall progress, language,
 * «Continue lesson». On phones the links and the language move into a ☰ menu.
 * Also rendered without JS on /glossary (the ☰ menu is a <details>).
 */
export default function SiteBar({ lang, current, progress, continueHref = null }: Props) {
  const t = useTranslations(lang);
  const home = lang === 'ar' ? '/' : `/${lang}/`;
  const other = lang === 'ar' ? '/en/' : '/';
  const links = [
    { href: `${home}#curriculum`, label: t('nav.curriculum'), current: current === 'curriculum' },
    { href: `${home}#progress`, label: t('nav.progress'), current: false },
    { href: `${home}#projects`, label: t('nav.projects'), current: false },
    ...(lang === 'ar' ? [{ href: GLOSSARY_HREF, label: t('nav.glossary'), current: current === 'glossary' }] : []),
  ];

  return (
    <header className="site-bar">
      <a href={home} className="flex items-center gap-2.5 text-ink no-underline">
        <span className="logo size-[30px] rounded-[8px] text-[13px]" aria-hidden="true">
          AI
        </span>
        <span className="text-[16px] font-semibold whitespace-nowrap">{t('site.name')}</span>
      </a>

      <nav aria-label={t('nav.main')} className="site-links">
        {links.map((l) => (
          <a key={l.href} href={l.href} aria-current={l.current ? 'page' : undefined}>
            {l.label}
          </a>
        ))}
      </nav>

      <span className="flex-1" />

      {progress && (
        <div className="site-progress" aria-label={format(t('home.overall'), progress)}>
          <span className="h-1.5 w-[90px] overflow-hidden rounded-full bg-line" aria-hidden="true">
            <span
              className="block h-full bg-accent"
              style={{ width: `${progress.total ? (progress.done / progress.total) * 100 : 0}%` }}
            />
          </span>
          <span dir="ltr" className="tabular-nums">
            {progress.done} / {progress.total}
          </span>
        </div>
      )}

      <a href={other} className="bar-btn site-lang" lang={lang === 'ar' ? 'en' : 'ar'} aria-label={t('nav.otherLangLabel')}>
        {t('nav.otherLang')}
      </a>

      {continueHref && (
        <a href={continueHref} className="btn no-underline whitespace-nowrap">
          {t('nav.continue')}
        </a>
      )}

      {/* Phones: links and language in a menu */}
      <details className="site-menu">
        <summary className="bar-btn" aria-label={t('nav.menu')}>
          ☰
        </summary>
        <div className="card absolute end-0 top-[44px] z-30 flex w-[200px] flex-col p-1.5 shadow-soft">
          {links.map((l) => (
            <a key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-ink no-underline hover:bg-alt">
              {l.label}
            </a>
          ))}
          <a href={other} className="rounded-lg px-3 py-2 text-ink no-underline hover:bg-alt" lang={lang === 'ar' ? 'en' : 'ar'}>
            {t('nav.otherLangLabel')}
          </a>
        </div>
      </details>
    </header>
  );
}
