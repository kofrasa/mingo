import { evalExpr } from "../../../core/_internal";
import { Any, AnyObject, Callback, Options } from "../../../types";
import { assert, isNil } from "../../../util";
import {
  adjustDate,
  computeDate,
  DATE_FORMAT,
  DATE_FORMAT_SYM_RE,
  DATE_SYM_TABLE,
  dayOfYear,
  formatTimezone,
  isoWeek,
  isoWeekYear,
  padDigits,
  parseTimezone,
  weekOfYear
} from "./_internal";

interface DateOptions {
  date?: Date;
  format?: string;
  timezone?: string;
  onNull?: string | null;
}

// date functions for format specifiers
const DATE_FUNCTIONS: Record<string, Callback<number, Date>> = {
  "%Y": (d: Date) => d.getUTCFullYear(), //year
  "%G": isoWeekYear, //year
  "%m": (d: Date) => d.getUTCMonth() + 1, //month
  "%d": (d: Date) => d.getUTCDate(), //dayOfMonth
  "%H": (d: Date) => d.getUTCHours(), //hour
  "%M": (d: Date) => d.getUTCMinutes(), //minutes
  "%S": (d: Date) => d.getUTCSeconds(), //seconds
  "%L": (d: Date) => d.getUTCMilliseconds(), //milliseconds
  "%u": (d: Date) => d.getUTCDay() || 7, //isoDayOfWeek
  "%U": weekOfYear,
  "%V": isoWeek,
  "%j": dayOfYear,
  "%w": (d: Date) => d.getUTCDay() + 1 //dayOfWeek
};

/**
 * Returns the date as a formatted string.
 *
 * %d	Day of Month (2 digits, zero padded)	01-31
 * %G	Year in ISO 8601 format	0000-9999
 * %H	Hour (2 digits, zero padded, 24-hour clock)	00-23
 * %j Day of year (3 digits, zero padded) 001-366
 * %L	Millisecond (3 digits, zero padded)	000-999
 * %m	Month (2 digits, zero padded)	01-12
 * %M	Minute (2 digits, zero padded)	00-59
 * %S	Second (2 digits, zero padded)	00-60
 * %u	Day of week number in ISO 8601 format (1-Monday, 7-Sunday)	1-7
 * %V	Week of Year in ISO 8601 format	1-53
 * %w	Day of week (1-Sunday, 7-Saturday)	1-7
 * %Y	Year (4 digits, zero padded)	0000-9999
 * %z	The timezone offset from UTC.	+/-[hh][mm]
 * %Z	The minutes offset from UTC as a number. For example, if the timezone offset (+/-[hhmm]) was +0445, the minutes offset is +285.	+/-mmm
 * %%	Percent Character as a Literal	%
 */
export const $dateToString = (obj: AnyObject, expr: Any, options: Options) => {
  const args = evalExpr(obj, expr, options) as DateOptions;

  if (isNil(args.onNull)) args.onNull = null;
  if (isNil(args.date)) return args.onNull;

  const date = computeDate(obj, args.date, options);
  const format = args.format ?? DATE_FORMAT;
  const minuteOffset = parseTimezone(args.timezone, date);

  // adjust the date to reflect timezone
  adjustDate(date, minuteOffset);

  // replace each specifier with its value in one pass, so that a value is never read as a specifier
  return format.replace(DATE_FORMAT_SYM_RE, formatSpec => {
    assert(
      formatSpec in DATE_SYM_TABLE,
      `$dateToString: invalid format specifier ${formatSpec}`
    );
    const { name, padding } = DATE_SYM_TABLE[formatSpec];
    const fn = DATE_FUNCTIONS[formatSpec] as Callback<number, Date>;

    if (fn) return padDigits(fn(date), padding);

    switch (name) {
      case "timezone":
        return formatTimezone(minuteOffset);
      case "minute_offset":
        return minuteOffset.toString();
      case "abbr_month":
      case "full_month": {
        const month = name.startsWith("abbr") ? "short" : "long";
        return date.toLocaleString("en-US", { month, timeZone: "UTC" });
      }
      default:
        return "%"; // percent_literal
    }
  });
};
