import type { McqData } from '@/components/Mcq/types';

/**
 * src/data/lessons/<id>/tool-permissions.<lang>.json (lesson 1.4): what a connected Agent may do.
 * Every tool either only reads, writes (creates, changes or sends), or deletes. Each tool has one of
 * three settings, and the setting alone decides what happens when the Agent calls it
 * (src/lib/tool-permissions.ts):
 *   allow → runs at once,  ask → waits for your approval,  block → cannot run.
 */
export type Access = 'read' | 'write' | 'delete';
export type Setting = 'allow' | 'ask' | 'block';
export type Outcome = 'runs' | 'asks' | 'blocked';

export interface PermTool {
  /** The tool's name as the Agent calls it, e.g. "search_email" (shown as code) */
  id: string;
  /** What it does, in one short sentence */
  text: string;
  access: Access;
}

export interface ToolPermissionsData {
  tools: PermTool[];
  /** Predict: one setting per kind of tool, the Agent's calls, then guess what happens to each */
  predict: {
    scene: string;
    policy: Record<Access, Setting>;
    calls: Array<{ tool: string; text: string }>;
    /** Shown with the answers */
    note: string;
  };
  investigate: McqData[];
  modify: {
    instruction: string;
    /** Every tool starts with this setting */
    start: Setting;
    goals: Array<{ label: string; tool: string; outcome: Outcome }>;
    reflection: McqData;
    /** The settings the lesson has in mind (build check 14: it meets every goal) */
    solution: Record<string, Setting>;
  };
}
