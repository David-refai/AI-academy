import { createStore, useStore } from './store';

export { createStore, useStore, type Store } from './store';

/** Editors that «السطر 3» links can point at. A section names its editor with `tool`. */
export type ToolName = 'simulation' | 'predict' | 'investigate' | 'modify' | 'exercise';

export interface LessonState {
  /** id of the section being read (shown in the top bar and the index). */
  section: string | null;
  /** Lines to highlight in one editor (from «السطر 3» links). */
  highlight: { tool: ToolName | null; lines: number[] };
}

/** Page-level state shared by the lesson shell and the editors in the sections. */
export const lessonState = createStore<LessonState>({
  section: null,
  highlight: { tool: null, lines: [] },
});

const none: number[] = [];

/** Lines to highlight in this editor (set by «السطر 3» links in its section). */
export function useHighlight(tool: ToolName): number[] {
  return useStore(lessonState, (s) => (s.highlight.tool === tool ? s.highlight.lines : none));
}
