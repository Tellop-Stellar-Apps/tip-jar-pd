import { t } from '../lib/i18n/index.js';
import type { Locale } from '../lib/i18n/index.js';
import { explorerAccountUrl } from '../lib/stellar/network.ts';

import type { Jar } from './jar-shape.ts';

/**
 * The jar's sign: its title, and the wallet its tips go to.
 *
 * The wallet address is shown whole, so the jar's owner can check it letter
 * by letter: every tip goes there, and a payment cannot be taken back. Where
 * links may be drawn (never inside Tellop's preview), the sign also links to
 * that wallet on Stellar Expert, where anyone can see what it received.
 */
export function JarSign(props: {
  readonly locale: Locale;
  readonly jar: Jar;
  /** Whether Stellar Expert links may be drawn (`outside-preview.ts`). */
  readonly links: boolean;
}) {
  const { locale, jar } = props;
  const walletLink = props.links ? explorerAccountUrl(jar.walletAddress) : null;
  return (
    <header className="jar-sign">
      <h2 className="jar-sign-title" id="jar-title">
        {jar.title}
      </h2>
      <p className="jar-sign-label">{t('jar.walletShown', locale)}</p>
      <p className="jar-address">{jar.walletAddress}</p>
      {walletLink === null ? null : (
        <a className="jar-link" href={walletLink} rel="noopener noreferrer" target="_blank">
          {t('jar.seeWallet', locale)}
        </a>
      )}
    </header>
  );
}
