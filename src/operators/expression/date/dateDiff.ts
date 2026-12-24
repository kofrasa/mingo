import { evalExpr } from "../../../core/_internal";
import { Any, AnyObject, Options } from "../../../types";
import {
  adjustDate,
  dateDiffDay,
  dateDiffHour,
  dateDiffMonth,
  dateDiffQuarter,
  dateDiffWeek,
  dateDiffYear,
  DayOfWeek,
  MINUTES_PER_HOUR,
  parseTimezone,
  TimeUnit,
  TIMEUNIT_IN_MILLIS
} from "./_internal";

/**
 * Returns the difference between two dates.
 */
export const $dateDiff = (
  obj: AnyObject,
  expr: Any,
  options: Options
): number => {
  const { startDate, endDate, unit, timezone, startOfWeek } = evalExpr(
    obj,
    expr,
    options
  ) as {
    startDate: Date;
    endDate: Date;
    unit: TimeUnit;
    timezone?: string;
    startOfWeek?: DayOfWeek;
  };

  const d1 = new Date(startDate);
  const d2 = new Date(endDate);
  const minuteOffset1 = parseTimezone(timezone, d1);
  const minuteOffset2 = parseTimezone(timezone, d2);
  adjustDate(d1, minuteOffset1);
  adjustDate(d2, minuteOffset2);
  // hours and shorter units count elapsed time, without the minutes that a DST change adds or skips
  const dstMinutes = minuteOffset2 - minuteOffset1;

  switch (unit) {
    case "year":
      return dateDiffYear(d1, d2);
    case "quarter":
      return dateDiffQuarter(d1, d2);
    case "month":
      return dateDiffMonth(d1, d2);
    case "week":
      return dateDiffWeek(d1, d2, startOfWeek);
    case "day":
      return dateDiffDay(d1, d2);
    case "hour":
      return dateDiffHour(d1, d2) - Math.trunc(dstMinutes / MINUTES_PER_HOUR);
    case "minute":
      d1.setUTCSeconds(0);
      d1.setUTCMilliseconds(0);
      d2.setUTCSeconds(0);
      d2.setUTCMilliseconds(0);
      return (
        Math.round((d2.getTime() - d1.getTime()) / TIMEUNIT_IN_MILLIS[unit]) -
        dstMinutes
      );
    default:
      adjustDate(d2, -dstMinutes);
      return Math.round(
        (d2.getTime() - d1.getTime()) / TIMEUNIT_IN_MILLIS[unit]
      );
  }
};
