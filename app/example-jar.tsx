import { Heart } from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import { t } from '../lib/i18n/index.js';
import type { Locale } from '../lib/i18n/index.js';

import { jarLevel } from './jar-level.ts';
import { JarMeter } from './jar-meter.tsx';
import { testMoneyWords } from './tip-text.ts';
import { TipTicket } from './tip-ticket.tsx';

/**
 * An example jar, shown until the real one is set up.
 *
 * It lets a person see what the app does before any wallet or network is
 * there: a jar with a title, the jar's meter filled by three tips
 * (`jar-meter.tsx`), and those tips drawn exactly as real ones are
 * (`tip-ticket.tsx`). Nothing here is read from the network, nothing is a real
 * wallet or a real payment, and no Stellar Expert link is drawn. It is marked
 * "Example" so nobody takes it for the jar's own tips.
 *
 * Its words, the notes included, are in `lib/i18n/locales/`. The times are
 * plain words ("today"), never a formatted date: the server and the browser
 * can sit in different time zones, and both must draw the same page.
 */

const UNIT = BigInt(10_000_000);

/** The example's tips. The senders are made-up, shortened wallet names, never a real address. */
const EXAMPLE_TIPS = Object.freeze([
  { id: 'first', noteKey: 'sample.note1', stroops: UNIT * BigInt(5), sender: 'GCAF…7LXM', whenKey: 'sample.today' },
  { id: 'second', noteKey: 'sample.note2', stroops: (UNIT * BigInt(5)) / BigInt(2), sender: 'GDTE…Q4RA', whenKey: 'sample.yesterday' },
  { id: 'third', noteKey: null, stroops: UNIT, sender: 'GBNK…W2SE', whenKey: 'sample.lastWeek' },
] as const);

/** The words for one of the example's notes; each key is written out so Tellop's word checks can see it. */
function exampleNote(noteKey: 'sample.note1' | 'sample.note2' | null, locale: Locale): string {
  if (noteKey === 'sample.note1') return t('sample.note1', locale);
  if (noteKey === 'sample.note2') return t('sample.note2', locale);
  return '';
}

function exampleWhen(whenKey: 'sample.today' | 'sample.yesterday' | 'sample.lastWeek', locale: Locale): string {
  if (whenKey === 'sample.today') return t('sample.today', locale);
  if (whenKey === 'sample.yesterday') return t('sample.yesterday', locale);
  return t('sample.lastWeek', locale);
}

/** The example jar's level: what the meter shows for the three example tips. */
const EXAMPLE_LEVEL = jarLevel(EXAMPLE_TIPS.map((tip) => tip.stroops));

export function ExampleJar({ locale }: { readonly locale: Locale }) {
  return (
    <section aria-labelledby="example-jar-title" className="jar-shelf jar-example">
      <header className="jar-shelf-head">
        <Badge>{t('sample.badge', locale)}</Badge>
        <h2 className="jar-shelf-title" id="example-jar-title">
          {t('sample.title', locale)}
        </h2>
        <p className="jar-shelf-intro">{t('sample.explain', locale)}</p>
      </header>
      <div className="jar-shelf-body">
        <JarMeter caption={t('meter.exampleCount', locale, { count: String(EXAMPLE_LEVEL.count) })} level={EXAMPLE_LEVEL} locale={locale} />
        <ul className="jar-rail">
          {EXAMPLE_TIPS.map((tip) => (
            <TipTicket
              amount={testMoneyWords(tip.stroops, locale)}
              from={t('tips.from', locale, { wallet: tip.sender })}
              key={tip.id}
              noNoteWords={t('tips.noNote', locale)}
              note={exampleNote(tip.noteKey, locale)}
              when={exampleWhen(tip.whenKey, locale)}
            />
          ))}
        </ul>
      </div>
      <div className="jar-thanks">
        <Heart aria-hidden="true" className="jar-thanks-mark" />
        <div className="flex min-w-0 flex-col items-start gap-1">
          <p className="m-0 text-sm text-muted-foreground">{t('sample.afterTip', locale)}</p>
          <p className="jar-thanks-line">{t('sample.thanks', locale)}</p>
        </div>
      </div>
    </section>
  );
}
