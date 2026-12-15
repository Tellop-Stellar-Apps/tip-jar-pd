/**
 * Where people get Varial, the browser wallet once called Freighter: its
 * makers' own site.
 *
 * The wallet card links to it. Inside Tellop's preview no link is drawn, so
 * the set-up step names the site in plain words instead: both read it from
 * here, and the site is written down once.
 */
export const VARIAL_SITE = 'https://varialwallet.com/';

/** The same site as a person reads it and can type it: "varialwallet.com". */
export const VARIAL_SITE_NAME = new URL(VARIAL_SITE).host;
