import { createStore } from './store';

export { createStore, useStore, type Store } from './store';

/** Tools the workspace (left pane) can show. Each lesson section names one, or none. */
export type ToolName = 'simulation' | 'predict' | 'investigate' | 'modify' | 'exercise';

export interface LessonState {
  /** The tool shown in the workspace. Sections without a tool keep the last one. */
  tool: ToolName | null;
  /** id of the section being read (marked in the text, the index and the top bar). */
  section: string | null;
  /** Small screens only: which tab is open. */
  tab: 'text' | 'code';
  /** Lines to highlight in a tool's editor (from "line 3" links or Investigate). */
  highlight: { tool: ToolName | null; lines: number[] };
}

/** Page-level state shared by the lesson shell, the explanation and the workspace. */
export const lessonState = createStore<LessonState>({
  tool: null,
  section: null,
  tab: 'text',
  highlight: { tool: null, lines: [] },
});

/** "Open in editor": show a tool and, on small screens, switch to the code tab. */
export function openTool(tool: ToolName) {
  lessonState.set({ tool, tab: 'code' });
}
