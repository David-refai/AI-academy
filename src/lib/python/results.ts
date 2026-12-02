/**
 * Check scripts (tests.py, modify-check.py) print one line:
 *   __R__<name>:<1|0>,<name>:<1|0>,...
 * These helpers read it and hide it from the learner's output.
 */
export const RESULT_PREFIX = '__R__';

/** "__R__like:1,i:0" → { like: true, i: false }, or null if the line is missing. */
export function parseResults(output: string): Record<string, boolean> | null {
  const line = output.split('\n').find((l) => l.startsWith(RESULT_PREFIX));
  if (!line) return null;
  return Object.fromEntries(
    line
      .slice(RESULT_PREFIX.length)
      .split(',')
      .map((pair) => pair.split(':'))
      .map(([name, ok]) => [name, ok === '1']),
  );
}

/** The output without the "__R__" line. */
export function visibleOutput(output: string): string {
  return output
    .split('\n')
    .filter((l) => !l.startsWith(RESULT_PREFIX))
    .join('\n');
}
