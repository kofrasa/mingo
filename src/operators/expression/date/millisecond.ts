import { Any, AnyObject, Options } from "../../../types";
import { computeDatePart } from "./_internal";

/**
 * Returns the milliseconds of a date as a number between 0 and 999.
 */
export const $millisecond = (
  obj: AnyObject,
  expr: Any,
  options: Options
): number | null =>
  computeDatePart(obj, expr, options, d => d.getUTCMilliseconds());
