import type {
  ChatCompletion,
  ChatCompletionRequest,
  ChatMessage,
  Decision,
  Scenario,
  ToolCall,
  ToolDef,
  Why,
} from './types';

/**
 * The Mock LLM (docs/TECH.md): a fake model that answers in the OpenAI Chat Completions shape,
 * tool_calls included. It does not understand language. It decides with fixed rules, by
 * matching the words of the scenario's concepts, so the same request always gets the same steps:
 *  1. the goal is the first concept the user's request mentions ("jobs"); none → it says so;
 *  2. the goal tool is the first tool whose description mentions the goal; none → it says it
 *     has no tool for that;
 *  3. once the goal tool has answered → it writes the answer from that result;
 *  4. a required argument of the goal tool that no earlier tool result holds is missing: if a
 *     tool not called yet mentions that argument in its description, it calls that tool first;
 *  5. missing arguments that no tool offers → it asks the user for them;
 *  6. otherwise it calls the goal tool, with the arguments taken from the earlier results.
 * The lesson says plainly that a real model understands meaning; the build checks
 * (lesson-checks.ts) keep the lesson's main questions on cases where both behave alike.
 */

/** Lowercase, no Arabic diacritics or tatweel, one form of alef: "مهاراتُه" matches "مهاراته". */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[أإآ]/g, 'ا');
}

/** The longest word of a concept that appears in the text («مهاراته» before «مهارات»), or null. */
export function findWord(scenario: Scenario, concept: string, text: string): string | null {
  const t = normalize(text);
  const words = [...(scenario.concepts[concept]?.words ?? [])].sort((a, b) => b.length - a.length);
  return words.find((w) => t.includes(normalize(w))) ?? null;
}

/** The concept a parameter stands for: its name or description mentions one of its words. */
function paramConcept(scenario: Scenario, tool: ToolDef, param: string): string | null {
  const text = `${param} ${tool.function.parameters.properties[param]?.description ?? ''}`;
  return Object.keys(scenario.concepts).find((c) => findWord(scenario, c, text)) ?? null;
}

/** {name} placeholders; arrays are joined with the Arabic comma. */
export function fill(template: string, values: Record<string, unknown>): string {
  return template.replace(/\{(\w+)\}/g, (all, key: string) => {
    const v = values[key];
    if (v === undefined || v === null) return all;
    return Array.isArray(v) ? v.join('، ') : String(v);
  });
}

const parse = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

/** Every tool call made so far, with its result if the program sent one back. */
function history(messages: ChatMessage[]) {
  const calls: Array<{ call: ToolCall; result: unknown }> = [];
  for (const m of messages) {
    if (m.role === 'assistant') for (const call of m.tool_calls ?? []) calls.push({ call, result: undefined });
    if (m.role === 'tool') {
      const c = calls.find((x) => x.call.id === m.tool_call_id);
      if (c) c.result = parse(m.content);
    }
  }
  return calls;
}

const say = (content: string, why: Why): Decision => ({
  message: { role: 'assistant', content },
  finish_reason: 'stop',
  why,
});

const callTool = (n: number, name: string, args: Record<string, unknown>, why: Why): Decision => ({
  message: {
    role: 'assistant',
    content: null,
    tool_calls: [{ id: `call_${n}`, type: 'function', function: { name, arguments: JSON.stringify(args) } }],
  },
  finish_reason: 'tool_calls',
  why,
});

/** One model turn: what to say or which tool to call, and why. */
export function decide(scenario: Scenario, request: ChatCompletionRequest): Decision {
  const { texts, concepts } = scenario;
  const tools = request.tools ?? [];
  const userText = [...request.messages].reverse().find((m) => m.role === 'user')?.content ?? '';

  // 1. The goal.
  const goal = Object.keys(concepts).find((c) => findWord(scenario, c, userText));
  if (!goal) return say(texts.unknown, { kind: 'unknown' });
  const goalLabel = concepts[goal].label;

  // 2. The goal tool.
  const goalTool = tools.find((t) => findWord(scenario, goal, t.function.description));
  if (!goalTool) return say(fill(texts.noTool, { goal: goalLabel }), { kind: 'no-tool', goal: goalLabel });
  const name = goalTool.function.name;
  const goalWord = findWord(scenario, goal, goalTool.function.description) ?? '';

  // 3. The goal tool answered: write the answer.
  const calls = history(request.messages);
  const done = [...calls].reverse().find((c) => c.call.function.name === name && c.result !== undefined);
  if (done) {
    const items = Array.isArray(done.result) ? (done.result as Array<Record<string, unknown>>) : [];
    const args = (parse(done.call.function.arguments) ?? {}) as Record<string, unknown>;
    const lines = items.map((item) => fill(texts.answerItem, item));
    return say([fill(texts.answer, { ...args, count: items.length }), ...lines].join('\n'), { kind: 'answer', tool: name });
  }

  // 4. Which arguments are still missing? Earlier results are objects whose keys are known values.
  const known: Record<string, unknown> = {};
  for (const c of calls)
    if (c.result && typeof c.result === 'object' && !Array.isArray(c.result)) Object.assign(known, c.result);
  const { properties, required } = goalTool.function.parameters;
  const needed = required ?? Object.keys(properties);
  const missing = needed.filter((p) => known[p] === undefined);

  const called = new Set(calls.map((c) => c.call.function.name));
  for (const param of missing) {
    const concept = paramConcept(scenario, goalTool, param);
    if (!concept) continue;
    for (const t of tools) {
      if (t === goalTool || called.has(t.function.name)) continue;
      const word = findWord(scenario, concept, t.function.description);
      if (word)
        return callTool(calls.length + 1, t.function.name, {}, { kind: 'provide', tool: t.function.name, goalTool: name, param, word });
    }
  }

  // 5. Missing arguments no tool offers: ask.
  if (missing.length > 0) {
    const labels = missing.map((p) => {
      const c = paramConcept(scenario, goalTool, p);
      return c ? concepts[c].label : p;
    });
    return say(fill(texts.ask, { missing: labels }), { kind: 'ask', goalTool: name, missing: labels });
  }

  // 6. Everything is known: call the goal tool.
  const args = Object.fromEntries(Object.keys(properties).filter((p) => known[p] !== undefined).map((p) => [p, known[p]]));
  return callTool(calls.length + 1, name, args, { kind: 'goal', tool: name, goal: goalLabel, word: goalWord });
}

/** The same thing behind the OpenAI client shape: client.chat.completions.create({...}). */
export function createMockClient(scenario: Scenario) {
  return {
    chat: {
      completions: {
        async create(request: ChatCompletionRequest): Promise<ChatCompletion> {
          const d = decide(scenario, request);
          return {
            id: `chatcmpl-mock-${request.messages.length}`,
            object: 'chat.completion',
            created: Math.floor(Date.now() / 1000),
            model: request.model,
            choices: [{ index: 0, message: d.message, finish_reason: d.finish_reason }],
          };
        },
      },
    },
  };
}

/** Runs a fake tool from the scenario; returns the JSON text the program sends back. */
export function runTool(scenario: Scenario, name: string, argsJson: string): string {
  const impl = scenario.tools.find((t) => t.def.function.name === name)?.impl;
  if (!impl) return JSON.stringify({ error: `unknown tool ${name}` });
  if (impl.kind === 'fixed') return JSON.stringify(impl.result);
  const args = (parse(argsJson) ?? {}) as Record<string, unknown>;
  const same = (a: unknown, b: unknown) => normalize(String(a)) === normalize(String(b));
  const items = impl.items.filter((item) =>
    Object.entries(args).every(([key, value]) => {
      const field = item[key];
      if (Array.isArray(value)) return Array.isArray(field) && value.some((v) => field.some((f) => same(f, v)));
      return field === undefined || same(field, value);
    }),
  );
  return JSON.stringify(items);
}

