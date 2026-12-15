/**
 * The jar as the pages hold it: the three things its owner set up.
 *
 * `findJarFor` in `lib/data/index.js` reads them on the server, and the first
 * page hands them to the parts that run in the browser. The same three go back
 * to `app/api/jar/route.js` when the owner saves the jar.
 */
export type Jar = {
  /** The wallet that receives the tips: a Stellar address starting with G. */
  readonly walletAddress: string;
  /** What visitors read on the jar. */
  readonly title: string;
  /** What a visitor reads right after their tip went through. */
  readonly thanks: string;
};
