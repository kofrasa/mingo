import { evalExpr } from "../../../core/_internal";
import { Any, Options } from "../../../types";
import { assert, isDate, isNil, isObject } from "../../../util";

export const TIME_UNITS = [
  "year",
  "quarter",
  "month",
  "week",
  "day",
  "hour",
  "minute",
  "second",
  "millisecond"
] as const;

/** Time unit for datetime periods */
export type TimeUnit = (typeof TIME_UNITS)[number];

const ISO_WEEKDAYS = {
  mon: 1,
  tue: 2,
  wed: 3,
  thu: 4,
  fri: 5,
  sat: 6,
  sun: 7
} as const;

export type DayOfWeek =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday"
  | keyof typeof ISO_WEEKDAYS;

export const LEAP_YEAR_REF_POINT = -1000000000;
export const DAYS_PER_WEEK = 7;

export const isLeapYear = (y: number): boolean =>
  (y & 3) == 0 && (y % 100 != 0 || y % 400 == 0);

/**
 * Check if a date is in daylight saving time (DST).
 * @param date The date to check.
 * @returns True if the date is in DST, false otherwise.
 */
export function isDST(date: Date): boolean {
  const jan = new Date(date.getFullYear(), 0, 1).getTimezoneOffset();
  const jul = new Date(date.getFullYear(), 6, 1).getTimezoneOffset();
  return Math.max(jan, jul) !== date.getTimezoneOffset();
}

const DAYS_IN_YEAR = [365 /*common*/, 366 /*leap*/] as const;

const YEAR_DAYS_OFFSET = [
  [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334] as const /*common*/,
  [0, 31, 60, 91, 121, 152, 182, 213, 244, 274, 305, 335] as const /*leap*/
] as const;
export const dayOfYear = (d: Date) =>
  YEAR_DAYS_OFFSET[+isLeapYear(d.getUTCFullYear())][d.getUTCMonth()] +
  d.getUTCDate();

/** Returns the ISO day of week. Mon=1,Tue=2,...,Sun=7 */
export const isoWeekday = (date: Date, startOfWeek: DayOfWeek): number => {
  const dow = date.getUTCDay() || 7;
  const name = (startOfWeek as string)
    .toLowerCase()
    .substring(0, 3) as keyof typeof ISO_WEEKDAYS;
  return (dow - ISO_WEEKDAYS[name] + DAYS_PER_WEEK) % DAYS_PER_WEEK;
};

// https://en.wikipedia.org/wiki/ISO_week_date
const p = (y: number): number =>
  (y + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400)) % 7;

const weeks = (y: number): number => 52 + Number(p(y) == 4 || p(y - 1) == 3);

export function isoWeek(d: Date): number {
  // algorithm based on https://en.wikipedia.org/wiki/ISO_week_date
  const dow = d.getUTCDay() || 7;
  const w = Math.floor((10 + dayOfYear(d) - dow) / 7);
  if (w < 1) return weeks(d.getUTCFullYear() - 1);
  if (w > weeks(d.getUTCFullYear())) return 1;
  return w;
}

/**
 * Returns the week of the year (0-53). Weeks begin on Sunday; days before the
 * first Sunday of the year are in week 0. Same as strftime's %U.
 */
export function weekOfYear(d: Date): number {
  return Math.floor((dayOfYear(d) - 1 + DAYS_PER_WEEK - d.getUTCDay()) / 7);
}

/** Returns the ISO 8601 week-numbering year, which owns the ISO week of the date. */
export function isoWeekYear(d: Date): number {
  const y = d.getUTCFullYear();
  const w = isoWeek(d);
  if (d.getUTCMonth() === 0 && w > 50) return y - 1;
  if (d.getUTCMonth() === 11 && w === 1) return y + 1;
  return y;
}

export const MINUTES_PER_HOUR = 60;
export const TIMEUNIT_IN_MILLIS: Readonly<
  Record<Exclude<TimeUnit, "year" | "quarter" | "month">, number>
> = {
  week: 604800000,
  day: 86400000,
  hour: 3600000,
  minute: 60000,
  second: 1000,
  millisecond: 1
};

// default format if unspecified
export const DATE_FORMAT = "%Y-%m-%dT%H:%M:%S.%LZ";

export interface DatePartFormatter {
  name: string;
  padding: number;
  re: RegExp;
}
export const MONTHS: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12
};

/** Table of date format specifiers. Defined statically to support tree-shaking. */
export const DATE_SYM_TABLE: Readonly<Record<string, DatePartFormatter>> = {
  "%b": {
    name: "abbr_month",
    padding: 3,
    re: /(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)/i
  },
  "%B": {
    name: "full_month",
    padding: 0,
    re: /(January|February|March|April|May|June|July|August|September|October|November|December)/i
  },
  "%Y": { name: "year", padding: 4, re: /([0-9]{4})/ },
  "%G": { name: "year", padding: 4, re: /([0-9]{4})/ },
  "%m": { name: "month", padding: 2, re: /(0[1-9]|1[012])/ },
  "%d": { name: "day", padding: 2, re: /(0[1-9]|[12][0-9]|3[01])/ },
  "%j": {
    name: "day_of_year",
    padding: 3,
    re: /(0[0-9][1-9]|[12][0-9]{2}|3[0-5][0-9]|36[0-6])/
  },
  "%H": { name: "hour", padding: 2, re: /([01][0-9]|2[0-3])/ },
  "%M": { name: "minute", padding: 2, re: /([0-5][0-9])/ },
  "%S": { name: "second", padding: 2, re: /([0-5][0-9]|60)/ },
  "%L": { name: "millisecond", padding: 3, re: /([0-9]{3})/ },
  "%w": { name: "day_of_week", padding: 1, re: /([1-7])/ },
  "%u": { name: "day_of_week_iso", padding: 1, re: /([1-7])/ },
  "%U": { name: "week_of_year", padding: 2, re: /([1-4][0-9]?|5[0-3]?)/ },
  "%V": { name: "week_of_year_iso", padding: 2, re: /([1-4][0-9]?|5[0-3]?)/ },
  "%z": {
    name: "timezone",
    padding: 2,
    re: /(([+-][01][0-9]|2[0-3]):?([0-5][0-9])?)/
  },
  "%Z": { name: "minute_offset", padding: 3, re: /([+-][0-9]{3})/ },
  "%%": { name: "percent_literal", padding: 1, re: /%%/ }
};

/** Regex for capturing format specifiers in groups. Defined statically to support tree-shaking.  */
export const DATE_FORMAT_SYM_RE = /(%[bBYGmdjHMSLwuUVzZ%])/g;
/** Regex for splitting date string by format specifiers. Defined statically for tree-shaking.  */
export const DATE_FORMAT_SEP_RE = /%[bBYGmdjHMSLwuUVzZ%]/;

const TIMEZONE_RE = /^(UTC|GMT|[a-zA-Z_]+(\/[a-zA-Z0-9_+-]+)+)$/;

/** Formatters by timezone name. Creating one takes much longer than using it. */
const TIMEZONE_FORMATTERS = new Map<string, Intl.DateTimeFormat>();

/** Returns the local time of a timezone as the milliseconds of the same time in UTC. */
function localTime(date: Date, timeZone: string): number {
  let formatter = TIMEZONE_FORMATTERS.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric"
    });
    TIMEZONE_FORMATTERS.set(timeZone, formatter);
  }
  // without "UTC" the text is read in the timezone of the host, and its DST changes shift it
  return Date.parse(formatter.format(date) + " UTC");
}

/**
 * Parse and return the timezone string as a number
 * @param timeZone Timezone string matching '+/-hh[:][mm]', Olson name, "UTC" or "GMT".
 * @param date Reference date
 */
export function parseTimezone(
  timeZone: string | undefined,
  date: Date
): number {
  // an invalid date has no offset, and stays invalid with any
  if (timeZone === undefined || Number.isNaN(date.getTime())) return 0;

  if (TIMEZONE_RE.test(timeZone)) {
    return Math.round(
      (localTime(date, timeZone) - localTime(date, "UTC")) / 6e4
    );
  }

  const match = DATE_SYM_TABLE["%z"].re.exec(timeZone)!;
  assert(!!match, `timezone '${timeZone}' is invalid or not supported.`);

  const hr = parseInt(match[2]) || 0;
  const min = parseInt(match[3]) || 0;

  return (Math.abs(hr * MINUTES_PER_HOUR) + min) * (hr < 0 ? -1 : 1);
}

/**
 * Formats a timezone offset in minutes into a string representation.
 * The output is in the format of "+HHMM" or "-HHMM", where "HH" represents
 * the hours and "MM" represents the minutes of the offset.
 */
export function formatTimezone(minuteOffset: number): string {
  return (
    (minuteOffset < 0 ? "-" : "+") +
    padDigits(Math.abs(Math.floor(minuteOffset / MINUTES_PER_HOUR)), 2) +
    padDigits(Math.abs(minuteOffset) % MINUTES_PER_HOUR, 2)
  );
}

/**
 * Adjust the date by the given timezone
 * @param d Date object
 * @param minuteOffset number
 */
export function adjustDate(d: Date, minuteOffset: number): void {
  d.setUTCMinutes(d.getUTCMinutes() + minuteOffset);
}

/**
 * Returns the UTC time of a date that holds the local time of a timezone. When a
 * DST change repeats the local time, it is the second one of the two, unless
 * `startOffset` gives the first, and when the change skips it, the time moves past
 * the change.
 * @param local Date object with the local time in its UTC fields
 * @param timeZone Timezone string
 * @param startOffset Minute offset to keep when it is valid for the local time
 */
export function localToUTC(
  local: Date,
  timeZone: string | undefined,
  startOffset?: number
): Date {
  const offsetNear = (days: number) =>
    parseTimezone(
      timeZone,
      new Date(local.getTime() + days * TIMEUNIT_IN_MILLIS.day)
    );
  const toUTC = (minuteOffset: number) => {
    const d = new Date(local);
    adjustDate(d, -minuteOffset);
    return d;
  };

  const after = offsetNear(1);
  for (const minuteOffset of [startOffset ?? after, after]) {
    const d = toUTC(minuteOffset);
    if (parseTimezone(timeZone, d) === minuteOffset) return d;
  }
  // the change skips this local time
  return toUTC(offsetNear(-1));
}

/**
 * Computes a date expression
 * @param obj The target object
 * @param expr Any value that resolves to a valid date expression. Valid expressions include Date or {date: Date, timezone?: string}
 */
export function computeDate(obj: Any, expr: Any, options: Options): Date {
  const d = evalExpr(obj, expr, options) as
    | Date
    | { date: Date; timezone?: string };

  if (isDate(d)) return new Date(d);

  assert(!!d?.date, `cannot convert ${JSON.stringify(expr)} to date`);

  const date = new Date(d.date);

  if (d.timezone) adjustDate(date, parseTimezone(d.timezone, date));

  return date;
}

/**
 * Computes a number from a date expression. Returns null when there is no date, or when the timezone is null.
 * @param obj The target object
 * @param expr Any value that resolves to a valid date expression
 * @param fn Computes the number from the date
 */
export function computeDatePart(
  obj: Any,
  expr: Any,
  options: Options,
  fn: (d: Date) => number
): number | null {
  const d = evalExpr(obj, expr, options);
  if (isNil(d)) return null;
  if (isObject(d) && (isNil(d.date) || d.timezone === null)) return null;
  return fn(computeDate(obj, expr, options));
}

export function padDigits(n: number, digits: number): string {
  return (
    new Array(Math.max(digits - String(n).length + 1, 0)).join("0") +
    n.toString()
  );
}

/**
 * Determines a number of leap years in a year range (leap year reference point; 'year'].
 *
 * See {@link https://github.com/mongodb/mongo/blob/master/src/mongo/db/query/datetime/date_time_support.cpp#L749}
 */
const leapYearsSinceReferencePoint = (year: number): number => {
  // leapYearsSinceReferencePoint
  // Count a number of leap years that happened since the reference point, where a leap year is
  // when year%4==0, excluding years when year%100==0, except when year%400==0.
  const yearsSinceReferencePoint = year - LEAP_YEAR_REF_POINT;
  return (
    Math.trunc(yearsSinceReferencePoint / 4) -
    Math.trunc(yearsSinceReferencePoint / 100) +
    Math.trunc(yearsSinceReferencePoint / 400)
  );
};

/**
 * Sums the number of days in the Gregorian calendar in years: 'startYear',
 * 'startYear'+1, .., 'endYear'-1. 'startYear' and 'endYear' are expected to be from the range
 * (-1000'000'000; +1000'000'000).
 *
 * See {@link https://github.com/mongodb/mongo/blob/master/src/mongo/db/query/datetime/date_time_support.cpp#L762}
 */
export function daysBetweenYears(startYear: number, endYear: number): number {
  return Math.trunc(
    leapYearsSinceReferencePoint(endYear - 1) -
      leapYearsSinceReferencePoint(startYear - 1) +
      (endYear - startYear) * DAYS_IN_YEAR[0]
  );
}

export const dateDiffYear = (start: Date, end: Date): number =>
  end.getUTCFullYear() - start.getUTCFullYear();

export const dateDiffMonth = (start: Date, end: Date): number =>
  end.getUTCMonth() - start.getUTCMonth() + dateDiffYear(start, end) * 12;

export const dateDiffQuarter = (start: Date, end: Date): number => {
  const a = Math.trunc(start.getUTCMonth() / 3);
  const b = Math.trunc(end.getUTCMonth() / 3);
  return b - a + dateDiffYear(start, end) * 4;
};

export const dateDiffDay = (start: Date, end: Date): number =>
  dayOfYear(end) -
  dayOfYear(start) +
  daysBetweenYears(start.getUTCFullYear(), end.getUTCFullYear());

export const dateDiffWeek = (
  start: Date,
  end: Date,
  startOfWeek?: DayOfWeek
): number => {
  const wk = (startOfWeek || "sun").substring(0, 3) as DayOfWeek;
  return Math.trunc(
    (dateDiffDay(start, end) + isoWeekday(start, wk) - isoWeekday(end, wk)) /
      DAYS_PER_WEEK
  );
};

export const dateDiffHour = (start: Date, end: Date): number =>
  end.getUTCHours() - start.getUTCHours() + dateDiffDay(start, end) * 24;

const addMonth = (d: Date, amount: number): void => {
  const day = d.getUTCDate();
  // move to the 1st so the month change cannot overflow into the next month.
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + amount);
  // keep the day, but clamp it to the last day of the new month.
  const last = new Date(d);
  last.setUTCMonth(last.getUTCMonth() + 1, 0);
  d.setUTCDate(Math.min(day, last.getUTCDate()));
};

/** Units that have the same length on every day, also on the day of a DST change. */
const FIXED_UNITS: ReadonlySet<TimeUnit> = new Set<TimeUnit>([
  "hour",
  "minute",
  "second",
  "millisecond"
]);

export const dateAdd = (
  date: Date,
  unit: TimeUnit,
  amount: number,
  timezone?: string
): Date => {
  const d = new Date(date);
  // days and longer units keep the local time of the timezone
  const isLocal = !!timezone && !FIXED_UNITS.has(unit);
  const startOffset = isLocal ? parseTimezone(timezone, d) : 0;
  adjustDate(d, startOffset);

  switch (unit) {
    case "year":
      addMonth(d, 12 * amount);
      break;
    case "quarter":
      addMonth(d, 3 * amount);
      break;
    case "month":
      addMonth(d, amount);
      break;
    default:
      d.setTime(d.getTime() + TIMEUNIT_IN_MILLIS[unit] * amount);
  }

  return isLocal ? localToUTC(d, timezone, startOffset) : d;
};
