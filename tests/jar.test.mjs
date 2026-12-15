/**
 * The tip jar the app keeps: its owner's wallet, a title and a thank-you line.
 *
 * Held here: the app starts with no jar, and reading never makes one; a save
 * sets the jar up and a second save changes that same jar; one owner's jar is
 * never another's; and a save is refused, with its own words, for a wallet
 * that is not a Stellar address and for a title or a thank-you line that is
 * empty or too long, each tested on its edge.
 *
 * The store is a throwaway one in the system's temporary folder
 * (`APP_DATA_FILE`), removed afterwards, as in `tests/data.test.mjs`. Nothing
 * here reaches the network.
 */

import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { after, test } from 'node:test';

import { MESSAGES } from '../lib/i18n/index.js';
import { CONTRACT_ID, FRIEND, WALLET } from './fixtures/stellar/fake-network.mjs';

const projectRoot = path.join(import.meta.dirname, '..');
const scratch = mkdtempSync(path.join(os.tmpdir(), 'tip-jar-checks-'));
const startedIn = process.cwd();
process.chdir(projectRoot);
process.env.APP_DATA_FILE = path.join(scratch, 'app.db');

const { DataError, JAR_OWNER_ID, MAX_JAR_THANKS_LENGTH, MAX_JAR_TITLE_LENGTH, closeStorage, findJarFor, saveJarFor } =
  await import('../lib/data/index.js');

after(async () => {
  await closeStorage();
  process.chdir(startedIn);
  rmSync(scratch, { recursive: true, force: true });
});

const ADDRESS = WALLET.publicKey();
const OTHER_ADDRESS = FRIEND.publicKey();
const JAR = Object.freeze({ walletAddress: ADDRESS, title: 'Coffee for the counter', thanks: 'Thank you, see you tomorrow!' });

/** Asserts that `save` is refused with exactly this message key, which has words in both languages. */
async function assertRefused(save, messageKey) {
  await assert.rejects(save, (error) => {
    assert.ok(error instanceof DataError, String(error));
    assert.equal(error.messageKey, messageKey);
    return true;
  });
  for (const locale of ['en', 'tr']) {
    assert.equal(typeof MESSAGES[locale][messageKey], 'string', `${locale} has no words for ${messageKey}`);
  }
}

test('the app starts with no jar, and looking for one does not make one', async () => {
  assert.equal(JAR_OWNER_ID, 'owner');
  assert.equal(await findJarFor(JAR_OWNER_ID), undefined);
  assert.equal(await findJarFor(JAR_OWNER_ID), undefined);
});

test('a save sets the jar up, trimmed, and a second save changes that same jar', async () => {
  const saved = await saveJarFor(JAR_OWNER_ID, { walletAddress: `  ${ADDRESS} `, title: '  Coffee for the counter ', thanks: JAR.thanks });
  assert.deepEqual(saved, { ownerId: 'owner', ...JAR });
  assert.deepEqual(await findJarFor(JAR_OWNER_ID), { ownerId: 'owner', ...JAR });

  const changed = { walletAddress: OTHER_ADDRESS, title: 'Çay kavanozu', thanks: 'Teşekkürler, afiyet olsun!' };
  assert.deepEqual(await saveJarFor(JAR_OWNER_ID, changed), { ownerId: 'owner', ...changed });
  assert.deepEqual(await findJarFor(JAR_OWNER_ID), { ownerId: 'owner', ...changed });
});

test("a jar is read by its owner's name: one person's jar is never another's", async () => {
  // A door id, as Tellop names anyone who is not the owner.
  const visitor = 'p_0123456789abcdefghijkl';
  assert.equal(await findJarFor(visitor), undefined);
  await saveJarFor(visitor, JAR);
  assert.equal((await findJarFor(visitor)).title, JAR.title);
  assert.equal((await findJarFor(JAR_OWNER_ID)).title, 'Çay kavanozu', "the owner's jar is untouched");
  for (const nobody of ['', '   ', undefined, null, 7]) {
    await assertRefused(() => findJarFor(nobody), 'error.ownerMissing');
    await assertRefused(() => saveJarFor(nobody, JAR), 'error.ownerMissing');
  }
});

test('a wallet that is not a Stellar address is refused, and the saved jar stays as it was', async () => {
  const before = await findJarFor(JAR_OWNER_ID);
  const wrong = [
    '',
    'my wallet',
    ADDRESS.toLowerCase(),
    ADDRESS.slice(0, 55),
    `${ADDRESS}A`,
    // The right shape with one character changed: its own check digits no longer match.
    `${ADDRESS.slice(0, 55)}${ADDRESS.endsWith('A') ? 'B' : 'A'}`,
    // A contract's address is not a wallet.
    CONTRACT_ID,
    undefined,
    42,
  ];
  for (const walletAddress of wrong) {
    await assertRefused(() => saveJarFor(JAR_OWNER_ID, { ...JAR, walletAddress }), 'error.stellarInvalidAddress');
  }
  await assertRefused(() => saveJarFor(JAR_OWNER_ID, undefined), 'error.stellarInvalidAddress');
  assert.deepEqual(await findJarFor(JAR_OWNER_ID), before);
});

test('a title is 1 to 60 characters: the edges are saved, empty and 61 are refused', async () => {
  assert.equal(MAX_JAR_TITLE_LENGTH, 60);
  for (const title of ['T', 'ş'.repeat(60)]) {
    assert.equal((await saveJarFor(JAR_OWNER_ID, { ...JAR, title })).title, title);
  }
  // Spaces around a title do not count toward its length.
  assert.equal((await saveJarFor(JAR_OWNER_ID, { ...JAR, title: ` ${'t'.repeat(60)} ` })).title, 't'.repeat(60));
  await assertRefused(() => saveJarFor(JAR_OWNER_ID, { ...JAR, title: 't'.repeat(61) }), 'error.jarTitleTooLong');
  for (const title of ['', '   ', undefined, 5]) {
    await assertRefused(() => saveJarFor(JAR_OWNER_ID, { ...JAR, title }), 'error.jarTitleMissing');
  }
});

test('a thank-you line is 1 to 140 characters: the edges are saved, empty and 141 are refused', async () => {
  assert.equal(MAX_JAR_THANKS_LENGTH, 140);
  for (const thanks of ['!', 'ğ'.repeat(140)]) {
    assert.equal((await saveJarFor(JAR_OWNER_ID, { ...JAR, thanks })).thanks, thanks);
  }
  await assertRefused(() => saveJarFor(JAR_OWNER_ID, { ...JAR, thanks: 'x'.repeat(141) }), 'error.jarThanksTooLong');
  for (const thanks of ['', '   ', undefined, 5]) {
    await assertRefused(() => saveJarFor(JAR_OWNER_ID, { ...JAR, thanks }), 'error.jarThanksMissing');
  }
});

test('a refused save changes nothing', async () => {
  const before = await saveJarFor(JAR_OWNER_ID, JAR);
  await assertRefused(() => saveJarFor(JAR_OWNER_ID, { ...JAR, title: 'A new title', thanks: '' }), 'error.jarThanksMissing');
  assert.deepEqual(await findJarFor(JAR_OWNER_ID), before);
});
