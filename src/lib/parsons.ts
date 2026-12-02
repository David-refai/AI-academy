/**
 * Helpers for "Order the lines" (Parsons problems).
 * The lines come from the first function in solution.py, so no extra data file is needed.
 */

const isCode = (line: string) => line.trim() !== '' && !line.trim().startsWith('#');

/** [first, last] line indexes of the first `def` block in the code, or null. */
export function functionRange(code: string): [number, number] | null {
  const lines = code.split('\n');
  const start = lines.findIndex((l) => l.startsWith('def '));
  if (start < 0) return null;
  let end = start;
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i];
    if (line.trim() === '') continue;
    if (!/^\s/.test(line)) break; // back at top level: the function is over
    end = i;
  }
  return [start, end];
}

/** The code lines of the first function (comments and blank lines removed), in the right order. */
export function parsonsLines(solution: string): string[] {
  const range = functionRange(solution);
  if (!range) return [];
  return solution
    .split('\n')
    .slice(range[0], range[1] + 1)
    .filter(isCode);
}

/** Replace the first function in `code` with `lines` (used by "Move into the editor"). */
export function replaceFunction(code: string, lines: string[]): string {
  const range = functionRange(code);
  if (!range) return code;
  const all = code.split('\n');
  return [...all.slice(0, range[0]), ...lines, ...all.slice(range[1] + 1)].join('\n');
}

/**
 * A fixed shuffle of 0..n-1 that is never the right order.
 * Seeded, so the server and the browser produce the same order.
 */
export function shuffledOrder(n: number, seed: string): number[] {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const random = () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
  const order = Array.from({ length: n }, (_, i) => i);
  for (let attempt = 0; attempt < 10; attempt++) {
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    if (n < 2 || order.some((v, i) => v !== i)) break;
  }
  return order;
}
