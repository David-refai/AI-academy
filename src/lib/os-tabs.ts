/**
 * Mac · Windows · Linux (docs/DESIGN.md, LESSON_TEMPLATE.md «دروس التثبيت»). The tabs themselves
 * are the "os" group of src/lib/pref-tabs.ts.
 */
export const OS_LIST = ['mac', 'windows', 'linux'] as const;
export type Os = (typeof OS_LIST)[number];

/** The visitor's system as the browser reports it; Linux when unsure. */
export function detectOs(): Os {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const p = `${nav.userAgentData?.platform ?? ''} ${navigator.platform} ${navigator.userAgent}`.toLowerCase();
  if (p.includes('win')) return 'windows';
  if (/mac|iphone|ipad/.test(p)) return 'mac';
  return 'linux';
}
