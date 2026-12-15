import { formatDecimal } from '../lib/format.js';
import { t } from '../lib/i18n/index.js';
import type { Locale } from '../lib/i18n/index.js';
import { formatTestMoney } from '../lib/stellar/network.ts';

import { JAR_STEPS } from './jar-level.ts';
import type { JarLevel } from './jar-level.ts';
import { testMoneyWords } from './tip-text.ts';

/**
 * The jar as a meter: a measuring jar that fills with honey up to the sum of
 * the tips, with the sum and the count of tips written under it.
 *
 * It only draws. The numbers come from `jar-level.ts`; the example jar
 * (`example-jar.tsx`) hands it the example's tips, the list of real tips
 * (`tips-list.tsx`) the tips read so far. With `level` left out the jar is
 * drawn empty and says that no tips are read yet.
 *
 * The level is the honey's own `y` and `height` in the drawing, never a style
 * written while the page runs. A thin lighter line lies on the honey as its
 * surface and follows the same level; a short neck joins the lid to the glass.
 * The two numbers beside the jar are its scale: the top line and the half
 * line. The whole drawing is one picture for a screen reader, which reads the
 * same facts from its label.
 */

/** The drawing's own measures, in its own units (the `viewBox`). */
const GLASS = Object.freeze({ left: 15, width: 90, top: 21, height: 126, corner: 20 });
/**
 * The scale's top line and the jar's floor: the honey stands between them. One step of the level is 5.5 units
 * high, a number that stays exact however many steps are added up.
 */
const SCALE_TOP = 37;
const FLOOR = 147;
const STEP = (FLOOR - SCALE_TOP) / JAR_STEPS;
const QUARTERS = Object.freeze([1, 2, 3, 4]);
/** The honey's surface line: this thick, or as thick as the honey when there is less of it. */
const SURFACE = 3;

/** A number of the scale, written the reader's way: "12.5" in English, "12,5" in Turkish. */
function scaleWords(stroops: bigint, locale: Locale): string {
  return formatDecimal(formatTestMoney(stroops), locale);
}

export function JarMeter(props: {
  readonly locale: Locale;
  /** The jar's level; `null` while no tips are read yet. */
  readonly level: JarLevel | null;
  /** The line under the sum, already in words ("Tips read so far: 3"); `null` when there is nothing to add. */
  readonly caption: string | null;
}) {
  const { locale, level } = props;
  const honey = level === null ? 0 : level.steps * STEP;
  const label =
    level === null
      ? t('meter.emptyLabel', locale)
      : t('meter.label', locale, { amount: testMoneyWords(level.total, locale), scale: testMoneyWords(level.scale, locale) });
  return (
    <div className="jar-meter">
      <div aria-label={label} className="jar-meter-glass" role="img">
        <svg aria-hidden="true" focusable="false" viewBox="0 0 120 152">
          <defs>
            <clipPath id="jar-meter-inside">
              <rect height={GLASS.height} rx={GLASS.corner} width={GLASS.width} x={GLASS.left} y={GLASS.top} />
            </clipPath>
          </defs>
          <rect className="jar-meter-neck" height="16" width="50" x="35" y="8" />
          <rect className="jar-meter-lid" height="10" rx="4" width="66" x="27" y="1" />
          <rect className="jar-meter-inside" height={GLASS.height} rx={GLASS.corner} width={GLASS.width} x={GLASS.left} y={GLASS.top} />
          <rect className="jar-meter-honey" clipPath="url(#jar-meter-inside)" height={honey} width={GLASS.width} x={GLASS.left} y={FLOOR - honey} />
          <rect
            className="jar-meter-surface"
            clipPath="url(#jar-meter-inside)"
            height={Math.min(SURFACE, honey)}
            width={GLASS.width}
            x={GLASS.left}
            y={FLOOR - honey}
          />
          {QUARTERS.map((quarter) => (
            <line
              className="jar-meter-tick"
              key={quarter}
              x1={quarter % 2 === 0 ? 86 : 94}
              x2="104"
              y1={FLOOR - quarter * 5 * STEP}
              y2={FLOOR - quarter * 5 * STEP}
            />
          ))}
          <rect className="jar-meter-edge" height={GLASS.height + 3} rx={GLASS.corner + 1.5} width={GLASS.width + 3} x={GLASS.left - 1.5} y={GLASS.top - 1.5} />
        </svg>
        {level === null ? null : (
          <>
            <span aria-hidden="true" className="jar-meter-mark jar-meter-mark-top">
              {scaleWords(level.scale, locale)}
            </span>
            <span aria-hidden="true" className="jar-meter-mark jar-meter-mark-half">
              {scaleWords(level.scale / BigInt(2), locale)}
            </span>
          </>
        )}
      </div>
      <div className="jar-meter-read">
        {level === null ? (
          <p className="jar-meter-total" data-empty="">
            {t('meter.notRead', locale)}
          </p>
        ) : (
          <p className="jar-meter-total">{testMoneyWords(level.total, locale)}</p>
        )}
        {props.caption === null ? null : <p className="jar-meter-caption">{props.caption}</p>}
      </div>
    </div>
  );
}
