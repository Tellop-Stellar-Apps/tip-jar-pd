'use client';

import { PencilLine } from 'lucide-react';
import { useState } from 'react';

import { t } from '../lib/i18n/index.js';
import type { Locale } from '../lib/i18n/index.js';

import { JarForm } from './jar-form.tsx';
import type { JarLimits } from './jar-form.tsx';
import type { Jar } from './jar-shape.ts';

/**
 * The owner's folded "Change the jar": the same form that set the jar up,
 * opened from the saved jar.
 *
 * The form is on the page only while the fold is open. Closing the fold takes
 * the form away with everything typed into it, so an address that was typed
 * and never saved cannot be saved by mistake later: the next opening starts
 * from the saved jar again (AGENTS.md rule 6d). Every tip goes to the saved
 * wallet, and a payment cannot be taken back.
 */
export function JarChange(props: { readonly locale: Locale; readonly jar: Jar; readonly limits: JarLimits }) {
  const { locale } = props;
  const [open, setOpen] = useState(false);
  return (
    <details className="jar-change" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary>
        <PencilLine aria-hidden="true" />
        {t('jar.change', locale)}
      </summary>
      {open ? (
        <div className="jar-change-body">
          <p className="jar-small">{t('jar.changeIntro', locale)}</p>
          <JarForm jar={props.jar} limits={props.limits} locale={locale} />
        </div>
      ) : null}
    </details>
  );
}
