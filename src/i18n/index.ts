import ar from './ar.json';
import en from './en.json';

/** Supported UI languages. Arabic is the default and the source of truth for keys. */
export const languages = ['ar', 'en'] as const;
export type Lang = (typeof languages)[number];
export const defaultLang: Lang = 'ar';

export type TranslationKey = keyof typeof ar;

const dictionaries: Record<Lang, Partial<Record<TranslationKey, string>>> = { ar, en };

/** Text direction for a language. Code blocks stay LTR regardless (see global.css). */
export const dirOf = (lang: Lang): 'rtl' | 'ltr' => (lang === 'ar' ? 'rtl' : 'ltr');

/** Narrow an unknown locale string (e.g. Astro.currentLocale) to a supported Lang. */
export const toLang = (value: string | undefined): Lang =>
  (languages as readonly string[]).includes(value ?? '') ? (value as Lang) : defaultLang;

/**
 * Returns a translator for one language.
 * Missing keys fall back to Arabic, so an incomplete en.json never breaks a page.
 */
export function useTranslations(lang: Lang) {
  return (key: TranslationKey): string => dictionaries[lang][key] ?? ar[key];
}
