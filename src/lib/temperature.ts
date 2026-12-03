/**
 * Temperature (lesson 1.2, docs/TECH.md): the same formula as the lesson's tiny_llm.py.
 *  1. Raise each value (a count or a percent: the result is the same) to the power 1/T.
 *  2. Divide by the total, so the shares add up to 100%.
 * T = 0 is handled first: always the highest value (Greedy), with no division by zero.
 */

/** Step 1 only: the weights before dividing (T = 0 → 1 for the highest, 0 for the rest). */
export function temperatureWeights(values: number[], temperature: number): number[] {
  if (temperature === 0) {
    const top = values.indexOf(Math.max(...values));
    return values.map((_, i) => (i === top ? 1 : 0));
  }
  return values.map((v) => v ** (1 / temperature));
}

/** Steps 1 and 2: the share of each value in percent (not rounded). */
export function applyTemperature(values: number[], temperature: number): number[] {
  const weights = temperatureWeights(values, temperature);
  const total = weights.reduce((a, b) => a + b, 0);
  return weights.map((w) => (w / total) * 100);
}

/** Draw one index with these relative weights, like Python's random.choices. */
export function sampleIndex(weights: number[], random: () => number = Math.random): number {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = random() * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r < 0) return i;
  }
  return weights.length - 1;
}
