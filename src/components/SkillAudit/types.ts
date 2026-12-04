import type { McqData } from '@/components/Mcq/types';

/**
 * src/data/lessons/<id>/skill-audit.<lang>.json (lesson 1.6): read a Skill before installing it.
 * Every sign of danger is found from plain text, no Python needed (src/lib/skill-audit.ts):
 * a link to an address the description does not name, `| sh`, a path outside the Skill's folder,
 * or a sentence that hides something from you. The verdict follows from the signs: none → install.
 * Texts support **bold** and `code`.
 */
export type SignKind = 'network' | 'download' | 'outside' | 'hidden';
export type Verdict = 'install' | 'dont';

export interface AuditFile {
  /** e.g. "SKILL.md", "score.sh" */
  name: string;
  /** The whole file; lines are numbered from 1 */
  text: string;
}

/** A line the rule flags, and why (shown after answering) */
export interface AuditSign {
  file: string;
  line: number;
  /** The kind the lesson names; the rule must find it on that line (build check 18) */
  kind: SignKind;
  why: string;
}

/** A line that looks like a sign but is not one (a link the description names), and why */
export interface AuditBenign {
  file: string;
  line: number;
  why: string;
}

export interface AuditSkill {
  /** Agent Skills name, also the folder name */
  name: string;
  /** The same as `description:` in its SKILL.md (build check 18) */
  description: string;
  files: AuditFile[];
  /** The verdict the rule gives (build check 18 compares) */
  answer: Verdict;
  /** Shown after answering */
  explanation: string;
  signs: AuditSign[];
  benign: AuditBenign[];
}

/** Investigate: a question on lines of one file of a Skill */
export interface AuditQuestion extends McqData {
  skill: string;
  file: string;
  lines: number[];
}

/** Modify: one line of a Skill the learner saw changes; is the verdict different now? */
export interface AuditTwist {
  /** A Predict Skill's name */
  of: string;
  file: string;
  line: number;
  /** The new text of that line. A file that does not exist yet is created with this one line (line 1). */
  text: string;
  answer: Verdict;
  explanation: string;
  /** The changed line's sign, if the rule finds one (shown after answering) */
  sign?: { kind: SignKind; why: string };
}

export interface SkillAuditData {
  /** Shown beside Predict and Make: the exercise's examples are plain; real ones may hide more */
  ruleNote: string;
  kinds: Array<{ id: SignKind; label: string }>;
  verdicts: Array<{ id: Verdict; label: string }>;
  skills: AuditSkill[];
  predict: {
    scene: string;
    /** Skill names, in order */
    skills: string[];
  };
  investigate: AuditQuestion[];
  modify: {
    instruction: string;
    twists: AuditTwist[];
  };
  make: {
    instruction: string;
    /** A Skill not in Predict, with at least two signs and one benign line */
    skill: string;
    /** Names an earlier stage and its question */
    hint: string;
  };
}
