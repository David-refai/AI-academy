import type { McqData } from '@/components/Mcq/types';

/**
 * src/data/lessons/<id>/skill-picker.<lang>.json (lesson 1.5): which Skill the Agent loads for a request.
 * The Agent sees only each Skill's name and description. In this exercise a Skill is chosen when its
 * description mentions the request: one of the request's `topics` appears in the description
 * (src/lib/skill-picker.ts). A real model chooses by meaning; the lesson says so beside the exercise.
 */
export interface PickerSkill {
  /** The Skill's name, as in its SKILL.md (Agent Skills rules: lowercase, digits, hyphens) */
  name: string;
  description: string;
}

export interface PickerRequest {
  id: string;
  text: string;
  /** Words that tie the request to a description. A Skill whose description holds one of them is chosen. */
  topics: string[];
}

export interface DescriptionPhrase {
  id: string;
  text: string;
}

export interface SkillPickerData {
  /** Shown beside Predict and Modify: the exercise's rule versus a real model */
  ruleNote: string;
  skills: PickerSkill[];
  /** Every request of the lesson: Predict's, Modify's and the simulation's */
  requests: PickerRequest[];
  predict: {
    scene: string;
    /** Request ids, in order */
    requests: string[];
    note: string;
  };
  investigate: McqData[];
  modify: {
    instruction: string;
    /** The Skill whose description the learner rebuilds */
    skill: string;
    /** Phrases the description is built from, in the order they are joined */
    phrases: DescriptionPhrase[];
    /** The phrases selected at first (a weak description) */
    start: string[];
    goals: Array<{ label: string; request: string; loads: boolean }>;
    /** The longest description the tools accept (Claude: 200 characters) */
    maxLength: number;
    reflection: McqData;
    /** The phrases the lesson has in mind (build check 16: they meet every goal) */
    solution: string[];
  };
}
