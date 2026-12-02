import { createStore } from '@/lib/lesson-state';

/** Set by the workspace check; the explanation pane then asks "what changed, and why?". */
export const modifyStore = createStore({ passed: false });
