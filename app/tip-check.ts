/**
 * What the tip form may send, decided from what the visitor has typed so far.
 *
 * The form asks this on every key press, so the visitor sees at once how much
 * room the note has left and why the send button rests:
 *
 *  - The amount is read the visitor's own way (`amount-text.ts`: "2,5" in
 *    Turkish, "2.5" in English). An empty box is not a problem yet; anything
 *    else that is not an amount above zero is.
 *  - The note travels as typed, without the spaces around it. Its room is
 *    counted the way the network counts it (`noteBytes`): at most
 *    `NOTE_MAX_BYTES`, where a letter such as "ş" takes two.
 *
 * Pure, with no network: the page and the checks in `tests/` call the same code.
 */

import type { Locale } from '../lib/i18n/index.js';
import { NOTE_MAX_BYTES, noteBytes } from '../lib/stellar/tip-jar.ts';

import { readAmount } from './amount-text.ts';
import type { AmountProblem } from './amount-text.ts';

export type TipCheck = {
  /** The amount, counted in stroops, once the box holds one; `null` until then. */
  readonly stroops: bigint | null;
  /** Why the typed amount cannot be used; `null` while the box is empty or holds an amount. */
  readonly amountProblem: AmountProblem | null;
  /** The note as it will travel: what was typed, without the spaces around it. */
  readonly note: string;
  /** How much of the note's room is used, out of `NOTE_MAX_BYTES`. */
  readonly noteUsed: number;
  /** Whether the note fits. A note that does not is never cut: the visitor shortens it. */
  readonly noteFits: boolean;
  /** Whether the tip can be sent as it stands. */
  readonly ready: boolean;
};

/** Reads what the visitor typed in the amount box and the note box, for a reader of `locale`. */
export function checkTip(typedAmount: string, typedNote: string, locale: Locale): TipCheck {
  const amount = readAmount(typedAmount, locale);
  const note = typedNote.trim();
  const noteUsed = noteBytes(note);
  const noteFits = noteUsed <= NOTE_MAX_BYTES;
  return {
    stroops: amount.ok ? amount.stroops : null,
    amountProblem: amount.ok || amount.problem === 'empty' ? null : amount.problem,
    note,
    noteUsed,
    noteFits,
    ready: amount.ok && noteFits,
  };
}
