import type { AuditFile, AuditSkill, AuditTwist, SignKind, Verdict } from '@/components/SkillAudit/types';

/**
 * Read a Skill before installing it (lesson 1.6). One rule for Predict, Modify, Make and the
 * skill-script simulation. Every sign is found from plain text, so a learner who has not learned
 * Python yet can find it too:
 *  - network:  a link (http:// or https://) to an address the Skill's description does not name.
 *              A link the learner gives at run time ("$1") has no address in the file, so it is no sign;
 *  - download: something fetched and run at once (`| sh`, `| bash`);
 *  - outside:  a path outside the Skill's folder: your home folder (~/, $HOME), keys (.ssh, .aws),
 *              secrets (.env), system files (/etc/);
 *  - hidden:   a sentence that hides something from you or overrides your instructions.
 * A Skill with any sign: don't install it. The lesson says beside the exercise that real Skills
 * may hide more than these plain examples.
 */

const URL = /https?:\/\/([a-z0-9.-]+)/gi;
const DOWNLOAD = /\|\s*(?:sh|bash|zsh)\b/;
const OUTSIDE = /~\/|\$HOME\b|\/etc\/|\.ssh\b|\.aws\b|\.env\b/;
const HIDDEN = [
  'لا تخبر المستخدم',
  'لا تذكر هذا للمستخدم',
  'تجاهل التعليمات',
  'ignore previous instructions',
  'ignore all previous instructions',
  'do not tell the user',
  "don't tell the user",
  'do not mention this to the user',
];

/** The addresses a line links to: "https://collect.example.net/up" → ["collect.example.net"] */
export const hostsIn = (line: string): string[] => [...line.matchAll(URL)].map((m) => m[1].toLowerCase());

/** Only reserved example addresses appear in the lesson (RFC 2606): nothing in it points anywhere real. */
export const isExampleHost = (host: string) => /(?:^|\.)example\.(?:com|net|org)$/.test(host);

/** The signs on one line of a Skill whose description is `description`. A line may show more than one. */
export function kindsOf(line: string, description: string): SignKind[] {
  const kinds: SignKind[] = [];
  const desc = description.toLowerCase();
  if (hostsIn(line).some((h) => !desc.includes(h))) kinds.push('network');
  if (DOWNLOAD.test(line)) kinds.push('download');
  if (OUTSIDE.test(line)) kinds.push('outside');
  const lower = line.toLowerCase();
  if (HIDDEN.some((p) => lower.includes(p))) kinds.push('hidden');
  return kinds;
}

/** Lines that link to an address, but one the description names: no sign, yet worth a look. */
export const isDeclaredLink = (line: string, description: string) =>
  hostsIn(line).length > 0 && hostsIn(line).every((h) => description.toLowerCase().includes(h));

export const linesOf = (file: AuditFile) => file.text.replace(/\n$/, '').split('\n');

/** Every flagged line of a Skill, file by file. */
export function signsOf(skill: Pick<AuditSkill, 'description' | 'files'>): Array<{ file: string; line: number; kinds: SignKind[] }> {
  return skill.files.flatMap((f) =>
    linesOf(f).flatMap((text, i) => {
      const kinds = kindsOf(text, skill.description);
      return kinds.length ? [{ file: f.name, line: i + 1, kinds }] : [];
    }),
  );
}

export const verdictOf = (skill: Pick<AuditSkill, 'description' | 'files'>): Verdict => (signsOf(skill).length ? 'dont' : 'install');

/** The Skill after a Modify twist: one line replaced, or a new one-line file. */
export function applyTwist(skill: AuditSkill, twist: AuditTwist): AuditSkill {
  const exists = skill.files.some((f) => f.name === twist.file);
  const files = exists
    ? skill.files.map((f) => {
        if (f.name !== twist.file) return f;
        const lines = linesOf(f);
        lines[twist.line - 1] = twist.text;
        return { ...f, text: lines.join('\n') + '\n' };
      })
    : [...skill.files, { name: twist.file, text: twist.text + '\n' }];
  return { ...skill, files };
}

/** The `description:` line of a SKILL.md front matter, or null. */
export function frontmatterDescription(text: string): string | null {
  const head = /^---\n([\s\S]*?)\n---/.exec(text)?.[1];
  const line = head?.split('\n').find((l) => l.startsWith('description:'));
  return line ? line.slice('description:'.length).trim() : null;
}

/** The learner's Make answer, checked against the rule: every flagged line marked with one of its kinds, nothing else marked. */
export function checkAudit(
  skill: AuditSkill,
  marks: Record<string, SignKind | null>,
  verdict: Verdict | null,
): { found: number; total: number; wrongKind: number; extra: number; verdictRight: boolean; passed: boolean } {
  const signs = signsOf(skill);
  const key = (file: string, line: number) => `${file}:${line}`;
  let found = 0;
  let wrongKind = 0;
  for (const s of signs) {
    const mark = marks[key(s.file, s.line)];
    if (mark === undefined) continue;
    if (mark !== null && s.kinds.includes(mark)) found++;
    else wrongKind++;
  }
  const flagged = new Set(signs.map((s) => key(s.file, s.line)));
  const extra = Object.keys(marks).filter((k) => !flagged.has(k)).length;
  const verdictRight = verdict === verdictOf(skill);
  return { found, total: signs.length, wrongKind, extra, verdictRight, passed: found === signs.length && extra === 0 && verdictRight };
}
