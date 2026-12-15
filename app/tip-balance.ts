/**
 * The connected wallet's test XLM, as the wallet card holds it, and what each
 * reading of it becomes.
 *
 * The card (`wallet-card.tsx`) reads the wallet's test XLM when the visitor
 * connects it, and once more after a change: free test XLM arrived, or a tip
 * went through. The tip form stands inside the card only while the wallet
 * holds test XLM, so what a failed second reading becomes matters:
 *
 *  - a first reading that fails shows the reason and "Try again";
 *  - a reading that fails while an amount is on the card keeps that amount
 *    and marks it as maybe out of date ({@link BalanceState} `unread`). The
 *    tip form stays, and with it the thank-you line of the tip that just went
 *    through: a visitor who paid is never left with only an error.
 *
 * Pure, with no network: the page and the checks in `tests/` call the same code.
 */

import type { BalancesResult } from '../lib/stellar/horizon.ts';
import type { StellarProblem } from '../lib/stellar/network.ts';

/** The connected wallet's test XLM. */
export type BalanceState =
  | { readonly kind: 'reading' }
  | { readonly kind: 'not-funded' }
  | {
      readonly kind: 'funded';
      /** The amount as the network wrote it ("12.5000000"). */
      readonly testMoney: string;
      /** Why the latest reading failed, so the amount may be out of date; `null` when it is fresh. */
      readonly unread: StellarProblem | null;
    }
  | { readonly kind: 'problem'; readonly reason: StellarProblem };

/**
 * What the card holds once a reading answered. `before` is what it held until
 * then: only an amount that was already on the card survives a failed reading.
 */
export function balanceAfter(before: BalanceState, answer: BalancesResult): BalanceState {
  if (answer.ok) return answer.state === 'funded' ? { kind: 'funded', testMoney: answer.testMoney, unread: null } : { kind: 'not-funded' };
  if (before.kind === 'funded') return { kind: 'funded', testMoney: before.testMoney, unread: answer.reason };
  return { kind: 'problem', reason: answer.reason };
}

/**
 * Whether a new reading leaves on the card what it shows now. An amount stays
 * while it is read again, and the tip form with it; from any other state the
 * card says "Reading your test XLM…" until the answer comes.
 */
export function staysWhileRead(before: BalanceState): boolean {
  return before.kind === 'funded';
}
