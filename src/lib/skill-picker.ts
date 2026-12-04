import type { DescriptionPhrase, PickerRequest, PickerSkill } from '@/components/SkillPicker/types';

/**
 * Which Skill does the Agent load for a request? (lesson 1.5). One rule for Predict, Modify and the
 * skill-loading simulation: before choosing, the Agent sees only names and descriptions, and in this
 * exercise a Skill is chosen when its description mentions the request (one of the request's `topics`
 * appears in it). A real model chooses by meaning and may or may not choose it; the lesson says so.
 */
export const mentions = (description: string, request: PickerRequest): string | null =>
  request.topics.find((topic) => description.includes(topic)) ?? null;

/** The Skills whose description mentions the request (the exercise expects at most one). */
export const matching = (skills: PickerSkill[], request: PickerRequest): PickerSkill[] =>
  skills.filter((s) => mentions(s.description, request) !== null);

/** A description built from the selected phrases, in the order the data lists them. */
export const composeDescription = (phrases: DescriptionPhrase[], selected: string[]): string =>
  phrases
    .filter((p) => selected.includes(p.id))
    .map((p) => p.text)
    .join(' ');

/** Which Modify goals a description meets: it is loaded (or not) for each goal's request, and fits the limit. */
export function goalsMet(
  goals: Array<{ request: string; loads: boolean }>,
  requests: PickerRequest[],
  description: string,
): boolean[] {
  return goals.map((g) => {
    const request = requests.find((r) => r.id === g.request);
    return request !== undefined && (mentions(description, request) !== null) === g.loads;
  });
}
