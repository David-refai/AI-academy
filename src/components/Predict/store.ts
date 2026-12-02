import { createStore } from '@/lib/lesson-state';
import { progressStore } from '@/lib/progress';
import { runPython, type RunResult } from '@/lib/python';

/** Shared by the question (explanation pane) and the code (workspace). */
export const predictStore = createStore({
  guess: null as number | null,
  result: null as RunResult | null,
  running: false,
});

export async function runPredict(code: string, lessonId: string) {
  predictStore.set({ running: true });
  const result = await runPython(code);
  predictStore.set({ result, running: false });
  if (result.ok) await progressStore.completeStep(lessonId, 'predict');
}
