import { Any, AnyObject, Options } from "../../../types";
import { computeDatePart } from "./_internal";

/**
 * Returns the seconds for a date as a number between 0 and 60 (leap seconds).
 */
export const $second = (
  obj: AnyObject,
  expr: Any,
  options: Options
): number | null => computeDatePart(obj, expr, options, d => d.getUTCSeconds());
