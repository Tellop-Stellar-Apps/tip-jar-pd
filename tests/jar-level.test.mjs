/**
 * The numbers behind the jar's meter (`app/jar-level.ts`): the sum of the tips
 * it is given, how many there are, the scale the jar is drawn on, and how
 * full it is drawn.
 *
 * Held here:
 *  - the sum is counted in stroops, as whole numbers, so no amount is ever
 *    rounded on the way;
 *  - the scale is the smallest of 10, 25, 50, 100, 250, 500, 1000 and so on
 *    (test XLM) that holds the sum, so the jar is never drawn fuller than its
 *    top line, and a sum that sits exactly on a step fills the jar;
 *  - the level is a whole number of steps: none for an empty jar, at least one
 *    as soon as there is any tip, and never more than all of them.
 *
 * Everything here is pure: no network, no page.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { JAR_STEPS, jarLevel } from '../app/jar-level.ts';

const UNIT = 10_000_000n;
/** An amount of test XLM, given in tenths so that no ordinary fraction is ever written: 25 is 2.5 test XLM. */
const tenths = (count) => (UNIT * BigInt(count)) / 10n;

test('an empty jar is drawn empty, on the smallest scale', () => {
  assert.deepEqual(jarLevel([]), { total: 0n, count: 0, scale: UNIT * 10n, steps: 0 });
});

test('the example’s three tips fill the jar to 8.5 of 10', () => {
  const level = jarLevel([tenths(50), tenths(25), tenths(10)]);
  assert.deepEqual(level, { total: tenths(85), count: 3, scale: UNIT * 10n, steps: 17 });
  assert.equal(JAR_STEPS, 20);
});

test('the sum is exact, down to the smallest part of a test XLM', () => {
  // Three tips of 0.1 are 0.3 exactly: counted with ordinary numbers they would not be.
  assert.equal(jarLevel([tenths(1), tenths(1), tenths(1)]).total, tenths(3));
  assert.equal(jarLevel([1n, 1n, 1n]).total, 3n);
  const large = 922_337_203_685n * UNIT;
  assert.equal(jarLevel([large, large]).total, large * 2n);
});

test('the scale is the smallest step that holds the sum, and a sum on a step fills the jar', () => {
  const cases = [
    [tenths(1), 10n],
    [tenths(100), 10n],
    [tenths(100) + 1n, 25n],
    [tenths(250), 25n],
    [tenths(251), 50n],
    [tenths(500), 50n],
    [tenths(501), 100n],
    [tenths(1000), 100n],
    [tenths(1001), 250n],
    [tenths(2500), 250n],
    [tenths(4999), 500n],
    [tenths(5001), 1000n],
    [tenths(123_456_7), 250_000n],
  ];
  for (const [sum, scale] of cases) {
    const level = jarLevel([sum]);
    assert.equal(level.scale, UNIT * scale, `the scale for ${sum}`);
    assert.ok(level.total <= level.scale, `${sum} runs over its scale`);
  }
  for (const full of [10n, 25n, 50n, 100n, 250n, 500n, 1000n]) {
    assert.equal(jarLevel([UNIT * full]).steps, JAR_STEPS, `${full} test XLM does not fill its jar`);
  }
});

test('the level is whole steps: at least one for any tip, never rounded up past what is there', () => {
  // The smallest amount there is still shows in the jar.
  assert.equal(jarLevel([1n]).steps, 1);
  assert.equal(jarLevel([tenths(1)]).steps, 1);
  // 4.9 of 10 is nine steps of twenty and not yet ten; 5 is ten.
  assert.equal(jarLevel([tenths(49)]).steps, 9);
  assert.equal(jarLevel([tenths(50)]).steps, 10);
  // Just over a step's top, the next scale starts well below full.
  assert.equal(jarLevel([tenths(100) + 1n]).steps, 8);
  for (let count = 0; count <= 3000; count += 7) {
    const level = jarLevel([tenths(count)]);
    assert.ok(Number.isInteger(level.steps) && level.steps >= 0 && level.steps <= JAR_STEPS, `${count} tenths gives ${level.steps} steps`);
    assert.equal(level.steps === 0, count === 0);
  }
});

test('the tips are counted as given, and their order changes nothing', () => {
  const one = jarLevel([tenths(125), tenths(30), tenths(10), tenths(5), tenths(200)]);
  const other = jarLevel([tenths(200), tenths(5), tenths(10), tenths(30), tenths(125)]);
  assert.deepEqual(one, other);
  assert.deepEqual(one, { total: tenths(370), count: 5, scale: UNIT * 50n, steps: 14 });
});
