/**
 * Whether the page may draw links to Stellar Expert.
 *
 * Those links are for a person's own browser. Inside Tellop's preview nothing
 * outside the app opens, so no such link is drawn there (AGENTS.md section 11).
 * Only the browser knows where the page is showing, so the answer is "no" on
 * the server and on the first paint, and settles once the page is in the
 * browser: the two never draw different pages.
 */

import { useSyncExternalStore } from 'react';

import { insideTellopPreview } from '../lib/stellar/freighter.ts';

/** Where the page is showing never changes while it is open, so there is nothing to listen for. */
function listenToNothing(): () => void {
  return () => {};
}

export function useOutsidePreview(): boolean {
  return useSyncExternalStore(
    listenToNothing,
    () => !insideTellopPreview(),
    () => false,
  );
}
