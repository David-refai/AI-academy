import { decide, runTool } from './engine';
import type { ChatMessage, Scenario, ToolCall, ToolDef, Why } from './types';

/**
 * The agent loop, the same one the learner writes in Python in unit 3 (3.3):
 *   send the messages and the tools → the model asks for a tool? run it, add its result, repeat
 *   → the model answers with text? stop.
 * Returns every step (for the lesson's step cards) and the final message list («ما تحت الغطاء»).
 */
export type TraceStep =
  | { kind: 'call'; call: ToolCall; why: Why }
  | { kind: 'result'; callId: string; name: string; content: string }
  | { kind: 'answer'; content: string; why: Why }
  /** The loop hit its limit (a real agent needs one too) */
  | { kind: 'limit' };

export interface AgentRun {
  steps: TraceStep[];
  messages: ChatMessage[];
}

export const MAX_TURNS = 6;

export function runAgent(scenario: Scenario, tools: ToolDef[], userText: string): AgentRun {
  const messages: ChatMessage[] = [{ role: 'user', content: userText }];
  const steps: TraceStep[] = [];

  for (let turn = 0; turn < MAX_TURNS; turn++) {
    // 1. Ask the model.
    const d = decide(scenario, { model: scenario.model, messages, tools });
    messages.push(d.message);

    // 2. Text without a tool call: the answer, the loop ends.
    if (d.finish_reason === 'stop') {
      steps.push({ kind: 'answer', content: d.message.content ?? '', why: d.why });
      return { steps, messages };
    }

    // 3. Run each tool the model asked for, and send its result back.
    for (const call of d.message.tool_calls ?? []) {
      steps.push({ kind: 'call', call, why: d.why });
      const content = runTool(scenario, call.function.name, call.function.arguments);
      messages.push({ role: 'tool', tool_call_id: call.id, content });
      steps.push({ kind: 'result', callId: call.id, name: call.function.name, content });
    }
  }
  steps.push({ kind: 'limit' });
  return { steps, messages };
}

/** The names of the tools a run called, in order: ["read_cv", "search_jobs"]. */
export const calledTools = (run: AgentRun) =>
  run.steps.flatMap((s) => (s.kind === 'call' ? [s.call.function.name] : []));

/** How a run ended: the kind of the last decision ("answer", "no-tool", "ask"…), or "limit". */
export const outcome = (run: AgentRun): Why['kind'] | 'limit' => {
  const last = run.steps[run.steps.length - 1];
  return last.kind === 'answer' ? last.why.kind : 'limit';
};
