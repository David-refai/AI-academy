import { progressStore } from '@/lib/progress';

/**
 * Mac · Windows · Linux tabs (docs/DESIGN.md, LESSON_TEMPLATE.md «دروس التثبيت»).
 * One choice for the whole site: <html data-os="windows"> shows the Windows panel of every
 * tab group (CSS in global.css), so tabs drawn later by islands follow it too.
 * The first guess comes from the browser; a click is remembered through ProgressStore.
 */
export const OS_LIST = ['mac', 'windows', 'linux'] as const;
export type Os = (typeof OS_LIST)[number];

const isOs = (v: unknown): v is Os => OS_LIST.includes(v as Os);

/** The visitor's system as the browser reports it; Linux when unsure. */
export function detectOs(): Os {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const p = `${nav.userAgentData?.platform ?? ''} ${navigator.platform} ${navigator.userAgent}`.toLowerCase();
  if (p.includes('win')) return 'windows';
  if (/mac|iphone|ipad/.test(p)) return 'mac';
  return 'linux';
}

/** Show one system everywhere on the page and mark its tabs as selected. */
function apply(os: Os): void {
  document.documentElement.dataset.os = os;
  for (const tab of document.querySelectorAll<HTMLElement>('[data-os-tab]')) {
    const on = tab.dataset.osTab === os;
    tab.setAttribute('aria-selected', String(on));
    tab.tabIndex = on ? 0 : -1;
  }
}

let started = false;

export function initOsTabs(): void {
  if (started || typeof document === 'undefined') return;
  started = true;

  // 1. The guess first (already set by the inline script in OsTabs.astro), then the saved choice.
  apply(isOs(document.documentElement.dataset.os) ? document.documentElement.dataset.os : detectOs());
  void progressStore.getPref('os').then((saved) => isOs(saved) && apply(saved));

  // 2. A click on any tab, anywhere (also tabs drawn later by islands).
  document.addEventListener('click', (e) => {
    const tab = (e.target as Element | null)?.closest?.<HTMLElement>('[data-os-tab]');
    if (!tab || !isOs(tab.dataset.osTab)) return;
    apply(tab.dataset.osTab);
    void progressStore.setPref('os', tab.dataset.osTab);
  });

  // 3. Arrow keys move between the tabs of one group (the arrow that points forward in the page's direction).
  document.addEventListener('keydown', (e) => {
    const tab = (e.target as Element | null)?.closest?.<HTMLElement>('[data-os-tab]');
    if (!tab || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    const tabs = Array.from(tab.parentElement?.querySelectorAll<HTMLElement>('[data-os-tab]') ?? []);
    const forward = (e.key === 'ArrowLeft') === (document.documentElement.dir === 'rtl');
    const next = tabs[(tabs.indexOf(tab) + (forward ? 1 : -1) + tabs.length) % tabs.length];
    next.focus();
    next.click();
    e.preventDefault();
  });

  // 4. Islands that draw tabs after load ask for their state.
  document.addEventListener('os-tabs:sync', () => {
    const os = document.documentElement.dataset.os;
    if (isOs(os)) apply(os);
  });
}
