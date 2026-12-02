import { createStore } from '@/lib/lesson-state';

/**
 * Shared by the help (explanation pane) and the editor (workspace).
 * `code` is the learner's current code; bumping `editorKey` remounts the editor with it
 * (used when "Order the lines" moves the arranged function into the editor).
 */
export const exerciseStore = createStore({
  code: null as string | null,
  editorKey: 0,
  tries: 0,
  done: false,
});

export function replaceExerciseCode(code: string) {
  exerciseStore.set((s) => ({ code, editorKey: s.editorKey + 1 }));
}
