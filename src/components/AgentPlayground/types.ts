import type { McqData } from '@/components/Mcq/types';
import type { Scenario, Why } from '@/lib/mock-llm';

/** How a run ends (src/lib/mock-llm/runner.ts `outcome`) */
export type Outcome = Why['kind'] | 'limit';

/** Replace one tool's description (what «عدّل» asks for, applied by the build to check `expect`). */
export interface DescriptionEdit {
  tool: string;
  description: string;
}

/**
 * src/data/lessons/<id>/agent-playground.<lang>.json (lesson 1.0): an agent with fake tools, run
 * by the Mock LLM. Its main questions must be what a real model would do too
 * (LESSON_TEMPLATE.md «قائمة فحص الترابط»); where the mock differs, the case goes to `tryAlso`
 * with a plain note.
 */
export interface AgentPlaygroundData {
  /** The learner's request, e.g. "ما الوظائف التي تناسبني؟" */
  request: string;
  scenario: Scenario;
  /** «أي أداة سيستدعي أولًا؟»: `tool` is the first tool called, null = answers without a tool */
  predict: {
    question: string;
    options: Array<{ text: string; tool: string | null }>;
    explanation: string;
  };
  investigate: McqData[];
  modify: {
    instruction: string;
    /** Passed when this tool's description no longer mentions this concept, and the agent ran since */
    check: { tool: string; without: string };
    /** What is still missing, per check */
    checks: { edited: string; ran: string };
    edit: DescriptionEdit;
    expect: Outcome;
    reflection: McqData;
  };
  /** A case where the mock and a real model may differ: not counted, with a plain note */
  tryAlso: {
    instruction: string;
    edit: DescriptionEdit;
    expect: Outcome;
    note: string;
  };
}
