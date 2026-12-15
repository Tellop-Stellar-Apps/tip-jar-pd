/**
 * The owner's form for the jar, as far as it is decided without drawing it
 * (`app/jar-draft.ts`).
 *
 * Held here:
 *  - a form opens from the saved jar, or from three empty boxes: a form that
 *    was closed and opened again holds the saved jar, never an old draft;
 *  - "Save the jar" rests until every box holds something, and while a save
 *    is underway;
 *  - "saved" is said only when the app answered with the jar it kept, for the
 *    wallet that was typed; anything else is a refusal with words;
 *  - "Your jar is saved." goes once a box changes, and a refusal's words stay
 *    until the next try.
 *
 * Everything here is pure. `tests/jar-route.test.mjs` holds the same reading
 * against the real answers of the address that saves the jar.
 */

import assert from 'node:assert/strict';
import { test } from 'node:test';

import { RESTING, SAVING, afterAnswer, afterNoAnswer, afterTyping, draftIsWhole, draftOf, saveRests } from '../app/jar-draft.ts';
import { MESSAGES } from '../lib/i18n/index.js';
import { FRIEND, WALLET } from './fixtures/stellar/fake-network.mjs';

const ADDRESS = WALLET.publicKey();
const JAR = Object.freeze({ walletAddress: ADDRESS, title: 'Coffee for the counter', thanks: 'Thank you, see you tomorrow!' });
const SAVED = Object.freeze({ kind: 'saved' });

test('a form opens from the saved jar, or from three empty boxes', () => {
  assert.deepEqual(draftOf(null), { walletAddress: '', title: '', thanks: '' });
  assert.deepEqual(draftOf(JAR), { walletAddress: ADDRESS, title: JAR.title, thanks: JAR.thanks });
  // What a draft held before never comes back: the next opening reads the saved jar again.
  const draft = { ...draftOf(JAR), walletAddress: FRIEND.publicKey() };
  assert.notEqual(draft.walletAddress, JAR.walletAddress);
  assert.deepEqual(draftOf(JAR), { walletAddress: ADDRESS, title: JAR.title, thanks: JAR.thanks });
});

test('"Save the jar" rests until every box holds something, and while a save is underway', () => {
  assert.equal(draftIsWhole(draftOf(JAR)), true);
  assert.equal(saveRests(draftOf(JAR), RESTING), false);
  assert.equal(saveRests(draftOf(null), RESTING), true, 'three empty boxes');
  for (const box of ['walletAddress', 'title', 'thanks']) {
    for (const empty of ['', '   ']) {
      const draft = { ...draftOf(JAR), [box]: empty };
      assert.equal(draftIsWhole(draft), false, `${box} holds "${empty}"`);
      assert.equal(saveRests(draft, RESTING), true, box);
    }
  }
  assert.equal(saveRests(draftOf(JAR), SAVING), true);
  // After a save and after a refusal the owner can save again.
  assert.equal(saveRests(draftOf(JAR), SAVED), false);
  assert.equal(saveRests(draftOf(JAR), { kind: 'refused', problemKey: 'error.saveFailed' }), false);
});

test('"saved" is said only when the app answered with the jar it kept, for the wallet that was typed', () => {
  const draft = draftOf(JAR);
  assert.deepEqual(afterAnswer(draft, true, { jar: JAR }), SAVED);
  // The wallet was typed with spaces around it; the app keeps it without them.
  assert.deepEqual(afterAnswer({ ...draft, walletAddress: `  ${ADDRESS} ` }, true, { jar: JAR }), SAVED);

  const unconfirmed = { kind: 'refused', problemKey: 'error.saveUnconfirmed' };
  // A yes that does not show the jar, or shows another wallet, confirms nothing.
  for (const answer of [{ jar: { ...JAR, walletAddress: FRIEND.publicKey() } }, { jar: {} }, { jar: null }, { jar: 'saved' }, {}, null, 'ok', 7, []]) {
    assert.deepEqual(afterAnswer(draft, true, answer), unconfirmed, JSON.stringify(answer));
  }
  assert.deepEqual(afterNoAnswer(), unconfirmed);
});

test('a refusal shows the words the app named, or says the save could not be confirmed', () => {
  const draft = draftOf(JAR);
  assert.deepEqual(afterAnswer(draft, false, { problem: 'error.jarTitleMissing' }), { kind: 'refused', problemKey: 'error.jarTitleMissing' });
  // A "no" stays a refusal even when the answer also carries a jar.
  assert.deepEqual(afterAnswer(draft, false, { problem: 'error.cannotChange', jar: JAR }), { kind: 'refused', problemKey: 'error.cannotChange' });
  for (const answer of [{}, { problem: 7 }, null, 'no']) {
    assert.deepEqual(afterAnswer(draft, false, answer), { kind: 'refused', problemKey: 'error.saveUnconfirmed' }, JSON.stringify(answer));
  }
  for (const locale of ['en', 'tr']) {
    assert.equal(typeof MESSAGES[locale]['error.saveUnconfirmed'], 'string');
  }
});

test('"Your jar is saved." goes once a box changes; a refusal’s words stay until the next try', () => {
  assert.deepEqual(afterTyping(SAVED), RESTING);
  const refused = { kind: 'refused', problemKey: 'error.jarTitleMissing' };
  assert.equal(afterTyping(refused), refused);
  assert.equal(afterTyping(RESTING), RESTING);
  assert.equal(afterTyping(SAVING), SAVING);
});
