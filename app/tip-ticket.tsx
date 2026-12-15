import type { ReactNode } from 'react';

/**
 * One tip, drawn as a small paper receipt: its note and its amount on the
 * first line, then who sent it and when.
 *
 * The list of real tips (`tips-list.tsx`) and the example view
 * (`example-jar.tsx`) both draw their tips with this, so the example looks
 * exactly like the real thing. A note is always plain text: a stranger wrote
 * it, so it is never turned into a link or into anything else.
 */
export function TipTicket(props: {
  /** The note that came with the tip, `''` when it had none. */
  readonly note: string;
  /** What to say in place of a note that is not there. */
  readonly noNoteWords: string;
  /** The amount, already in words ("2.5 test XLM"). */
  readonly amount: string;
  /** Who sent it, already in words ("From GABC…WXYZ"). */
  readonly from: string;
  /** The sender's whole wallet address, shown on hover; left out in the example. */
  readonly fromTitle?: string;
  /** When it was sent, already in words. */
  readonly when: string;
  /** A Stellar Expert link, where one may be drawn. */
  readonly children?: ReactNode;
}) {
  return (
    <li className="jar-ticket">
      <div className="jar-ticket-head">
        {props.note === '' ? (
          <p className="jar-ticket-note" data-none="">
            {props.noNoteWords}
          </p>
        ) : (
          <p className="jar-ticket-note">{props.note}</p>
        )}
        <span className="jar-ticket-amount">{props.amount}</span>
      </div>
      <div className="jar-ticket-foot">
        <span title={props.fromTitle}>{props.from}</span>
        <span>{props.when}</span>
        {props.children}
      </div>
    </li>
  );
}
