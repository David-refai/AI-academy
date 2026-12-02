import { createStore } from '@/lib/lesson-state';

/** Shared by the questions (explanation pane) and the highlighted code (workspace). */
export const investigateStore = createStore({
  current: 0,
  answers: {} as Record<number, number>,
});
