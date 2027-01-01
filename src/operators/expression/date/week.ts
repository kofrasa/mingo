import { Any, AnyObject, Options } from "../../../types";
import { computeDatePart, weekOfYear } from "./_internal";

/**
 * Returns the week of the year for a date as a number between 0 and 53.
 * Weeks begin on Sundays, and week 1 begins with the first Sunday of the year. Days preceding the first Sunday of the year are in week 0
 */
export const $week = (
  obj: AnyObject,
  expr: Any,
  options: Options
): number | null => computeDatePart(obj, expr, options, weekOfYear);
