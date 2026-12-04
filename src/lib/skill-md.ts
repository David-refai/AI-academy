/**
 * Checks a SKILL.md the learner writes (lesson 1.5, «اصنع»), with the rules of the Agent Skills
 * standard (https://agentskills.io/specification) and the stricter limit of the Claude app
 * (description: 200 characters), so one file works in Claude and in Codex. Verified 2026-12-04.
 */

/**
 * The file's name inside the Skill folder and the ZIP. The standard, Claude Code, Codex and
 * anthropics/skills write SKILL.md; Claude's help pages write skill.md. One place to change it.
 */
export const SKILL_FILE_NAME = 'SKILL.md';

export const NAME_MAX = 64;
/** Claude app limit; the standard allows 1024 */
export const DESCRIPTION_MAX = 200;
/** The standard recommends keeping SKILL.md under 500 lines */
export const BODY_MAX_LINES = 500;

/** lowercase letters, digits and single hyphens, not at the start or the end */
export const NAME_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type SkillRule =
  | 'frontmatter'
  | 'name'
  | 'nameFormat'
  | 'nameLength'
  | 'nameFolder'
  | 'description'
  | 'descriptionLength'
  | 'body'
  | 'bodyLength';

export const SKILL_RULES: SkillRule[] = [
  'frontmatter',
  'name',
  'nameFormat',
  'nameLength',
  'nameFolder',
  'description',
  'descriptionLength',
  'body',
  'bodyLength',
];

export interface ParsedSkill {
  /** null if the file does not start with a --- … --- block */
  fields: Record<string, string> | null;
  body: string;
}

/** Reads the frontmatter: one `key: value` per line (quotes around the value are removed). */
export function parseSkill(text: string): ParsedSkill {
  const m = /^﻿?---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/.exec(text);
  if (!m) return { fields: null, body: text };
  const fields: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z][\w-]*):\s*(.*)$/.exec(line);
    if (kv) fields[kv[1]] = kv[2].trim().replace(/^(["'])([\s\S]*)\1$/, '$2');
  }
  return { fields, body: text.slice(m[0].length) };
}

/** Which rules the text meets. A rule about the name or description fails while that field is missing. */
export function checkSkill(text: string, folder: string): Record<SkillRule, boolean> {
  const { fields, body } = parseSkill(text);
  const name = fields?.name ?? '';
  const description = fields?.description ?? '';
  const lines = body.trim() ? body.trimEnd().split(/\r?\n/).length : 0;
  return {
    frontmatter: fields !== null,
    name: name.length > 0,
    nameFormat: NAME_PATTERN.test(name),
    nameLength: name.length > 0 && name.length <= NAME_MAX,
    nameFolder: name === folder,
    description: description.length > 0,
    descriptionLength: description.length > 0 && [...description].length <= DESCRIPTION_MAX,
    body: lines > 0,
    bodyLength: lines > 0 && lines < BODY_MAX_LINES,
  };
}

export const skillIsValid = (text: string, folder: string) => Object.values(checkSkill(text, folder)).every(Boolean);
