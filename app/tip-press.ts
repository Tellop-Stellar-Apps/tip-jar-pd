/**
 * One press of "Send the tip": what it sends, and what its answer becomes.
 *
 * The tip form (`tip-form.tsx`) holds what the visitor typed and draws it.
 * Every decision about a press is made here, so the checks in `tests/` can ask
 * the same code the page runs:
 *
 *  - {@link tipToSend}: the tip a press asks the wallet for. It goes from the
 *    connected wallet to the jar's wallet, for the amount as typed and read
 *    the visitor's own way, with the note. A press that may not send answers
 *    `null`, and the send button rests for the same reasons ({@link sendRests}).
 *  - {@link outcomeOf}: what the form shows once `sendTip` answered.
 *  - {@link afterTyping}: what stays of that once the visitor types again.
 *
 * A tip that was handed to the network and may still go through is never
 * offered again as it is. The button rests until the visitor changes a box,
 * and the warning with its link stays on the page until the next press: a
 * second tip sent while the first is unknown could make the visitor pay twice.
 *
 * Pure, with no network: nothing here sends anything.
 */

import type { Locale } from '../lib/i18n/index.js';
import type { StellarProblem } from '../lib/stellar/network.ts';
import type { TipRequest, TipSent } from '../lib/stellar/tip-jar.ts';

import type { Jar } from './jar-shape.ts';
import { checkTip } from './tip-check.ts';
import type { TipCheck } from './tip-check.ts';

/** How the last press ended. */
export type TipOutcome =
  /** The tip went through: `stroops` arrived, and `hash` is its reference code on the public record. */
  | { readonly kind: 'sent'; readonly stroops: bigint; readonly hash: string }
  /**
   * The tip was handed to the network, which did not tell what became of it:
   * it may still go through. `edited` turns true once the visitor changed a
   * box afterwards, which is what lets them send again.
   */
  | { readonly kind: 'pending'; readonly hash: string; readonly edited: boolean }
  /** The tip did not go through, and the public record holds nothing of it. */
  | { readonly kind: 'refused'; readonly reason: StellarProblem };

/** Everything one press of the send button is decided from. */
export type TipPress = {
  /** The reader's language: an amount is read their way ("2,5" in Turkish, "2.5" in English). */
  readonly locale: Locale;
  /** The connected wallet, which pays and signs. */
  readonly from: string;
  /** Whether anything on the wallet card is underway, a tip on its way included. */
  readonly busy: boolean;
  /** The jar the tip is for. */
  readonly jar: Jar;
  /** The amount box, as typed. */
  readonly amount: string;
  /** The note box, as typed. */
  readonly note: string;
  /** How the press before this one ended; `null` when there was none or it is forgotten. */
  readonly outcome: TipOutcome | null;
};

/**
 * Whether the send button rests: while anything on the card is underway, while
 * what is typed is not a tip yet, and while a tip may still arrive that the
 * visitor has not changed since.
 */
export function sendRests(busy: boolean, check: TipCheck, outcome: TipOutcome | null): boolean {
  if (busy || !check.ready) return true;
  return outcome !== null && outcome.kind === 'pending' && !outcome.edited;
}

/**
 * The tip this press sends, ready for `sendTip`; `null` when the press sends
 * nothing, which is exactly when the button rests.
 */
export function tipToSend(press: TipPress): TipRequest | null {
  const check = checkTip(press.amount, press.note, press.locale);
  if (sendRests(press.busy, check, press.outcome) || check.stroops === null) return null;
  return { from: press.from, jar: press.jar.walletAddress, stroops: check.stroops, note: check.note };
}

/** What the form shows after `sendTip` answered `answer` for a tip of `stroops`. */
export function outcomeOf(answer: TipSent, stroops: bigint): TipOutcome {
  if (answer.ok) return { kind: 'sent', stroops, hash: answer.hash };
  if (answer.reason === 'still-pending' && answer.hash !== null) return { kind: 'pending', hash: answer.hash, edited: false };
  return { kind: 'refused', reason: answer.reason };
}

/**
 * What stays of the last outcome once the visitor types in a box.
 *
 * A refusal was about what stood in the boxes then, so it goes. A thank-you
 * stays. A tip that may still arrive stays too, warning and link: typing only
 * marks it as changed, so the button wakes for a tip the visitor means to send.
 */
export function afterTyping(outcome: TipOutcome | null): TipOutcome | null {
  if (outcome === null || outcome.kind === 'sent') return outcome;
  if (outcome.kind === 'pending') return outcome.edited ? outcome : { ...outcome, edited: true };
  return null;
}

/**
 * The reference code the page may link to on Stellar Expert: only a payment
 * the public record holds or may come to hold. After a refusal there is none.
 */
export function referenceToShow(outcome: TipOutcome): string | null {
  return outcome.kind === 'refused' ? null : outcome.hash;
}

/**
 * Whether the wallet card reads the wallet's test XLM again after this
 * outcome: after a tip went through, and when the wallet turned out to hold
 * none (the card then offers free test XLM).
 */
export function walletToReadAgain(outcome: TipOutcome): boolean {
  return outcome.kind === 'sent' || (outcome.kind === 'refused' && outcome.reason === 'not-funded');
}
