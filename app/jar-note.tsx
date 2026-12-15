import type { ReactNode } from 'react';

/**
 * A note on the counter: one state of the page said in words, with a small
 * mark beside it, on a quiet ground of its own.
 *
 * The wallet card, the tip form and the list of tips use it for the states
 * that are not a button: no wallet here, another network, no test XLM yet, a
 * refusal and its reason. It only draws. Its words, and any `role` they
 * carry for a screen reader, are the caller's own.
 *
 *  - `quiet`: an ordinary state (steamed milk);
 *  - `warm`: something to do first, or a thank-you (honey foam);
 *  - `problem`: a refusal or a failed reading (a brick edge and a brick mark).
 */
export function JarNote(props: {
  readonly tone: 'quiet' | 'warm' | 'problem';
  /** A `lucide-react` icon. It is decoration: the words say everything. */
  readonly mark: ReactNode;
  readonly children: ReactNode;
}) {
  return (
    <div className="jar-note" data-tone={props.tone}>
      <span aria-hidden="true" className="jar-note-mark">
        {props.mark}
      </span>
      <div className="jar-note-words">{props.children}</div>
    </div>
  );
}
