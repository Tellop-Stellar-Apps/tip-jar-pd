/**
 * What the tip form may send, what the list of tips shows after each answer,
 * and the small pieces of text the page makes from values.
 *
 * Held here:
 *  - `checkTip` (`app/tip-check.ts`): an empty amount is not a problem yet,
 *    an amount is read the reader's own way, and a note's room is counted the
 *    way the network counts it, tested on the limit and one on each side, with
 *    letters that take two (ş) and four (an emoji);
 *  - the list's states (`app/tips-view.ts`): it starts unasked, an older page
 *    goes under the tips already shown and never lists a tip twice, and a
 *    reading that fails never takes away tips that are on the page;
 *  - `app/tip-text.ts`: a short address, an amount in each language's own
 *    decimal mark, and a tip's date and time.
 *
 * Everything here is pure: nothing reaches the network.
 */

import assert from 'node:assert/strict';
import process from 'node:process';
import { test } from 'node:test';

// A tip's time is shown in the reader's own time zone: pinned here so the expected words are the same on every computer.
process.env.TZ = 'UTC';

const { checkTip } = await import('../app/tip-check.ts');
const { sentAtWords, shortAddress, testMoneyWords } = await import('../app/tip-text.ts');
const { NOT_ASKED, afterNewest, afterOlder, startNewest, startOlder } = await import('../app/tips-view.ts');
const { NOTE_MAX_BYTES, noteBytes } = await import('../lib/stellar/tip-jar.ts');
const { FRIEND, WALLET } = await import('./fixtures/stellar/fake-network.mjs');
const { referenceOf } = await import('./fixtures/tip-jar/payments.mjs');

const UNIT = BigInt(10_000_000);

/** A tip as `loadTips` answers it, made from a small number. */
function tip(place, note = '') {
  return { id: String(place), from: FRIEND.publicKey(), stroops: UNIT, note, sentAt: '2026-12-04T19:21:07Z', hash: referenceOf(place) };
}

const listed = (tips, older) => ({ ok: true, state: 'listed', tips, older });

test('an empty amount is not a problem yet, and nothing can be sent', () => {
  for (const typedAmount of ['', '   ']) {
    const check = checkTip(typedAmount, '', 'en');
    assert.equal(check.stroops, null);
    assert.equal(check.amountProblem, null);
    assert.equal(check.ready, false);
  }
});

test('an amount is read the reader’s own way, and anything else says why', () => {
  assert.deepEqual(checkTip('5', '', 'en'), { stroops: UNIT * BigInt(5), amountProblem: null, note: '', noteUsed: 0, noteFits: true, ready: true });
  assert.equal(checkTip('2.5', '', 'en').stroops, BigInt(25_000_000));
  assert.equal(checkTip('2,5', '', 'tr').stroops, BigInt(25_000_000));
  assert.equal(checkTip('0.0000001', '', 'en').stroops, BigInt(1), 'the smallest part of test XLM is an amount');
  for (const [typedAmount, locale, problem] of [
    ['0', 'en', 'not-positive'],
    ['-1', 'en', 'not-positive'],
    ['abc', 'en', 'not-a-number'],
    ['1,000', 'en', 'thousands'],
    ['1.000', 'tr', 'thousands'],
    ['0.00000001', 'en', 'too-many-decimals'],
  ]) {
    const check = checkTip(typedAmount, 'hello', locale);
    assert.equal(check.amountProblem, problem, typedAmount);
    assert.equal(check.stroops, null, typedAmount);
    assert.equal(check.ready, false, typedAmount);
  }
});

test('a note fits up to its limit, counted as the network counts it', () => {
  assert.equal(NOTE_MAX_BYTES, 28);
  const cases = [
    ['a'.repeat(27), 27, true],
    ['a'.repeat(28), 28, true],
    ['a'.repeat(29), 29, false],
    // "ş" takes two: fourteen of them fill the note, and one more letter is too many.
    ['ş'.repeat(14), 28, true],
    [`${'ş'.repeat(14)}a`, 29, false],
    ['ş'.repeat(15), 30, false],
    // An emoji takes four: seven fill the note.
    ['🙂'.repeat(7), 28, true],
    ['🙂'.repeat(7) + 'a', 29, false],
  ];
  for (const [typedNote, used, fits] of cases) {
    const check = checkTip('1', typedNote, 'tr');
    assert.equal(check.noteUsed, used, typedNote);
    assert.equal(check.noteUsed, noteBytes(typedNote), typedNote);
    assert.equal(check.noteFits, fits, typedNote);
    assert.equal(check.ready, fits, typedNote);
    assert.equal(check.note, typedNote, 'a note is never cut');
  }
});

test('the spaces around a note do not travel and are not counted', () => {
  const check = checkTip('1', `   ${'a'.repeat(28)}  `, 'en');
  assert.equal(check.note, 'a'.repeat(28));
  assert.equal(check.noteUsed, 28);
  assert.equal(check.ready, true);
  assert.equal(checkTip('1', '    ', 'en').note, '');
});

test('a note that does not fit stops the tip even when the amount is fine, and the other way round', () => {
  assert.equal(checkTip('1', 'a'.repeat(29), 'en').ready, false);
  assert.equal(checkTip('', 'hello', 'en').ready, false);
  assert.equal(checkTip('1', 'hello', 'en').ready, true);
});

test('the list starts unasked, and its first reading shows the tips, an unknown wallet or the reason', () => {
  assert.deepEqual(NOT_ASKED, { kind: 'not-asked' });
  assert.deepEqual(startNewest(NOT_ASKED), { kind: 'reading' });
  const tips = [tip(30, 'thanks'), tip(20)];
  assert.deepEqual(afterNewest({ kind: 'reading' }, listed(tips, '20')), { kind: 'listed', tips, older: '20', reading: null, problem: null });
  assert.deepEqual(afterNewest({ kind: 'reading' }, listed([], null)), { kind: 'listed', tips: [], older: null, reading: null, problem: null });
  assert.deepEqual(afterNewest({ kind: 'reading' }, { ok: true, state: 'not-funded' }), { kind: 'not-funded' });
  assert.deepEqual(afterNewest({ kind: 'reading' }, { ok: false, reason: 'busy' }), { kind: 'problem', reason: 'busy' });
  // From an unknown wallet or a failed reading, asking again starts over.
  assert.deepEqual(startNewest({ kind: 'not-funded' }), { kind: 'reading' });
  assert.deepEqual(startNewest({ kind: 'problem', reason: 'busy' }), { kind: 'reading' });
});

test('an older page goes under the tips already shown, and no tip is listed twice', () => {
  const first = afterNewest({ kind: 'reading' }, listed([tip(30), tip(20)], '20'));
  const asking = startOlder(first);
  assert.equal(asking.reading, 'older');
  assert.deepEqual(asking.tips, first.tips, 'the tips stay while the older page is read');
  const second = afterOlder(asking, listed([tip(20), tip(10, 'older one')], '10'));
  assert.deepEqual(second.tips.map((entry) => entry.id), ['30', '20', '10']);
  assert.equal(second.older, '10');
  assert.equal(second.reading, null);
  // A page of the record with no tips in it still moves the place on.
  const third = afterOlder(startOlder(second), listed([], '5'));
  assert.deepEqual(third.tips.map((entry) => entry.id), ['30', '20', '10']);
  assert.equal(third.older, '5');
  // The end of the record: nothing older is left to ask for.
  const last = afterOlder(startOlder(third), listed([tip(4)], null));
  assert.equal(last.older, null);
  assert.equal(startOlder(last), last, 'a list with nothing older does not ask');
});

test('only a list that has an older page, and is not reading, can ask for it', () => {
  assert.equal(startOlder(NOT_ASKED), NOT_ASKED);
  const reading = startNewest(afterNewest({ kind: 'reading' }, listed([tip(30)], '30')));
  assert.equal(reading.reading, 'newest');
  assert.equal(startOlder(reading), reading);
  assert.deepEqual(afterOlder({ kind: 'reading' }, listed([tip(1)], null)), { kind: 'reading' });
});

test('a reading that fails never takes away the tips on the page', () => {
  const shown = afterNewest({ kind: 'reading' }, listed([tip(30, 'kept'), tip(20)], '20'));
  const olderFailed = afterOlder(startOlder(shown), { ok: false, reason: 'unreachable' });
  assert.deepEqual(olderFailed.tips, shown.tips);
  assert.equal(olderFailed.older, '20', 'the same older page can be asked for again');
  assert.deepEqual(olderFailed.problem, { page: 'older', reason: 'unreachable' });
  assert.equal(olderFailed.reading, null);

  const again = startNewest(olderFailed);
  assert.equal(again.problem, null, 'asking again clears the earlier reason');
  assert.equal(again.reading, 'newest');
  const newestFailed = afterNewest(again, { ok: false, reason: 'busy' });
  assert.deepEqual(newestFailed.tips, shown.tips);
  assert.deepEqual(newestFailed.problem, { page: 'newest', reason: 'busy' });
});

test('reading the newest page again puts the newest tip on top and starts the older pages over', () => {
  const shown = afterOlder(startOlder(afterNewest({ kind: 'reading' }, listed([tip(30)], '30'))), listed([tip(20)], '20'));
  const fresh = afterNewest(startNewest(shown), listed([tip(40, 'just sent'), tip(30)], '30'));
  assert.deepEqual(fresh.tips.map((entry) => entry.id), ['40', '30']);
  assert.equal(fresh.older, '30');
  // The test network was cleared between two readings: the wallet is not known any more.
  assert.deepEqual(afterNewest(startNewest(shown), { ok: true, state: 'not-funded' }), { kind: 'not-funded' });
  assert.deepEqual(afterOlder(startOlder(shown), { ok: true, state: 'not-funded' }), { kind: 'not-funded' });
});

test('a wallet address is shortened to its first and last four characters', () => {
  const address = WALLET.publicKey();
  assert.equal(address.length, 56);
  assert.equal(shortAddress(address), `${address.slice(0, 4)}…${address.slice(-4)}`);
  assert.equal(shortAddress('GABCDEFGHIJK'), 'GABCDEFGHIJK', 'twelve characters are short enough already');
  assert.equal(shortAddress('GABCDEFGHIJKL'), 'GABC…IJKL');
});

test('an amount reads as test XLM with each language’s own decimal mark', () => {
  assert.equal(testMoneyWords(BigInt(25_000_000), 'en'), '2.5 test XLM');
  assert.equal(testMoneyWords(BigInt(25_000_000), 'tr'), '2,5 test XLM');
  assert.equal(testMoneyWords(UNIT * BigInt(5), 'en'), '5 test XLM');
  assert.equal(testMoneyWords(BigInt(1), 'tr'), '0,0000001 test XLM');
});

test('a tip’s moment is written the reader’s way', () => {
  const english = sentAtWords('2026-12-04T19:21:07Z', 'en');
  assert.ok(english.includes('Dec 4, 2026'), english);
  assert.match(english, /7:21\sPM/u);
  const turkish = sentAtWords('2026-12-04T19:21:07Z', 'tr');
  assert.ok(turkish.includes('4 Ara 2026'), turkish);
  assert.ok(turkish.includes('19:21'), turkish);
});
