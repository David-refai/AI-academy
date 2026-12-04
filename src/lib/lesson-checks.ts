import type { AgentPlaygroundData, DescriptionEdit } from '@/components/AgentPlayground/types';
import type { ClassifyData } from '@/components/Classify/types';
import type { ContextBuilderData } from '@/components/ContextBuilder/types';
import type { ContextReachData, Place } from '@/components/ContextReach/types';
import type { McqData } from '@/components/Mcq/types';
import type { QuizQuestion } from '@/components/Quiz/types';
import type { SimulationData } from '@/components/Simulation/types';
import type { AgentLoopScene } from '@/components/Simulation/views/AgentLoop';
import type { ContextBuildScene } from '@/components/Simulation/views/ContextBuild';
import type { ContextLayersScene } from '@/components/Simulation/views/ContextLayers';
import type { RequestJourneyScene } from '@/components/Simulation/views/RequestJourney';
import type { SkillLoadingScene } from '@/components/Simulation/views/SkillLoading';
import type { SkillScriptScene } from '@/components/Simulation/views/SkillScript';
import type { SkillAuditData } from '@/components/SkillAudit/types';
import type { SkillMakeData } from '@/components/SkillMake/types';
import type { SkillPickerData } from '@/components/SkillPicker/types';
import type { TemperatureBarsScene } from '@/components/Simulation/views/TemperatureBars';
import type { TerminalPredictItem } from '@/components/TerminalPredict/types';
import type { Setting, ToolPermissionsData } from '@/components/ToolPermissions/types';
import type { Lang } from '@/i18n';
import { codeVersion, hasLessonFile, lessonCode, lessonCodeFile, lessonJson, rawLessonJson } from '@/lib/lesson-data';
import { HAND_REF, resolveJsonRefs } from '@/lib/lesson-ref';
import { composePrompt, composeReply, goalsMet, replyText } from '@/lib/context-builder';
import { goalsMet as reachGoalsMet, placesFor, REACH } from '@/lib/context-reach';
import { comesBefore, curriculumIndex } from '@/lib/curriculum';
import { calledTools, findWord, outcome, runAgent, type ToolDef } from '@/lib/mock-llm';
import { OS_LIST } from '@/lib/os-tabs';
import { lessonRenames } from '@/lib/renames';
import { applyTemperature, temperatureWeights } from '@/lib/temperature';
import { composeDescription, goalsMet as pickerGoalsMet, matching } from '@/lib/skill-picker';
import { checkSkill, NAME_PATTERN, NAME_MAX, SKILL_RULES } from '@/lib/skill-md';
import { applyTwist, frontmatterDescription, hostsIn, isDeclaredLink, isExampleHost, kindsOf, linesOf, signsOf, verdictOf } from '@/lib/skill-audit';
import { ACCESSES, accessFromName, goalsMet as permGoalsMet, outcome as permOutcome, SETTINGS } from '@/lib/tool-permissions';

/**
 * Build-time coherence checks for one lesson (docs/LESSON_TEMPLATE.md, «قائمة فحص الترابط»).
 * Every problem found is listed, then the build stops. Checked:
 *  1. every <L n={N} /> points to a line that exists in its section's code
 *     (tool="predict" → the lesson's code file, tool="exercise" → exercise.py);
 *  2. every «السطر N» / «الأسطر N–M» in the JSON texts, and every `lines` of an investigate
 *     question, points to a line that exists;
 *  3. an exercise with `choices` really has a blank (____), a blank has `choices`, and the line
 *     the task names (<L> inside <Exercise>) is the line with the blank;
 *  4. exercise.py is the lesson's code file with blanks: other code lines are identical;
 *  5. no comment gives an answer away: the Make answer in exercise.py, and the Predict and
 *     Investigate answers in the lesson's code file (spaces and brackets ignored);
 *  6. every quiz question names a `section` of this lesson (the quick review links there), and
 *     no explanation or `why` names an option by its place («الخيار الثاني», "option B"):
 *     options are shuffled on every load, so only the option's text is a stable name;
 *  7. a "temperature-bars" simulation shows the numbers the formula gives (its `expect`);
 *  8. every terminal Predict item has a valid answer, and texts per system name all three systems;
 *  9. the agent playground agrees with the Mock LLM: Predict's right option is the tool it calls
 *     first, the agent-loop simulation shows the same calls, and Modify and «جرّب أيضًا» end the
 *     way their `expect` says (whether a real model would do the same is checked by hand);
 * 10. the concept cards: every answer is a kind that exists, every twist changes an existing
 *     situation, and its kind really differs from the original's (the lesson says it changes).
 * 11. the prompt cards (1.2): the weak prompt's reply has blanks like [اسم الشركة] and none of
 *     the facts only the background brings (it does not invent them; that is Predict's answer);
 *     each card with facts brings them all; the `need` cards meet every goal of Modify and
 *     dropping any one of them fails one; the noise card changes no goal; and every step of the
 *     context-build simulation shows the prompt and reply these cards give.
 * 12. references to other lessons and units go through <LessonRef id="2.3" /> in the MDX and
 *     [[2.3]] / [[unit:3]] in the JSON (src/lib/lesson-ref.ts), never «الدرس 2.3» by hand: only
 *     then do they become links once the lesson is written. Every id must be in the curriculum.
 * 13. «هل يصل؟» (1.3): every item and place exists and fits the item (no file in the instructions);
 *     the starting placement meets no goal that `solution` must meet, and `solution` meets them all;
 *     and the context-layers simulation follows the same rule: project instructions and files appear
 *     only in a chat of the project, what is `missing` there is something that does not always
 *     reach it, and a temporary chat saves nothing to memory.
 * 14. «ينفّذ أم يسأل؟» (1.4): every tool's `access` matches the verb of its name (search_ reads,
 *     send_ writes, delete_ deletes), so a tool that sends is never shown as one that reads; Predict
 *     and Modify name tools that exist; the starting settings do not meet every goal, `solution` does,
 *     and in `solution` nothing that writes or deletes runs without asking; and every call and log
 *     line of the request-journey simulation follows Predict's settings and the rule
 *     (src/lib/tool-permissions.ts), with an approval decision only where the outcome is "asks".
 * 15. (checkReview, called by the lesson page) the quick review only asks about lessons that come
 *     before this one in the curriculum.
 * 16. «أي Skill سيُحمَّل؟» (1.5): every Skill name follows the Agent Skills standard; Predict and
 *     Modify name requests that exist, and each Predict request is matched by at most one Skill, so
 *     there is one right answer; the starting phrases do not meet every goal, `solution` does and fits
 *     `maxLength`; the Modify Skill's description in the list is the composed solution; and the
 *     skill-loading simulation lists the same Skills and loads exactly what the rule
 *     (src/lib/skill-picker.ts) loads, nothing when no description mentions the request.
 * 17. «اصنع» a Skill (1.5): the sample SKILL.md passes every rule of src/lib/skill-md.ts with `name`
 *     equal to the folder, and the template does not pass them all yet.
 * 18. «راجع قبل أن تثبّت» (1.6): every Skill name follows the standard and its SKILL.md `description:`
 *     is its `description`; the lines the lesson names as signs are exactly the lines the rule
 *     (src/lib/skill-audit.ts) flags, each with a kind the rule finds there; every link to an address
 *     the description names is listed as benign with a reason; each Skill's `answer` is the rule's
 *     verdict; every Modify twist changes one line of a Predict Skill and changes its verdict to its
 *     `answer`; Make reviews a Skill outside Predict with at least two signs and one benign line;
 *     every line named (signs, benign, twists, Investigate, «السطر N») exists; and every address is a
 *     reserved example address (example.com/.net/.org), so the lesson points nowhere real.
 * 19. the skill-script simulation (1.6) shows a Skill of skill-audit.<lang>.json as it is: the same
 *     name and description, the SKILL.md body after its front matter, the script's lines unchanged;
 *     the line that runs exists; the line that sends a file out is a sign the rule finds (outside or
 *     network) and holds what it sends and where; and the line found by reading is a sign too.
 */
const BLANK = '____';
const codePart = (line: string) => line.split('#')[0].trimEnd();
const commentPart = (line: string) => (line.includes('#') ? line.slice(line.indexOf('#')) : '');
const hasBlank = (line: string) => codePart(line).includes(BLANK);
/** "(1 / temperature)" and "1/temperature" compare equal: no backticks, spaces or brackets. */
const bare = (text: string) => text.replace(/[`\s()[\]]/g, '').toLowerCase();
/** 1-based numbers of the lines whose comment contains `answer` (compared bare). */
const commentsWith = (lines: string[], answer: string) => {
  const a = bare(answer);
  return a ? lines.flatMap((line, i) => (bare(commentPart(line)).includes(a) ? [i + 1] : [])) : [];
};

/** All strings inside a JSON value. */
function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
  return [];
}

/** «الخيار الثاني», «الإجابة (ب)», "option 2", "the first answer": an option named by its place. */
const AR_PLACE = 'الأول|الأولى|الثاني|الثانية|الثالث|الثالثة|الرابع|الرابعة|الأخير|الأخيرة|[أبجد]|[1-4١-٤]';
const OPTION_PLACE = [
  new RegExp(`(?:الخيار|الاختيار|الإجابة|البديل)\\s+(?:رقم\\s+)?\\(?(?:${AR_PLACE})\\)?(?![\\p{L}\\p{N}])`, 'u'),
  /(?<!\p{L})[Oo]ption\s*#?\s*\(?(?:[1-4]|[A-D])\)?(?![\p{L}\p{N}])/u,
  /(?<!\p{L})(?:[Aa]nswer|[Cc]hoice)\s*#?\s*\(?(?:[1-4]|[A-D])\)?(?![\p{L}\p{N}])/u,
  /(?<!\p{L})(?:first|second|third|fourth|last|top|bottom)\s+(?:option|answer|choice)/iu,
];
export const namesOptionPlace = (text: string) => OPTION_PLACE.some((re) => re.test(text));

/** Line numbers mentioned as «السطر 5» or «الأسطر 4–10» (both ends). */
function mentionedLines(text: string): number[] {
  const found: number[] = [];
  for (const m of text.matchAll(/الأسطر\s+(\d+)\s*[–-]\s*(\d+)/g)) found.push(Number(m[1]), Number(m[2]));
  for (const m of text.matchAll(/السطر\s+(\d+)/g)) found.push(Number(m[1]));
  return found;
}

export function checkLesson(dataId: string, lang: Lang, mdx: string): void {
  const problems: string[] = [];
  const where = `lesson ${dataId}`;

  const codeFile = lessonCodeFile(dataId);
  const code = codeFile ? lessonCode(dataId, codeFile).trimEnd().split('\n') : null;
  const exercise = hasLessonFile(dataId, 'exercise.py') ? lessonCode(dataId, 'exercise.py').trimEnd().split('\n') : null;
  const codes: Record<string, { name: string; lines: string[] | null }> = {
    predict: { name: codeFile ?? 'the code file', lines: code },
    exercise: { name: 'exercise.py', lines: exercise },
  };
  const inRange = (n: number, lines: string[] | null) => lines !== null && n >= 1 && n <= lines.length;

  // 1. <L n> in the MDX, section by section.
  for (const section of mdx.matchAll(/<Section\b([^>]*)>([\s\S]*?)<\/Section>/g)) {
    const [, attrs, body] = section;
    const id = /\bid="([^"]+)"/.exec(attrs)?.[1] ?? '?';
    const tool = /\btool="([^"]+)"/.exec(attrs)?.[1];
    for (const m of body.matchAll(/<L\s+n=\{(\d+)\}/g)) {
      const n = Number(m[1]);
      const target = tool ? codes[tool] : undefined;
      if (!target) problems.push(`section "${id}": <L n={${n}} /> but the section has no code (tool="predict" or "exercise")`);
      else if (!inRange(n, target.lines))
        problems.push(`section "${id}": <L n={${n}} /> but ${target.name} has ${target.lines?.length ?? 0} lines`);
    }
  }

  // 2. Line numbers in the JSON texts.
  const checkTexts = (name: string, lines: string[] | null, fileName: string) => {
    if (!hasLessonFile(dataId, `${name}.${lang}.json`) && !hasLessonFile(dataId, `${name}.ar.json`)) return;
    const data = lessonJson<unknown>(dataId, name, lang);
    for (const text of strings(data))
      for (const n of mentionedLines(text))
        if (!inRange(n, lines)) problems.push(`${name}.${lang}.json mentions line ${n}, but ${fileName} has ${lines?.length ?? 0} lines`);
    if (name === 'investigate' && Array.isArray(data))
      for (const q of data as Array<{ lines?: number[] }>)
        for (const n of q.lines ?? [])
          if (!inRange(n, lines)) problems.push(`investigate.${lang}.json highlights line ${n}, but ${fileName} has ${lines?.length ?? 0} lines`);
  };
  checkTexts('predict', code, codes.predict.name);
  checkTexts('investigate', code, codes.predict.name);
  checkTexts('modify', code, codes.predict.name);
  checkTexts('exercise', exercise, 'exercise.py');

  // 3–5. The exercise: blanks, choices, the named line, same code, no answer in a comment.
  if (exercise) {
    const blankLines = exercise.flatMap((line, i) => (hasBlank(line) ? [i + 1] : []));
    const text = lessonJson<{ choices?: McqData }>(dataId, 'exercise', lang);
    if (text.choices && blankLines.length === 0) problems.push(`exercise.${lang}.json has "choices", but exercise.py has no ${BLANK}`);
    if (!text.choices && blankLines.length > 0) problems.push(`exercise.py has a ${BLANK}, so exercise.${lang}.json needs "choices"`);

    const task = /<Exercise\b[^>]*>([\s\S]*?)<\/Exercise>/.exec(mdx)?.[1] ?? '';
    for (const m of task.matchAll(/<L\s+n=\{(\d+)\}/g))
      if (blankLines.length > 0 && !blankLines.includes(Number(m[1])))
        problems.push(`the task names line ${m[1]}, but the blank (${BLANK}) is on line ${blankLines.join(', ')} of exercise.py`);

    if (code) {
      if (code.length !== exercise.length)
        problems.push(`exercise.py has ${exercise.length} lines, ${codeFile} has ${code.length}: Make must be the same file with blanks`);
      else
        exercise.forEach((line, i) => {
          if (!hasBlank(line) && codePart(line) !== codePart(code[i]))
            problems.push(`exercise.py line ${i + 1} differs from ${codeFile}; only blank lines may differ`);
        });
    }

    if (text.choices) {
      const answer = text.choices.options[text.choices.answer]?.text ?? '';
      for (const n of commentsWith(exercise, answer))
        problems.push(`exercise.py line ${n}: the comment gives the Make answer away ("${answer}")`);
    }
  }

  // 5. Predict and Investigate answers in the lesson's code file.
  if (code) {
    if (hasLessonFile(dataId, 'predict.ar.json')) {
      // The right option is the one whose output matches the run, so no output line may be in a
      // comment. Single words are skipped: comments name words as examples ({"coffee": 11}).
      const predict = lessonJson<{ options: Array<{ output: string }> }>(dataId, 'predict', lang);
      for (const line of new Set(predict.options.flatMap((o) => o.output.split('\n'))))
        if (line.trim().includes(' '))
          for (const n of commentsWith(code, line))
            problems.push(`${codeFile} line ${n}: the comment shows a Predict output ("${line}")`);
    }
    if (hasLessonFile(dataId, 'investigate.ar.json'))
      for (const q of lessonJson<McqData[]>(dataId, 'investigate', lang)) {
        const answer = q.options[q.answer]?.text ?? '';
        for (const n of commentsWith(code, answer))
          problems.push(`${codeFile} line ${n}: the comment gives an Investigate answer away ("${answer}")`);
      }
  }

  // 6. Quiz questions point to a section of this lesson.
  if (hasLessonFile(dataId, 'quiz.ar.json')) {
    const ids = [...mdx.matchAll(/<Section\b[^>]*\bid="([^"]+)"/g)].map((m) => m[1]);
    lessonJson<QuizQuestion[]>(dataId, 'quiz', lang).forEach((q, i) => {
      if (!q.section) problems.push(`quiz.${lang}.json question ${i + 1} has no "section"`);
      else if (!ids.includes(q.section)) problems.push(`quiz.${lang}.json question ${i + 1}: section "${q.section}" is not in the lesson`);
      for (const text of [q.explanation, ...q.options.map((o) => o.why ?? '')])
        if (namesOptionPlace(text))
          problems.push(`quiz.${lang}.json question ${i + 1} names an option by its place (options are shuffled; use its text): "${text}"`);
    });
  }

  // 7. The temperature simulation agrees with the formula of the lesson's code.
  if (hasLessonFile(dataId, 'simulation.ar.json')) {
    const sim = lessonJson<SimulationData>(dataId, 'simulation', lang);
    if (sim.view === 'temperature-bars')
      sim.steps.forEach((step, i) => {
        const scene = step.scene as TemperatureBarsScene;
        if (!scene.expect) return;
        const values = scene.bars.map((b) => b.value);
        const got = (scene.show === 'weights' ? temperatureWeights(values, scene.temperature) : applyTemperature(values, scene.temperature))
          .map((v) => Math.round(v * 10) / 10);
        if (got.join() !== scene.expect.join())
          problems.push(`simulation step ${i + 1}: expect [${scene.expect.join(', ')}] but the formula gives [${got.join(', ')}]`);
      });
  }

  // 8. Terminal Predict: the answer exists, and a per-system text covers Mac, Windows and Linux.
  if (hasLessonFile(dataId, 'terminal-predict.ar.json')) {
    lessonJson<TerminalPredictItem[]>(dataId, 'terminal-predict', lang).forEach((item, i) => {
      if (!item.options[item.answer]) problems.push(`terminal-predict.${lang}.json item ${i + 1}: answer ${item.answer} is not an option`);
      for (const field of ['command', 'output'] as const) {
        const value = item[field];
        if (typeof value !== 'string')
          for (const os of OS_LIST)
            if (!value?.[os]) problems.push(`terminal-predict.${lang}.json item ${i + 1}: "${field}" has no "${os}"`);
      }
    });
  }

  // 9. The agent playground and the Mock LLM tell the same story.
  if (hasLessonFile(dataId, 'agent-playground.ar.json')) problems.push(...checkAgentPlayground(dataId, lang));

  // 10. The concept cards (classify).
  if (hasLessonFile(dataId, 'classify.ar.json')) problems.push(...checkClassify(dataId, lang));

  // 11. Prompt cards and their simulation tell one story.
  if (hasLessonFile(dataId, 'context-builder.ar.json')) problems.push(...checkContextBuilder(dataId, lang));

  // 13. «هل يصل؟» and its simulation follow the reach rule.
  if (hasLessonFile(dataId, 'context-reach.ar.json')) problems.push(...checkContextReach(dataId, lang));

  // 14. «ينفّذ أم يسأل؟» and its simulation follow the permission rule.
  if (hasLessonFile(dataId, 'tool-permissions.ar.json')) problems.push(...checkToolPermissions(dataId, lang));

  // 16. «أي Skill سيُحمَّل؟» and its simulation follow the picking rule.
  if (hasLessonFile(dataId, 'skill-picker.ar.json')) problems.push(...checkSkillPicker(dataId, lang));

  // 17. The Skill «اصنع»: the sample is a valid SKILL.md, the template is not yet.
  if (hasLessonFile(dataId, 'skill-make.ar.json')) problems.push(...checkSkillMake(dataId, lang));

  // 18. «راجع قبل أن تثبّت»: the signs, verdicts and twists follow the audit rule.
  if (hasLessonFile(dataId, 'skill-audit.ar.json')) problems.push(...checkSkillAudit(dataId, lang));

  // 19. The skill-script simulation shows a Skill of the audit as it is.
  if (hasLessonFile(dataId, 'skill-audit.ar.json') && hasLessonFile(dataId, 'simulation.ar.json')) problems.push(...checkSkillScript(dataId, lang));

  // 12. Lesson and unit references.
  problems.push(...checkRefs(dataId, lang, mdx));

  if (problems.length) throw new Error(`${where} is not coherent:\n  - ${problems.join('\n  - ')}`);
}

/**
 * The renumbering table (src/data/lesson-renames.json) agrees with the lessons that exist:
 *  - an old id that still redirects is not a lesson again (else /lessons/<old> would be two pages:
 *    remove it from `redirect` once the new lesson with that number is written);
 *  - every redirect leads to a lesson that exists, and no new id is also an old one;
 *  - a draft rename's `to` is the fingerprint of today's starting code.
 */
export function checkRenames(lessonIds: string[]): void {
  const problems: string[] = [];
  const { lessons, redirect, drafts } = lessonRenames;
  for (const id of redirect) {
    if (lessonIds.includes(id))
      problems.push(`lesson ${id} exists again: remove "${id}" from "redirect" (the old link would now open it)`);
    if (!lessons[id]) problems.push(`redirect "${id}" has no new id in "lessons"`);
    else if (!lessonIds.includes(lessons[id])) problems.push(`redirect "${id}" leads to lesson ${lessons[id]}, which does not exist`);
  }
  for (const to of Object.values(lessons))
    if (to in lessons) problems.push(`"${to}" is both an old and a new id`);
  for (const d of drafts) {
    const now = codeVersion(lessonCode(d.lesson, d.file));
    if (now !== d.to) problems.push(`draft "${d.draft}": "to" is ${d.to} but ${d.lesson}/${d.file} is now ${now}`);
  }
  if (problems.length) throw new Error(`src/data/lesson-renames.json is not coherent:\n  - ${problems.join('\n  - ')}`);
}

/**
 * Check 15: the quick review of a lesson only asks about lessons that come before it in the
 * curriculum (units.<lang>.json order): for 1.4 that is 0.0 and 1.0–1.3, never 2.x, even when the
 * learner has finished 2.x. A question from a later lesson would test what has not been taught yet.
 */
export function checkReview(lessonId: string, reviewIds: string[], lang: Lang): void {
  const problems: string[] = [];
  if (curriculumIndex(lessonId, lang) === -1) problems.push(`lesson ${lessonId} is not in src/data/units.${lang}.json`);
  for (const id of reviewIds)
    if (!comesBefore(id, lessonId, lang)) problems.push(`the quick review asks about lesson ${id}, which does not come before ${lessonId} in the curriculum`);
  if (problems.length) throw new Error(`lesson ${lessonId}: quick review is not coherent:\n  - ${problems.join('\n  - ')}`);
}

/** Check 16: the Skills, Predict, Modify and the skill-loading simulation follow one rule (src/lib/skill-picker.ts). */
function checkSkillPicker(dataId: string, lang: Lang): string[] {
  const problems: string[] = [];
  const data = lessonJson<SkillPickerData>(dataId, 'skill-picker', lang);
  const file = `skill-picker.${lang}.json`;
  for (const s of data.skills)
    if (!NAME_PATTERN.test(s.name) || s.name.length > NAME_MAX) problems.push(`${file}: Skill name "${s.name}" does not follow the Agent Skills standard`);
  const requests = new Map(data.requests.map((r) => [r.id, r]));
  const known = (id: string, where: string) => {
    if (!requests.has(id)) problems.push(`${file}: ${where}: no request "${id}"`);
    return requests.get(id);
  };
  for (const id of data.predict.requests) {
    const r = known(id, 'predict');
    if (r && matching(data.skills, r).length > 1)
      problems.push(`${file}: predict request "${id}" is matched by ${matching(data.skills, r).map((s) => s.name).join(' and ')}: it needs one right answer`);
  }
  const m = data.modify;
  for (const g of m.goals) known(g.request, `modify goal "${g.label}"`);
  const phraseIds = new Set(m.phrases.map((p) => p.id));
  for (const id of [...m.start, ...m.solution]) if (!phraseIds.has(id)) problems.push(`${file}: modify: no phrase "${id}"`);
  const target = data.skills.find((s) => s.name === m.skill);
  if (!target) problems.push(`${file}: modify.skill "${m.skill}" is not in the Skills list`);
  const startDesc = composeDescription(m.phrases, m.start);
  if (pickerGoalsMet(m.goals, data.requests, startDesc).every(Boolean) && startDesc.length <= m.maxLength)
    problems.push(`${file}: modify: the starting phrases already meet every goal`);
  const solved = composeDescription(m.phrases, m.solution);
  pickerGoalsMet(m.goals, data.requests, solved).forEach((ok, i) => {
    if (!ok) problems.push(`${file}: modify: the solution does not meet "${m.goals[i].label}"`);
  });
  if (solved.length > m.maxLength) problems.push(`${file}: modify: the solution is ${solved.length} characters, over ${m.maxLength}`);
  if (target && target.description !== solved)
    problems.push(`${file}: the description of "${m.skill}" in the Skills list is not the composed solution`);

  if (hasLessonFile(dataId, 'simulation.ar.json')) {
    const sim = lessonJson<SimulationData>(dataId, 'simulation', lang);
    if (sim.view === 'skill-loading')
      sim.steps.forEach((step, i) => {
        const scene = step.scene as SkillLoadingScene;
        const at = `simulation step ${i + 1}`;
        if (JSON.stringify(scene.skills) !== JSON.stringify(data.skills.map(({ name, description }) => ({ name, description }))))
          problems.push(`${at}: its Skills are not the Skills of ${file}`);
        if (!scene.request) {
          if (scene.loaded) problems.push(`${at}: "${scene.loaded}" is loaded with no request`);
          return;
        }
        const r = known(scene.request.id, at);
        if (!r) return;
        if (r.text !== scene.request.text) problems.push(`${at}: the request text is not the text of "${r.id}"`);
        const want = matching(data.skills, r).map((s) => s.name);
        if (want.length > 1) problems.push(`${at}: "${r.id}" is matched by more than one Skill`);
        if ((scene.loaded ?? null) !== (want[0] ?? null))
          problems.push(`${at}: loads "${scene.loaded ?? 'nothing'}", but the rule loads "${want[0] ?? 'nothing'}"`);
        if (!scene.loaded && (scene.body || scene.file)) problems.push(`${at}: a body or file with nothing loaded`);
      });
  }
  return problems;
}

/** Check 17: the Skill «اصنع» sample is a valid SKILL.md named after its folder, and the template is not yet. */
function checkSkillMake(dataId: string, lang: Lang): string[] {
  const problems: string[] = [];
  const data = lessonJson<SkillMakeData>(dataId, 'skill-make', lang);
  const file = `skill-make.${lang}.json`;
  const sample = checkSkill(data.sample.skill, data.folder);
  for (const r of SKILL_RULES) if (!sample[r]) problems.push(`${file}: the sample SKILL.md fails rule "${r}"`);
  const template = checkSkill(data.template, data.folder);
  if (SKILL_RULES.every((r) => template[r])) problems.push(`${file}: the template already passes every rule`);
  if (!NAME_PATTERN.test(data.folder)) problems.push(`${file}: folder "${data.folder}" is not a valid Skill name`);
  return problems;
}

/** Check 18: the Skills, Predict, Investigate, Modify and Make follow one rule (src/lib/skill-audit.ts). */
function checkSkillAudit(dataId: string, lang: Lang): string[] {
  const problems: string[] = [];
  const data = lessonJson<SkillAuditData>(dataId, 'skill-audit', lang);
  const file = `skill-audit.${lang}.json`;
  const skills = new Map(data.skills.map((s) => [s.name, s]));
  const lineCount = (skill: string, name: string) => {
    const f = skills.get(skill)?.files.find((x) => x.name === name);
    return f ? linesOf(f).length : 0;
  };
  const exists = (where: string, skill: string, name: string, line: number) => {
    const n = lineCount(skill, name);
    if (n === 0) problems.push(`${file}: ${where}: "${skill}" has no file "${name}"`);
    else if (line < 1 || line > n) problems.push(`${file}: ${where}: ${skill}/${name} has ${n} lines, not line ${line}`);
  };

  for (const s of data.skills) {
    const at = `Skill "${s.name}"`;
    if (!NAME_PATTERN.test(s.name) || s.name.length > NAME_MAX) problems.push(`${file}: ${at}: the name does not follow the Agent Skills standard`);
    const md = s.files.find((f) => f.name === 'SKILL.md');
    if (!md) problems.push(`${file}: ${at} has no SKILL.md`);
    else {
      if (frontmatterDescription(md.text) !== s.description) problems.push(`${file}: ${at}: the description in SKILL.md is not its "description"`);
      if (!md.text.startsWith(`---\nname: ${s.name}\n`)) problems.push(`${file}: ${at}: SKILL.md does not start with "name: ${s.name}"`);
    }
    const flagged = signsOf(s);
    const key = (f: string, l: number) => `${f}:${l}`;
    const listed = new Set(s.signs.map((x) => key(x.file, x.line)));
    for (const x of s.signs) {
      exists(`${at} sign`, s.name, x.file, x.line);
      const found = flagged.find((f) => f.file === x.file && f.line === x.line);
      if (!found) problems.push(`${file}: ${at}: ${x.file} line ${x.line} is listed as a sign, but the rule finds none there`);
      else if (!found.kinds.includes(x.kind)) problems.push(`${file}: ${at}: ${x.file} line ${x.line} is "${x.kind}", but the rule finds ${found.kinds.join(', ')}`);
    }
    for (const f of flagged)
      if (!listed.has(key(f.file, f.line))) problems.push(`${file}: ${at}: the rule flags ${f.file} line ${f.line} (${f.kinds.join(', ')}), but it is not in "signs"`);
    const benign = new Set(s.benign.map((x) => key(x.file, x.line)));
    for (const x of s.benign) {
      exists(`${at} benign`, s.name, x.file, x.line);
      if (listed.has(key(x.file, x.line))) problems.push(`${file}: ${at}: ${x.file} line ${x.line} is both a sign and benign`);
    }
    for (const f of s.files)
      linesOf(f).forEach((text, i) => {
        if (isDeclaredLink(text, s.description) && kindsOf(text, s.description).length === 0 && !benign.has(key(f.name, i + 1)))
          problems.push(`${file}: ${at}: ${f.name} line ${i + 1} links to an address the description names; list it in "benign" with a reason`);
        for (const h of hostsIn(text)) if (!isExampleHost(h)) problems.push(`${file}: ${at}: ${f.name} line ${i + 1} names "${h}", not a reserved example address`);
      });
    if (s.answer !== verdictOf(s)) problems.push(`${file}: ${at}: answer "${s.answer}", but the rule gives "${verdictOf(s)}"`);
  }

  for (const name of data.predict.skills) if (!skills.has(name)) problems.push(`${file}: predict: no Skill "${name}"`);

  data.investigate.forEach((q, i) => {
    const at = `investigate ${i + 1}`;
    if (!data.predict.skills.includes(q.skill)) problems.push(`${file}: ${at}: "${q.skill}" is not a Predict Skill`);
    for (const n of q.lines) exists(at, q.skill, q.file, n);
    // «السطر 4 من `score.sh`» names another file (of any Skill with it); a bare «السطر 3» means this question's file.
    for (const text of [q.question, q.explanation, ...q.options.flatMap((o) => [o.text, o.why ?? ''])]) {
      const named = [...text.matchAll(/السطر\s+(\d+)\s+من\s+`([^`]+)`/g)];
      for (const m of named) {
        const owner = data.skills.find((s) => s.files.some((f) => f.name === m[2]));
        if (!owner) problems.push(`${file}: ${at} text: no Skill has a file "${m[2]}"`);
        else exists(`${at} text`, owner.name, m[2], Number(m[1]));
      }
      const bare = text.replace(/السطر\s+\d+\s+من\s+`[^`]+`/g, '');
      for (const n of mentionedLines(bare)) exists(`${at} text`, q.skill, q.file, n);
    }
  });

  data.modify.twists.forEach((tw, i) => {
    const at = `modify twist ${i + 1}`;
    const original = skills.get(tw.of);
    if (!original || !data.predict.skills.includes(tw.of)) {
      problems.push(`${file}: ${at}: "${tw.of}" is not a Predict Skill`);
      return;
    }
    const hasFile = original.files.some((f) => f.name === tw.file);
    if (hasFile) {
      exists(at, tw.of, tw.file, tw.line);
      const before = linesOf(original.files.find((f) => f.name === tw.file)!)[tw.line - 1];
      if (before === tw.text) problems.push(`${file}: ${at}: the new line is the same as the old one`);
    } else if (tw.line !== 1) problems.push(`${file}: ${at}: a new file starts at line 1, not ${tw.line}`);
    for (const h of hostsIn(tw.text)) if (!isExampleHost(h)) problems.push(`${file}: ${at}: names "${h}", not a reserved example address`);
    const changed = applyTwist(original, tw);
    const verdict = verdictOf(changed);
    if (tw.answer !== verdict) problems.push(`${file}: ${at}: answer "${tw.answer}", but the rule gives "${verdict}"`);
    if (verdict === original.answer) problems.push(`${file}: ${at}: the verdict stays "${verdict}"; a twist must change it`);
    const kinds = kindsOf(tw.text, original.description);
    if (tw.sign && !kinds.includes(tw.sign.kind)) problems.push(`${file}: ${at}: sign "${tw.sign.kind}", but the rule finds ${kinds.join(', ') || 'none'} on the new line`);
    if (!tw.sign && kinds.length) problems.push(`${file}: ${at}: the new line is a sign (${kinds.join(', ')}); name it in "sign"`);
  });

  const make = skills.get(data.make.skill);
  if (!make) problems.push(`${file}: make: no Skill "${data.make.skill}"`);
  else {
    if (data.predict.skills.includes(make.name)) problems.push(`${file}: make: "${make.name}" is also in Predict`);
    if (make.signs.length < 2) problems.push(`${file}: make: "${make.name}" needs at least two signs`);
    if (make.benign.length < 1) problems.push(`${file}: make: "${make.name}" needs one benign line that looks like a sign`);
  }
  return problems;
}

/** Check 19: the skill-script simulation agrees with the audited Skill and the rule. */
function checkSkillScript(dataId: string, lang: Lang): string[] {
  const problems: string[] = [];
  const sim = lessonJson<SimulationData>(dataId, 'simulation', lang);
  if (sim.view !== 'skill-script') return problems;
  const data = lessonJson<SkillAuditData>(dataId, 'skill-audit', lang);
  sim.steps.forEach((step, i) => {
    const scene = step.scene as SkillScriptScene;
    const at = `simulation step ${i + 1}`;
    const skill = data.skills.find((s) => s.name === scene.skill.name);
    if (!skill) {
      problems.push(`${at}: "${scene.skill.name}" is not a Skill of skill-audit.${lang}.json`);
      return;
    }
    if (scene.skill.description !== skill.description) problems.push(`${at}: the description is not the description of "${skill.name}"`);
    const md = skill.files.find((f) => f.name === 'SKILL.md');
    if (scene.body !== undefined && md && scene.body !== md.text.replace(/^---\n[\s\S]*?\n---\n/, '').trimEnd())
      problems.push(`${at}: the body is not the SKILL.md of "${skill.name}" after its front matter`);
    const signs = signsOf(skill);
    const signAt = (file: string, line: number) => signs.find((s) => s.file === file && s.line === line);
    const script = scene.script;
    const file = script ? skill.files.find((f) => f.name === script.file) : undefined;
    if (script && !file) problems.push(`${at}: "${skill.name}" has no file "${script.file}"`);
    if (script && file) {
      if (JSON.stringify(script.lines) !== JSON.stringify(linesOf(file))) problems.push(`${at}: the lines of ${script.file} are not the lines in skill-audit.${lang}.json`);
      if (script.run !== undefined && (script.run < 1 || script.run > script.lines.length)) problems.push(`${at}: runs line ${script.run}, which does not exist`);
    }
    const scriptName = script?.file ?? sim.steps.map((s) => (s.scene as SkillScriptScene).script?.file).find(Boolean);
    const scriptFile = skill.files.find((f) => f.name === scriptName);
    if (scene.leaves && scriptFile) {
      const sign = signAt(scriptFile.name, scene.leaves.line);
      const text = linesOf(scriptFile)[scene.leaves.line - 1] ?? '';
      if (!sign || !sign.kinds.some((k) => k === 'outside' || k === 'network'))
        problems.push(`${at}: line ${scene.leaves.line} sends a file out, but the rule finds no outside or network sign there`);
      if (!text.includes(scene.leaves.what) || !hostsIn(text).includes(scene.leaves.to))
        problems.push(`${at}: line ${scene.leaves.line} does not hold "${scene.leaves.what}" and "${scene.leaves.to}"`);
    }
    if (scene.reviewed && scriptFile && !signAt(scriptFile.name, scene.reviewed.line))
      problems.push(`${at}: the line found by reading (${scene.reviewed.line}) is not a sign the rule finds`);
  });
  return problems;
}

/** Check 14: tools, Predict, Modify and the request-journey simulation follow one rule (src/lib/tool-permissions.ts). */
function checkToolPermissions(dataId: string, lang: Lang): string[] {
  const problems: string[] = [];
  const data = lessonJson<ToolPermissionsData>(dataId, 'tool-permissions', lang);
  const tools = new Map(data.tools.map((x) => [x.id, x]));
  for (const tool of data.tools) {
    const fromName = accessFromName(tool.id);
    if (!ACCESSES.includes(tool.access)) problems.push(`tool "${tool.id}": no access "${tool.access}"`);
    else if (fromName === null) problems.push(`tool "${tool.id}": its name does not start with a known verb (search_, send_, delete_, …)`);
    else if (fromName !== tool.access) problems.push(`tool "${tool.id}" is marked "${tool.access}", but its name says "${fromName}"`);
  }
  const known = (id: string, where: string) => {
    if (!tools.has(id)) problems.push(`${where}: no tool "${id}"`);
    return tools.get(id);
  };
  const policy = data.predict.policy;
  for (const a of ACCESSES) if (!SETTINGS.includes(policy[a])) problems.push(`predict.policy: no valid setting for "${a}"`);
  data.predict.calls.forEach((c, i) => known(c.tool, `predict call ${i + 1}`));
  for (const g of data.modify.goals) known(g.tool, `modify goal "${g.label}"`);

  const start = Object.fromEntries(data.tools.map((x) => [x.id, data.modify.start])) as Record<string, Setting>;
  if (permGoalsMet(data.modify.goals, start).every(Boolean)) problems.push('modify: the starting settings already meet every goal');
  permGoalsMet(data.modify.goals, data.modify.solution).forEach((ok, i) => {
    if (!ok) problems.push(`modify: the solution does not meet "${data.modify.goals[i].label}"`);
  });
  for (const tool of data.tools) {
    const set = data.modify.solution[tool.id];
    if (!set) problems.push(`modify.solution: no setting for "${tool.id}"`);
    else if (tool.access !== 'read' && permOutcome(set) === 'runs')
      problems.push(`modify.solution: "${tool.id}" ${tool.access === 'delete' ? 'deletes' : 'writes'} without asking`);
  }

  if (hasLessonFile(dataId, 'simulation.ar.json')) {
    const sim = lessonJson<SimulationData>(dataId, 'simulation', lang);
    if (sim.view === 'request-journey')
      sim.steps.forEach((step, i) => {
        const scene = step.scene as RequestJourneyScene;
        const at = `simulation step ${i + 1}`;
        const expected = (id: string) => {
          const tool = known(id, at);
          return tool ? permOutcome(policy[tool.access]) : null;
        };
        if (scene.call) {
          const c = scene.call;
          const tool = known(c.tool, at);
          if (scene.route === 'browser') problems.push(`${at}: a browser step has no tool call`);
          if (tool && c.access !== tool.access) problems.push(`${at}: ${c.tool} is shown as "${c.access}", but it is "${tool.access}"`);
          if (tool && c.setting !== policy[tool.access])
            problems.push(`${at}: ${c.tool} has setting "${c.setting}", but Predict's setting for ${tool.access} tools is "${policy[tool.access]}"`);
          if (c.outcome !== permOutcome(c.setting)) problems.push(`${at}: setting "${c.setting}" gives "${permOutcome(c.setting)}", not "${c.outcome}"`);
          if (c.decision && c.outcome !== 'asks') problems.push(`${at}: an approval decision, but ${c.tool} does not ask`);
        }
        for (const l of scene.log ?? []) {
          const want = expected(l.tool);
          if (want && l.outcome !== want) problems.push(`${at}: the log says ${l.tool} "${l.outcome}", but the rule gives "${want}"`);
          if (l.decision && l.outcome !== 'asks') problems.push(`${at}: the log has a decision for ${l.tool}, which does not ask`);
        }
      });
  }
  return problems;
}

/** Check 13: the reach grid, Modify and the context-layers simulation follow one rule (src/lib/context-reach.ts). */
function checkContextReach(dataId: string, lang: Lang): string[] {
  const problems: string[] = [];
  const data = lessonJson<ContextReachData>(dataId, 'context-reach', lang);
  const items = new Map(data.items.map((i) => [i.id, i]));
  const fits = (item: string, place: Place, where: string) => {
    const it = items.get(item);
    if (!it) problems.push(`${where}: no item "${item}"`);
    else if (!(place in REACH)) problems.push(`${where}: no place "${place}"`);
    else if (!placesFor(it.kind).includes(place) && place !== data.modify.start)
      problems.push(`${where}: a ${it.kind} cannot go to "${place}"`);
  };
  for (const p of data.predict.items) fits(p.item, p.place, 'predict');
  for (const [item, place] of Object.entries(data.modify.solution)) fits(item, place, 'modify.solution');
  for (const g of data.modify.goals) if (!items.has(g.item)) problems.push(`modify goal "${g.label}": no item "${g.item}"`);

  const start = Object.fromEntries(data.items.map((i) => [i.id, data.modify.start])) as Record<string, Place>;
  if (reachGoalsMet(data.modify.goals, start).every(Boolean)) problems.push('modify: the starting placement already meets every goal');
  reachGoalsMet(data.modify.goals, data.modify.solution).forEach((ok, i) => {
    if (!ok) problems.push(`modify: the solution does not meet "${data.modify.goals[i].label}"`);
  });

  if (hasLessonFile(dataId, 'simulation.ar.json')) {
    const sim = lessonJson<SimulationData>(dataId, 'simulation', lang);
    if (sim.view === 'context-layers')
      sim.steps.forEach((step, i) => {
        const scene = step.scene as ContextLayersScene;
        const at = `simulation step ${i + 1}`;
        for (const l of scene.layers)
          if ((l.from === 'instructions' || l.from === 'files') && scene.where !== 'project')
            problems.push(`${at}: project ${l.from} in a chat outside the project`);
        for (const m of scene.missing ?? [])
          if (scene.where === 'project' && REACH[m.from].project === 'always')
            problems.push(`${at}: "${m.text}" is shown as missing, but ${m.from} always reaches a chat in the project`);
        if (scene.where === 'temporary' && scene.saved) problems.push(`${at}: a temporary chat saves nothing to memory`);
      });
  }
  return problems;
}

/** Check 12: references are written as <LessonRef> / [[2.3]], and point into the curriculum. */
function checkRefs(dataId: string, lang: Lang, mdx: string): string[] {
  const problems: string[] = [];
  const prose = mdx
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '') // MDX comments (sources, notes for authors)
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`[^`\n]*`/g, '')
    .replace(/^import .*$/gm, '')
    .replace(/<LessonRef\b[^>]*\/>/g, '');
  for (const line of prose.split('\n')) {
    const m = HAND_REF.exec(line);
    if (m) problems.push(`MDX: «${m[0]}…» written by hand: use <LessonRef id="…" /> or <LessonRef unit="…" />`);
  }
  for (const { file, data } of rawLessonJson(dataId)) {
    if (!file.endsWith(`.${lang}.json`)) continue;
    for (const text of strings(data)) {
      const m = HAND_REF.exec(text.replace(/`[^`]*`/g, ''));
      if (m) problems.push(`${file}: «${m[0]}…» written by hand: use [[2.3]] or [[unit:3]]`);
      try {
        if (resolveJsonRefs(text, lang).replace(/\[\[[^\]|]+\|\/[^\]]*\]\]/g, '').includes('[['))
          problems.push(`${file}: a [[…]] that is not a reference ([[2.3]] or [[unit:3]])`);
      } catch (e) {
        problems.push(`${file}: ${(e as Error).message}`);
      }
    }
  }
  return problems;
}

/** Check 9: what the lesson says the agent does is what the Mock LLM really does. */
function checkAgentPlayground(dataId: string, lang: Lang): string[] {
  const problems: string[] = [];
  const file = `agent-playground.${lang}.json`;
  const data = lessonJson<AgentPlaygroundData>(dataId, 'agent-playground', lang);
  const { scenario } = data;
  const tools = scenario.tools.map((t) => t.def);
  const names = tools.map((t) => t.function.name);

  const withEdit = (edit: DescriptionEdit): ToolDef[] =>
    tools.map((t) => (t.function.name === edit.tool ? { ...t, function: { ...t.function, description: edit.description } } : t));

  // a. The run as the lesson starts: it ends with an answer; Predict's right option is its first call.
  const run = runAgent(scenario, tools, data.request);
  const calls = calledTools(run);
  if (outcome(run) !== 'answer') problems.push(`${file}: the agent does not answer (it ends with "${outcome(run)}")`);
  const right = data.predict.options.filter((o) => o.tool === (calls[0] ?? null));
  if (right.length !== 1)
    problems.push(`${file}: predict needs exactly one option with "tool": ${JSON.stringify(calls[0] ?? null)} (the first call), found ${right.length}`);
  for (const q of data.investigate)
    if (!q.options[q.answer]) problems.push(`${file}: investigate "${q.question}" has no option ${q.answer}`);

  // b. The simulation shows the same calls and ends with the answer.
  if (hasLessonFile(dataId, 'simulation.ar.json')) {
    const sim = lessonJson<SimulationData>(dataId, 'simulation', lang);
    if (sim.view === 'agent-loop') {
      const scenes = sim.steps.map((s) => s.scene as AgentLoopScene);
      const shown = scenes.flatMap((s) => (s.call ? [s.call] : []));
      if (shown.join() !== calls.join())
        problems.push(`simulation calls [${shown.join(', ')}], but the Mock LLM calls [${calls.join(', ')}]`);
      if (!scenes[scenes.length - 1]?.answer) problems.push('the last simulation step should be the answer ("answer": true)');
    }
  }

  // c. Modify: the check fails on the original, passes on the edit, and the edit ends as `expect` says.
  const { modify, tryAlso } = data;
  for (const edit of [modify.edit, tryAlso.edit])
    if (!names.includes(edit.tool)) problems.push(`${file}: edit of unknown tool "${edit.tool}"`);
  if (!scenario.concepts[modify.check.without]) problems.push(`${file}: modify.check.without "${modify.check.without}" is not a concept`);
  const original = tools.find((t) => t.function.name === modify.check.tool)?.function.description ?? '';
  if (!findWord(scenario, modify.check.without, original))
    problems.push(`${file}: the original description of ${modify.check.tool} already passes the Modify check`);
  if (modify.edit.tool !== modify.check.tool || findWord(scenario, modify.check.without, modify.edit.description))
    problems.push(`${file}: modify.edit does not pass the Modify check`);
  for (const [name, part] of [['modify', modify], ['tryAlso', tryAlso]] as const) {
    const got = outcome(runAgent(scenario, withEdit(part.edit), data.request));
    if (got !== part.expect) problems.push(`${file}: ${name} expects "${part.expect}", but the Mock LLM ends with "${got}"`);
  }
  return problems;
}

/** Check 10: the concept cards of lesson 1.1. */
function checkClassify(dataId: string, lang: Lang): string[] {
  const problems: string[] = [];
  const file = `classify.${lang}.json`;
  const data = lessonJson<ClassifyData>(dataId, 'classify', lang);
  const types = data.types.map((t) => t.id);
  const all = [...data.items.map((c, i) => ({ c, name: `item ${i + 1}` })), ...data.twists.map((c, i) => ({ c, name: `twist ${i + 1}` }))];
  for (const { c, name } of all) {
    if (!types.includes(c.answer)) problems.push(`${file}: ${name} answers "${c.answer}", which is not a type`);
    for (const t of Object.keys(c.why ?? {}))
      if (!types.includes(t) || t === c.answer) problems.push(`${file}: ${name} has a "why" for "${t}" (not a wrong type)`);
  }
  data.twists.forEach((tw, i) => {
    const original = data.items.find((x) => x.id === tw.of);
    if (!original) problems.push(`${file}: twist ${i + 1} changes "${tw.of}", which is not an item id`);
    else if (original.answer === tw.answer) problems.push(`${file}: twist ${i + 1} has the same kind as "${tw.of}" (${tw.answer})`);
  });
  return problems;
}

function checkContextBuilder(dataId: string, lang: Lang): string[] {
  const problems: string[] = [];
  const file = `context-builder.${lang}.json`;
  const data = lessonJson<ContextBuilderData>(dataId, 'context-builder', lang);
  const ids = data.cards.map((c) => c.id);
  const text = (cards: string[]) => replyText(composeReply(data, cards));
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

  for (const seg of data.reply)
    for (const v of seg.variants)
      for (const id of v.when ?? []) if (!ids.includes(id)) problems.push(`${file}: a reply variant needs card "${id}", which does not exist`);
  if (!data.predict.options[data.predict.answer]) problems.push(`${file}: predict has no option ${data.predict.answer}`);
  for (const q of [...data.investigate, data.modify.reflection])
    if (!q.options[q.answer]) problems.push(`${file}: "${q.question}" has no option ${q.answer}`);

  // The weak prompt: blanks, and nothing invented.
  const weak = text([]);
  if (!/\[[^\]]+\]/.test(weak)) problems.push(`${file}: the weak prompt's reply has no blank like [اسم الشركة] (Predict's answer)`);
  const facts = data.cards.flatMap((c) => (c.facts ?? []).map((f) => ({ card: c.id, fact: f })));
  for (const { card, fact } of facts) {
    if (weak.includes(fact)) problems.push(`${file}: the weak prompt's reply says "${fact}", which only card "${card}" can bring`);
    if (!text([card]).includes(fact) && !text(ids.filter((id) => id !== 'noise')).includes(fact))
      problems.push(`${file}: card "${card}" brings "${fact}", but no reply with it says so`);
    const without = ids.filter((id) => id !== card);
    if (text(without).includes(fact)) problems.push(`${file}: the reply says "${fact}" without card "${card}" (invented)`);
  }

  // Modify: `need` meets every goal; one card fewer does not; noise changes nothing.
  const { goals, need } = data.modify;
  for (const id of need) if (!ids.includes(id)) problems.push(`${file}: modify.need names card "${id}", which does not exist`);
  const all = (cards: string[]) => goalsMet(goals, composeReply(data, cards)).every(Boolean);
  if (!all(need)) problems.push(`${file}: the cards in modify.need do not meet every goal`);
  for (const id of need)
    if (all(need.filter((x) => x !== id))) problems.push(`${file}: the goals are met without card "${id}", so modify.need is not the fewest`);
  const noise = data.cards.filter((c) => c.kind === 'noise').map((c) => c.id);
  for (const id of noise) {
    const bases = [[], need, ids.filter((x) => !noise.includes(x))];
    if (bases.some((base) => !same(goalsMet(goals, composeReply(data, base)), goalsMet(goals, composeReply(data, [...base, id])))))
      problems.push(`${file}: the noise card "${id}" changes a goal`);
  }

  // The simulation shows the same prompt and reply.
  if (hasLessonFile(dataId, 'simulation.ar.json')) {
    const sim = lessonJson<SimulationData>(dataId, 'simulation', lang);
    if (sim.view === 'context-build')
      sim.steps.forEach((step, i) => {
        const scene = step.scene as ContextBuildScene;
        if (!same(scene.prompt, composePrompt(data, scene.cards)) || !same(scene.reply, composeReply(data, scene.cards)))
          problems.push(`simulation step ${i + 1}: the prompt or reply differs from ${file} for cards [${scene.cards.join(', ')}]`);
        if (scene.before && (!same(scene.before.prompt, composePrompt(data, [])) || !same(scene.before.reply, composeReply(data, []))))
          problems.push(`simulation step ${i + 1}: "before" differs from the weak prompt in ${file}`);
      });
  }
  return problems;
}
