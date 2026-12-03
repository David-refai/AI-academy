import { detectOs, OS_LIST } from '@/lib/os-tabs';
import { progressStore } from '@/lib/progress';

/**
 * Tab groups whose choice holds for the whole site (docs/TECH.md):
 *  - "os":   Mac · Windows · Linux (Lesson/OsTabs.astro)
 *  - "tool": Claude · OpenAI (Lesson/ToolTabs.astro, unit 1)
 * <html data-os="windows" data-tool="claude"> shows the matching panel of every group on the page
 * (CSS in global.css), so tabs drawn later by islands follow it too. Tabs carry data-os-tab /
 * data-tool-tab, panels data-os-panel / data-tool-panel. The first guess comes from the browser
 * (the inline script in each .astro); a click is remembered through ProgressStore (pref:os, pref:tool).
 */
export const TOOL_LIST = ['claude', 'openai'] as const;
export type Tool = (typeof TOOL_LIST)[number];

const GROUPS = {
  os: { values: OS_LIST as readonly string[], guess: (): string => detectOs() },
  tool: { values: TOOL_LIST as readonly string[], guess: (): string => 'claude' },
};
type Group = keyof typeof GROUPS;
const GROUP_NAMES = Object.keys(GROUPS) as Group[];
const SELECTOR = GROUP_NAMES.map((g) => `[data-${g}-tab]`).join(',');

const valid = (group: Group, v: unknown): v is string => GROUPS[group].values.includes(v as string);

/** The group and value of a tab element. */
function tabOf(el: HTMLElement): { group: Group; value: string } | null {
  for (const group of GROUP_NAMES) {
    const value = el.getAttribute(`data-${group}-tab`);
    if (value !== null && valid(group, value)) return { group, value };
  }
  return null;
}

/** Show one value of a group everywhere on the page and mark its tabs as selected. */
function apply(group: Group, value: string): void {
  document.documentElement.setAttribute(`data-${group}`, value);
  for (const tab of document.querySelectorAll<HTMLElement>(`[data-${group}-tab]`)) {
    const on = tab.getAttribute(`data-${group}-tab`) === value;
    tab.setAttribute('aria-selected', String(on));
    tab.tabIndex = on ? 0 : -1;
  }
}

const current = (group: Group) => document.documentElement.getAttribute(`data-${group}`);

let started = false;

export function initPrefTabs(): void {
  if (started || typeof document === 'undefined') return;
  started = true;

  // 1. The guess first, then the saved choice.
  for (const group of GROUP_NAMES) {
    const now = current(group);
    apply(group, valid(group, now) ? now : GROUPS[group].guess());
    void progressStore.getPref(group).then((saved) => valid(group, saved) && apply(group, saved));
  }

  // 2. A click on any tab, anywhere (also tabs drawn later by islands).
  document.addEventListener('click', (e) => {
    const el = (e.target as Element | null)?.closest?.<HTMLElement>(SELECTOR);
    const tab = el && tabOf(el);
    if (!tab) return;
    apply(tab.group, tab.value);
    void progressStore.setPref(tab.group, tab.value);
  });

  // 3. Arrow keys move between the tabs of one group (the arrow that points forward in the page's direction).
  document.addEventListener('keydown', (e) => {
    const el = (e.target as Element | null)?.closest?.<HTMLElement>(SELECTOR);
    if (!el || (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight')) return;
    const tabs = Array.from(el.parentElement?.querySelectorAll<HTMLElement>(SELECTOR) ?? []);
    const forward = (e.key === 'ArrowLeft') === (document.documentElement.dir === 'rtl');
    const next = tabs[(tabs.indexOf(el) + (forward ? 1 : -1) + tabs.length) % tabs.length];
    next.focus();
    next.click();
    e.preventDefault();
  });

  // 4. Islands that draw tabs after load ask for their state.
  document.addEventListener('pref-tabs:sync', () => {
    for (const group of GROUP_NAMES) {
      const now = current(group);
      if (valid(group, now)) apply(group, now);
    }
  });
}
