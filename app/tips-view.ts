/**
 * What the list of tips shows, decided from what the public record answered.
 *
 * The list starts unasked: nothing is read from the network until a press
 * (AGENTS.md rule 3). Each answer of `loadTips` (`lib/stellar/tip-jar.ts`) then
 * moves it on through the functions here. `tips-reading.ts` decides when the
 * record is read and calls them; `tips-list.tsx` only draws the result:
 *
 *  - {@link startNewest} and {@link afterNewest}: the newest page. It is read
 *    on "Show recent tips", on "Read again", and once after a tip went through.
 *  - {@link startOlder} and {@link afterOlder}: the next, older page, added
 *    under the tips already shown.
 *
 * A reading that fails never takes away tips that are already on the page.
 * Pure, with no network: the page and the checks in `tests/` call the same code.
 */

import type { StellarProblem } from '../lib/stellar/network.ts';
import type { Tip, TipsReading } from '../lib/stellar/tip-jar.ts';

/** Which page a reading asked for. */
export type TipsPage = 'newest' | 'older';

export type TipsState =
  /** Nothing was asked yet: the page shows the button that asks. */
  | { readonly kind: 'not-asked' }
  /** The first reading is underway. */
  | { readonly kind: 'reading' }
  /** The network has never seen the jar's wallet: no test XLM yet, or the test network was cleared. */
  | { readonly kind: 'not-funded' }
  /** The first reading failed, so there is nothing to show but the reason. */
  | { readonly kind: 'problem'; readonly reason: StellarProblem }
  | {
      readonly kind: 'listed';
      /** Every tip read so far, newest first. */
      readonly tips: readonly Tip[];
      /** Where the next, older page starts; `null` when the record has nothing older. */
      readonly older: string | null;
      /** The reading underway, if any: the buttons rest meanwhile. */
      readonly reading: TipsPage | null;
      /** The last reading's failure, and which page it was for; the tips above it stay. */
      readonly problem: { readonly page: TipsPage; readonly reason: StellarProblem } | null;
    };

export const NOT_ASKED: TipsState = Object.freeze({ kind: 'not-asked' });

/** The newest page is being read. Tips already on the page stay while it is. */
export function startNewest(state: TipsState): TipsState {
  if (state.kind === 'listed') return { ...state, reading: 'newest', problem: null };
  return { kind: 'reading' };
}

/** The newest page answered: it replaces the list, so the newest tip is on top again. */
export function afterNewest(state: TipsState, answer: TipsReading): TipsState {
  if (!answer.ok) {
    if (state.kind === 'listed') return { ...state, reading: null, problem: { page: 'newest', reason: answer.reason } };
    return { kind: 'problem', reason: answer.reason };
  }
  if (answer.state === 'not-funded') return { kind: 'not-funded' };
  return { kind: 'listed', tips: answer.tips, older: answer.older, reading: null, problem: null };
}

/** The next, older page is being read. Only a list that has one can ask. */
export function startOlder(state: TipsState): TipsState {
  if (state.kind !== 'listed' || state.older === null || state.reading !== null) return state;
  return { ...state, reading: 'older', problem: null };
}

/** The older page answered: its tips go under the ones already shown, and no tip is ever listed twice. */
export function afterOlder(state: TipsState, answer: TipsReading): TipsState {
  if (state.kind !== 'listed') return state;
  if (!answer.ok) return { ...state, reading: null, problem: { page: 'older', reason: answer.reason } };
  if (answer.state === 'not-funded') return { kind: 'not-funded' };
  const shown = new Set(state.tips.map((tip) => tip.id));
  const added = answer.tips.filter((tip) => !shown.has(tip.id));
  return { kind: 'listed', tips: [...state.tips, ...added], older: answer.older, reading: null, problem: null };
}
