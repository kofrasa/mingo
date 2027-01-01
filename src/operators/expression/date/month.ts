import { Any, AnyObject, Options } from "../../../types";
import { computeDatePart } from "./_internal";

/**
 * Returns the month for a date as a number between 1 (January) and 12 (December).
 */
export const $month = (
  obj: AnyObject,
  expr: Any,
  options: Options
): number | null =>
  computeDatePart(obj, expr, options, d => d.getUTCMonth() + 1);
