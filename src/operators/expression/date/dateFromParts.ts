import { evalExpr } from "../../../core/_internal";
import { Any, AnyObject, Options } from "../../../types";
import { parseTimezone } from "./_internal";

interface DateArgs extends AnyObject {
  year: number;
  month?: number;
  day?: number;
  isoWeekYear?: number;
  isoWeek?: number;
  isoDayOfWeek?: number;
  hour?: number;
  minute?: number;
  second?: number;
  millisecond?: number;
  timezone?: string;
}

/**
 * Constructs and returns a Date object given the date’s constituent properties.
 */
export const $dateFromParts = (obj: AnyObject, expr: Any, options: Options) => {
  const args = evalExpr(obj, expr, options) as DateArgs;
  const minuteOffset = parseTimezone(args.timezone, new Date());

  // The UTC setters carry out-of-range values into the next part like MongoDB.
  // Unlike Date.UTC, setUTCFullYear does not map years 0-99 to 1900-1999.
  const date = new Date(0);
  if (args.isoWeekYear !== undefined) {
    // ordinal date = week * 7 + weekday - (weekday of 4 January + 3)
    // See https://en.wikipedia.org/wiki/ISO_week_date
    date.setUTCFullYear(args.isoWeekYear, 0, 4);
    const ordinal =
      (args.isoWeek ?? 1) * 7 +
      (args.isoDayOfWeek ?? 1) -
      ((date.getUTCDay() || 7) + 3);
    date.setUTCFullYear(args.isoWeekYear, 0, ordinal);
  } else {
    date.setUTCFullYear(args.year, (args.month ?? 1) - 1, args.day ?? 1);
  }

  // invert timezone to adjust the time to UTC
  date.setUTCHours(
    args.hour ?? 0,
    (args.minute ?? 0) - minuteOffset,
    args.second ?? 0,
    args.millisecond ?? 0
  );

  return date;
};
