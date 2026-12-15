'use client';

import { TriangleAlert } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useId, useState } from 'react';
import type { FormEvent } from 'react';

import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';

import { t } from '../lib/i18n/index.js';
import type { Locale } from '../lib/i18n/index.js';

import { RESTING, SAVING, afterAnswer, afterNoAnswer, afterTyping, draftIsWhole, draftOf, saveRests } from './jar-draft.ts';
import type { JarBox, JarDraft, JarSave } from './jar-draft.ts';
import { JarNote } from './jar-note.tsx';
import type { Jar } from './jar-shape.ts';

/**
 * The owner's form for the jar: the wallet that receives the tips, a title
 * and a thank-you line. The first page draws it once to set the jar up, and
 * again, folded, to change it (`jar-change.tsx`). Only the app's owner ever
 * sees it.
 *
 * It sends the three values to `app/api/jar/route.js`, which checks them and
 * saves them. A refusal comes back as a message key and shows in the reader's
 * language, with what was typed kept. "Saved" shows only after the app
 * answered with the jar it saved (AGENTS.md rule 4a); the page is then drawn
 * again, so the jar shows as saved. The save button rests until every box
 * holds something, and a line beside it says so.
 *
 * A wallet address is longer than its box, so what was typed is written out
 * whole under the box, where the owner can check it to the last letter. A
 * refusal shows above the save button; when it is about the address, the
 * wallet box is marked too.
 *
 * What the boxes hold and what an answer means is decided in `jar-draft.ts`.
 * {@link JarFormView} only draws; {@link JarForm} holds what was typed.
 */

/** The most characters the title and the thank-you line may hold, as the app's records refuse beyond. */
export type JarLimits = { readonly title: number; readonly thanks: number };

/** The one refusal that is about the wallet box: what was typed there is not a wallet address. */
const WALLET_REFUSED = 'error.stellarInvalidAddress';

/** The form, drawn from what was typed and where the save stands. It saves nothing. */
export function JarFormView(props: {
  readonly locale: Locale;
  readonly limits: JarLimits;
  readonly draft: JarDraft;
  readonly save: JarSave;
  readonly onType: (box: JarBox, typed: string) => void;
  readonly onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const { locale, limits, draft, save } = props;
  const ids = useId();
  const saving = save.kind === 'saving';
  const walletTyped = draft.walletAddress.trim() !== '';
  const walletRefused = save.kind === 'refused' && save.problemKey === WALLET_REFUSED;
  return (
    <form className="jar-form" noValidate onSubmit={props.onSubmit}>
      <Field data-invalid={walletRefused}>
        <FieldLabel htmlFor={`${ids}-wallet`}>{t('jar.walletLabel', locale)}</FieldLabel>
        <Input
          aria-describedby={walletTyped ? `${ids}-wallet-whole` : undefined}
          aria-invalid={walletRefused}
          autoCapitalize="characters"
          autoComplete="off"
          className="jar-address-box"
          disabled={saving}
          id={`${ids}-wallet`}
          onChange={(event) => props.onType('walletAddress', event.target.value)}
          spellCheck={false}
          value={draft.walletAddress}
        />
        {/* The box cannot show a whole address, so it is written out here: every letter, on two even lines. */}
        {walletTyped ? (
          <p className="jar-address jar-address-typed" id={`${ids}-wallet-whole`}>
            {draft.walletAddress}
          </p>
        ) : null}
        <FieldDescription>{t('jar.walletHint', locale)}</FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor={`${ids}-title`}>{t('jar.titleLabel', locale)}</FieldLabel>
        <Input
          autoComplete="off"
          disabled={saving}
          id={`${ids}-title`}
          maxLength={limits.title}
          onChange={(event) => props.onType('title', event.target.value)}
          value={draft.title}
        />
        <FieldDescription>{t('jar.titleHint', locale)}</FieldDescription>
      </Field>
      <Field>
        <FieldLabel htmlFor={`${ids}-thanks`}>{t('jar.thanksLabel', locale)}</FieldLabel>
        <Input
          autoComplete="off"
          disabled={saving}
          id={`${ids}-thanks`}
          maxLength={limits.thanks}
          onChange={(event) => props.onType('thanks', event.target.value)}
          value={draft.thanks}
        />
        <FieldDescription>{t('jar.thanksHint', locale)}</FieldDescription>
      </Field>
      {save.kind === 'refused' ? (
        <JarNote mark={<TriangleAlert />} tone="problem">
          <p className="m-0" role="alert">
            {t(save.problemKey, locale)}
          </p>
        </JarNote>
      ) : null}
      <div className="flex flex-wrap items-center gap-3">
        <Button className="jar-press" disabled={saveRests(draft, save)} size="lg" type="submit">
          {saving ? t('jar.saving', locale) : t('jar.save', locale)}
        </Button>
        {save.kind === 'saved' ? (
          <p className="m-0 text-sm" role="status">
            {t('jar.saved', locale)}
          </p>
        ) : null}
        {/* Why the button rests, while a box is still empty. */}
        {draftIsWhole(draft) ? null : <p className="jar-small">{t('jar.saveRests', locale)}</p>}
      </div>
    </form>
  );
}

export function JarForm(props: {
  readonly locale: Locale;
  /** The saved jar, to change it; `null` to set one up. */
  readonly jar: Jar | null;
  readonly limits: JarLimits;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<JarDraft>(() => draftOf(props.jar));
  const [save, setSave] = useState<JarSave>(RESTING);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saveRests(draft, save)) return;
    setSave(SAVING);
    let next: JarSave;
    try {
      const response = await fetch('/api/jar', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(draft),
      });
      next = afterAnswer(draft, response.ok, await response.json());
    } catch {
      next = afterNoAnswer();
    }
    setSave(next);
    if (next.kind === 'saved') router.refresh();
  };

  return (
    <JarFormView
      draft={draft}
      limits={props.limits}
      locale={props.locale}
      onSubmit={(event) => void submit(event)}
      onType={(box, typed) => {
        setDraft((before) => ({ ...before, [box]: typed }));
        setSave(afterTyping);
      }}
      save={save}
    />
  );
}
