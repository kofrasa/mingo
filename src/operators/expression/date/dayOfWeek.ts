import { Any, AnyObject, Options } from "../../../types";
import { computeDatePart } from "./_internal";

/**
 * Returns the day of the week for a date as a number between 1 (Sunday) and 7 (Saturday).
 */
export const $dayOfWeek = (
  obj: AnyObject,
  expr: Any,
  options: Options
): number | null => computeDatePart(obj, expr, options, d => d.getUTCDay() + 1);
