import { Any, AnyObject, Options } from "../../../types";
import { computeDatePart, dayOfYear } from "./_internal";

/**
 * Returns the day of the year for a date as a number between 1 and 366 (leap year).
 */
export const $dayOfYear = (
  obj: AnyObject,
  expr: Any,
  options: Options
): number | null => computeDatePart(obj, expr, options, dayOfYear);
