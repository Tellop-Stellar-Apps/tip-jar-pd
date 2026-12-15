/**
 * Small pieces of text the tip jar's page makes from values: a wallet address
 * shortened for reading, an amount of test XLM, and the moment a tip was sent.
 *
 * Pure, with no network: the page and the checks in `tests/` call the same code.
 */

import { formatDate, formatDecimal, formatTime } from '../lib/format.js';
import { t } from '../lib/i18n/index.js';
import type { Locale } from '../lib/i18n/index.js';
import { formatTestMoney } from '../lib/stellar/network.ts';

/** A wallet address shortened for reading: its first and last four characters. */
export function shortAddress(address: string): string {
  return address.length <= 12 ? address : `${address.slice(0, 4)}…${address.slice(-4)}`;
}

/** An amount counted in stroops, as a person reads it: "2.5 test XLM" in English, "2,5 test XLM" in Turkish. */
export function testMoneyWords(stroops: bigint, locale: Locale): string {
  return t('stellar.testMoney', locale, { amount: formatDecimal(formatTestMoney(stroops), locale) });
}

/**
 * The moment a tip was sent, written the reader's way and in their own time
 * zone. `sentAt` is what the public record holds ("2026-12-04T19:21:07Z").
 */
export function sentAtWords(sentAt: string, locale: Locale): string {
  return t('tips.sentAt', locale, { date: formatDate(sentAt, locale), time: formatTime(sentAt, locale) });
}
