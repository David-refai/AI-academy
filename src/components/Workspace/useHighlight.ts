import { lessonState, useStore, type ToolName } from '@/lib/lesson-state';

const none: number[] = [];

/** Lines to highlight in this tool's editor (set by «السطر 3» links or Investigate). */
export function useHighlight(tool: ToolName): number[] {
  return useStore(lessonState, (s) => (s.highlight.tool === tool ? s.highlight.lines : none));
}
