/**
 * The owner's form for the jar, as far as it can be decided without drawing
 * it: what the boxes hold, when "Save the jar" may be pressed, and what the
 * app's answer to a save means.
 *
 *  - {@link draftOf}: what the boxes hold when the form opens: the saved jar,
 *    or nothing yet. A form that was closed opens from this again, so a draft
 *    that was never saved is forgotten (AGENTS.md rule 6d).
 *  - {@link draftIsWhole}: all three boxes hold something. Until then the save
 *    button rests: a press could only be refused.
 *  - {@link afterAnswer}: "saved" only when the app answered with the jar it
 *    kept, for the wallet that was typed (AGENTS.md rule 4a). Anything else is
 *    a refusal with its words, and what was typed is kept.
 *  - {@link afterTyping}: "Your jar is saved." was about what stood in the
 *    boxes then, so it goes once a box changes.
 *
 * Pure, with no network: the page and the checks in `tests/` call the same code.
 */

import type { Jar } from './jar-shape.ts';

/** What the three boxes hold, as typed. */
export type JarDraft = {
  readonly walletAddress: string;
  readonly title: string;
  readonly thanks: string;
};

/** One of the three boxes. */
export type JarBox = keyof JarDraft;

/** Where a save stands. */
export type JarSave =
  | { readonly kind: 'resting' }
  | { readonly kind: 'saving' }
  /** The app answered with the jar it kept. */
  | { readonly kind: 'saved' }
  /** The save did not go through; `problemKey` names the words to show. */
  | { readonly kind: 'refused'; readonly problemKey: string };

export const RESTING: JarSave = Object.freeze({ kind: 'resting' });
export const SAVING: JarSave = Object.freeze({ kind: 'saving' });

/** The words for a save whose answer could not be read or does not show what was kept. */
const UNCONFIRMED = 'error.saveUnconfirmed';

/** What the boxes hold when the form opens: the saved jar, or three empty boxes. */
export function draftOf(jar: Jar | null): JarDraft {
  return { walletAddress: jar?.walletAddress ?? '', title: jar?.title ?? '', thanks: jar?.thanks ?? '' };
}

/** Whether every box holds something. The app's records check the rest when the jar is saved. */
export function draftIsWhole(draft: JarDraft): boolean {
  return draft.walletAddress.trim() !== '' && draft.title.trim() !== '' && draft.thanks.trim() !== '';
}

/** Whether the save button rests: while a save is underway, and while a box is still empty. */
export function saveRests(draft: JarDraft, save: JarSave): boolean {
  return save.kind === 'saving' || !draftIsWhole(draft);
}

/**
 * What the app's answer to a save means. `accepted` is whether the app said
 * yes; `answer` is what it sent back, read as JSON, whatever that is.
 */
export function afterAnswer(draft: JarDraft, accepted: boolean, answer: unknown): JarSave {
  const body = typeof answer === 'object' && answer !== null ? (answer as { problem?: unknown; jar?: unknown }) : {};
  if (!accepted) return { kind: 'refused', problemKey: typeof body.problem === 'string' ? body.problem : UNCONFIRMED };
  const kept = typeof body.jar === 'object' && body.jar !== null ? (body.jar as { walletAddress?: unknown }) : {};
  // Saved only when the app answers with the jar it kept, for the wallet that was typed.
  if (typeof kept.walletAddress !== 'string' || kept.walletAddress !== draft.walletAddress.trim()) {
    return { kind: 'refused', problemKey: UNCONFIRMED };
  }
  return { kind: 'saved' };
}

/** A save whose answer never came or could not be read. */
export function afterNoAnswer(): JarSave {
  return { kind: 'refused', problemKey: UNCONFIRMED };
}

/** What stays of the last save once the owner types in a box: a refusal's words stay until the next try, "saved" goes. */
export function afterTyping(save: JarSave): JarSave {
  return save.kind === 'saved' ? RESTING : save;
}
