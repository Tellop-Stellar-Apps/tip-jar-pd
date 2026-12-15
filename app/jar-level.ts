/**
 * How full the jar is drawn: the numbers behind the jar's meter
 * (`jar-meter.tsx`).
 *
 * The jar on the page is a measuring jar. It fills with the sum of the tips
 * it is given: the example's three tips, or the tips read so far from the
 * public record. Its scale is never a goal and never a limit: it is the
 * smallest of 10, 25, 50, 100, 250, 500, 1000 and so on (test XLM) that holds
 * the sum, so a jar that fills up simply gets a taller scale.
 *
 * Amounts are counted in stroops, as whole numbers (`bigint`), like every
 * other amount in the app. Pure, with no network: the page and the checks in
 * `tests/` call the same code.
 */

import { STROOPS_PER_UNIT } from '../lib/stellar/network.ts';

/** The jar's level is drawn in this many equal steps. */
export const JAR_STEPS = 20;

export type JarLevel = {
  /** The sum of the tips, in stroops. */
  readonly total: bigint;
  /** How many tips were summed. */
  readonly count: number;
  /** The top of the jar's scale, in stroops: the smallest step that holds the sum. */
  readonly scale: bigint;
  /** How full the jar is, from 0 to `JAR_STEPS`. Any tip at all shows as at least one step. */
  readonly steps: number;
};

const TEN = BigInt(10);
/** Each round of the scale, in tenths of its base: 10, 25, 50, then the same with one more zero. */
const ROUND = Object.freeze([BigInt(10), BigInt(25), BigInt(50)]);

/** The smallest step of the scale that holds `total`. */
function scaleFor(total: bigint): bigint {
  let base = STROOPS_PER_UNIT;
  for (;;) {
    for (const tenths of ROUND) {
      const step = base * tenths;
      if (total <= step) return step;
    }
    base *= TEN;
  }
}

/** The jar's level for these tips, each given as its amount in stroops. */
export function jarLevel(tips: readonly bigint[]): JarLevel {
  let total = BigInt(0);
  for (const stroops of tips) total += stroops;
  const scale = scaleFor(total);
  const whole = Number((total * BigInt(JAR_STEPS)) / scale);
  const steps = total > BigInt(0) ? Math.max(1, whole) : 0;
  return { total, count: tips.length, scale, steps };
}
