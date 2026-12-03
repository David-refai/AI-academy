import type { McqData } from '@/components/Mcq/types';
import type { Lang } from '@/i18n';
import { hasLessonFile, lessonCode, lessonCodeFile, lessonJson } from '@/lib/lesson-data';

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
 *  5. no comment in exercise.py gives the answer away.
 */
const BLANK = '____';
const codePart = (line: string) => line.split('#')[0].trimEnd();
const commentPart = (line: string) => (line.includes('#') ? line.slice(line.indexOf('#')) : '');
const hasBlank = (line: string) => codePart(line).includes(BLANK);

/** All strings inside a JSON value. */
function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
  return [];
}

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
      const answer = text.choices.options[text.choices.answer]?.text.replace(/`/g, '').trim();
      exercise.forEach((line, i) => {
        if (answer && commentPart(line).includes(answer))
          problems.push(`exercise.py line ${i + 1}: the comment gives the answer away ("${answer}")`);
      });
    }
  }

  if (problems.length) throw new Error(`${where} is not coherent:\n  - ${problems.join('\n  - ')}`);
}
