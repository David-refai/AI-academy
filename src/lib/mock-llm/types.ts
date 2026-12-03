/**
 * The OpenAI Chat Completions shapes the Mock LLM speaks (docs/TECH.md §5.2), a subset of
 * https://developers.openai.com/api/reference/resources/chat (checked 2026-12-04):
 *  - a tool is {type: "function", function: {name, description, parameters}}
 *  - an assistant message may carry tool_calls[]: {id, type: "function", function: {name, arguments}},
 *    where `arguments` is a JSON string
 *  - finish_reason is "tool_calls" when the model asks for tools, "stop" when it answers
 *  - a tool result goes back as {role: "tool", tool_call_id, content}
 * So the loop a learner writes against the mock is the same loop that runs against a real API.
 */

export interface JsonSchemaProperty {
  type: 'string' | 'number' | 'integer' | 'boolean' | 'array' | 'object';
  description?: string;
  items?: { type: string };
}

export interface ToolDef {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: {
      type: 'object';
      properties: Record<string, JsonSchemaProperty>;
      required?: string[];
    };
  };
}

export interface ToolCall {
  id: string;
  type: 'function';
  function: { name: string; arguments: string };
}

export interface AssistantMessage {
  role: 'assistant';
  content: string | null;
  tool_calls?: ToolCall[];
}

export type ChatMessage =
  | { role: 'system'; content: string }
  | { role: 'user'; content: string }
  | AssistantMessage
  | { role: 'tool'; tool_call_id: string; content: string };

export interface ChatCompletionRequest {
  model: string;
  messages: ChatMessage[];
  tools?: ToolDef[];
}

export interface ChatCompletion {
  id: string;
  object: 'chat.completion';
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: AssistantMessage;
    finish_reason: 'stop' | 'tool_calls';
  }>;
}

/* ---------- The scenario: everything lesson-specific, from the lesson's data file ---------- */

/** A group of words that mean one thing, e.g. "skills": ["مهارات", "مهاراته", "skills"]. */
export interface Concept {
  /** How the model names it when it has to ask, e.g. "مهاراتك" */
  label: string;
  words: string[];
}

/** What a fake tool does when called. Generic: no lesson code. */
export type ToolImpl =
  /** Always returns the same JSON (e.g. the learner's CV) */
  | { kind: 'fixed'; result: unknown }
  /**
   * Keeps the items that match every argument: an array argument matches an item whose field of
   * the same name shares a value with it; a string argument matches the same text (case ignored).
   */
  | { kind: 'filter'; items: Array<Record<string, unknown>> };

export interface ScenarioTool {
  def: ToolDef;
  impl: ToolImpl;
}

export interface Scenario {
  model: string;
  /** The words the mock matches in the request, the tool descriptions and the parameters */
  concepts: Record<string, Concept>;
  tools: ScenarioTool[];
  /** What the model says (it is the model's output, so it lives with the scenario) */
  texts: {
    /** Answer after the goal tool returned; {count} and the goal call's arguments, e.g. {city} */
    answer: string;
    /** One line per result item; its fields, e.g. "- **{title}** ({skills})" */
    answerItem: string;
    /** No tool fits the goal; {goal} = the goal concept's label */
    noTool: string;
    /** A needed argument has no tool to get it from; {missing} = the concept labels */
    ask: string;
    /** The request is about nothing the mock knows */
    unknown: string;
  };
}

/* ---------- Why the mock decided what it did (for the lesson's «افحص», not part of the API) ---------- */

export type Why =
  /** Calls a tool to get a missing argument of the goal tool */
  | { kind: 'provide'; tool: string; goalTool: string; param: string; word: string }
  /** Has every argument: calls the goal tool */
  | { kind: 'goal'; tool: string; goal: string; word: string }
  /** The goal tool answered: writes the answer */
  | { kind: 'answer'; tool: string }
  /** No tool description mentions the goal */
  | { kind: 'no-tool'; goal: string }
  /** Arguments are missing and no tool description offers them */
  | { kind: 'ask'; goalTool: string; missing: string[] }
  | { kind: 'unknown' };

export interface Decision {
  message: AssistantMessage;
  finish_reason: 'stop' | 'tool_calls';
  why: Why;
}
