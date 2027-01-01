import { Any, AnyObject, Options } from "../../../types";
import { computeDatePart } from "./_internal";

/**
 * Returns the year for a date as a number (e.g. 2014).
 */
export const $year = (
  obj: AnyObject,
  expr: Any,
  options: Options
): number | null =>
  computeDatePart(obj, expr, options, d => d.getUTCFullYear());
