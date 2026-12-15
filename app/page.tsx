import { BookOpenText, Coffee, Feather, Hourglass, Timer } from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import { JAR_OWNER_ID, MAX_JAR_THANKS_LENGTH, MAX_JAR_TITLE_LENGTH, findJarFor } from '../lib/data/index.js';
import { BACK_TO_OWNER, currentPerson } from '../lib/data/person.js';
import { getLocale, t } from '../lib/i18n/index.js';

import { ExampleJar } from './example-jar.tsx';
import { JarChange } from './jar-change.tsx';
import { JarCounter } from './jar-counter.tsx';
import { JarForm } from './jar-form.tsx';
import type { Jar } from './jar-shape.ts';
import { VARIAL_SITE_NAME } from './varial.ts';

/**
 * The first page: a tip jar on Stellar's test network.
 *
 * `data-tellop-app-marker` is what Tellop looks for to know the page really
 * drew. Keep it on the outermost element of the first page.
 *
 * The page is two columns on a wide screen and one on a phone (`.jar-stage`
 * in `globals.css`). Left: what the app is and what it shows about Stellar,
 * in a few words, then the one thing to do. Right: the jar, with its meter and
 * its tips. Under both: "How it works" in four steps. What the one thing to do
 * and the jar are depends on two things this page reads on the server, for
 * each visit:
 *
 *  - the jar (`findJarFor`), the app's one record: its owner's wallet address,
 *    a title and a thank-you line. The app starts without one;
 *  - who is looking (`currentPerson()`): only the app's owner sets the jar up
 *    or changes it.
 *
 * No jar yet: the jar on the right is an example that needs no network
 * (`example-jar.tsx`); on a phone it comes before the working part, so the
 * first screen shows the app in use. The owner gets the set-up form, with a
 * fold on where a wallet comes from and what it needs before it can receive;
 * anyone else gets a line that says the jar is not ready. Jar set up: the
 * counter (`jar-counter.tsx`), where a visitor connects their wallet and
 * tips, and where the jar's tips are read from the public record; the owner
 * also gets a folded form to change the jar (`jar-change.tsx`), under the
 * till in the left column. Once a jar is set up its own title leads, so the
 * opening is drawn small (`data-compact`): the same words in less room.
 *
 * The server reaches no network: every Stellar call runs in the browser,
 * through `lib/stellar/`, and nothing is asked of the network as the page
 * loads. The app has no contract.
 */
export const dynamic = 'force-dynamic';

const findJar = findJarFor as (ownerId: string) => Promise<(Jar & { readonly ownerId: string }) | undefined>;

/** The form's limits, handed down from the server: the app's records refuse a longer title or thank-you line. */
const FORM_LIMITS = Object.freeze({ title: MAX_JAR_TITLE_LENGTH, thanks: MAX_JAR_THANKS_LENGTH });

export default async function Page() {
  const locale = getLocale();
  const person = await currentPerson();
  const saved = await findJar(JAR_OWNER_ID);
  const jar: Jar | null = saved === undefined ? null : { walletAddress: saved.walletAddress, title: saved.title, thanks: saved.thanks };
  // The owner looking at the app in a lower role has that role here, so they see what a visitor sees.
  const isOwner = person.role === 'owner';

  const intro = (
    <header className="jar-intro" data-compact={jar === null ? undefined : ''}>
      <p className="jar-notice">
        <Badge variant="outline">{t('stellar.testNetwork', locale)}</Badge>
        <span>{t('stellar.testMoneyApp', locale)}</span>
      </p>
      <h1 className="jar-title">
        <span aria-hidden="true" className="jar-mark">
          <Coffee />
        </span>
        {t('app.title', locale)}
      </h1>
      <p className="jar-tagline">{t('app.tagline', locale)}</p>
      <ul className="jar-facts">
        <li>
          <Timer aria-hidden="true" />
          <strong>{t('fact.speed', locale)}</strong>
          <span>{t('fact.speedNote', locale)}</span>
        </li>
        <li>
          <Feather aria-hidden="true" />
          <strong>{t('fact.cost', locale)}</strong>
          <span>{t('fact.costNote', locale)}</span>
        </li>
        <li>
          <BookOpenText aria-hidden="true" />
          <strong>{t('fact.open', locale)}</strong>
          <span>{t('fact.openNote', locale)}</span>
        </li>
      </ul>
    </header>
  );

  return (
    <main className="jar-page" data-tellop-app-marker="ok">
      <div className="jar-shell">
        <div className="jar-stage">
          {intro}
          {jar === null ? (
            <>
              <div className="jar-side">
                <ExampleJar locale={locale} />
              </div>
              {isOwner ? (
                <section aria-labelledby="set-up-title" className="jar-action jar-card">
                  <h2 className="jar-card-title" id="set-up-title">
                    {t('jar.setUpTitle', locale)}
                  </h2>
                  <p className="jar-card-intro">{t('jar.setUpIntro', locale)}</p>
                  <details className="jar-fold">
                    <summary>{t('jar.walletFirstAsk', locale)}</summary>
                    <p>{t('jar.walletFirst', locale, { site: VARIAL_SITE_NAME })}</p>
                  </details>
                  <JarForm jar={null} limits={FORM_LIMITS} locale={locale} />
                </section>
              ) : (
                <section aria-labelledby="not-set-up-title" className="jar-action jar-card" data-quiet="">
                  <span aria-hidden="true" className="jar-card-mark">
                    <Hourglass />
                  </span>
                  <h2 className="jar-card-title" id="not-set-up-title">
                    {t('jar.notSetUpTitle', locale)}
                  </h2>
                  <p className="jar-card-intro">{t('jar.notSetUpBody', locale)}</p>
                </section>
              )}
            </>
          ) : (
            <JarCounter jar={jar} locale={locale} />
          )}
          {jar !== null && isOwner ? <JarChange jar={jar} limits={FORM_LIMITS} locale={locale} /> : null}
        </div>

        <section aria-labelledby="how-title" className="jar-how">
          <h2 className="jar-how-title" id="how-title">
            {t('how.title', locale)}
          </h2>
          <ol className="jar-steps">
            <li>{t('how.step1', locale)}</li>
            <li>{t('how.step2', locale)}</li>
            <li>{t('how.step3', locale)}</li>
            <li>{t('how.step4', locale)}</li>
          </ol>
        </section>

        {person.preview ? (
          <a className="jar-link self-start" href={BACK_TO_OWNER}>
            {t('jar.backToOwner', locale)}
          </a>
        ) : null}
      </div>
    </main>
  );
}
