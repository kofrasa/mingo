import { Any, AnyObject, Options } from "../../../types";
import { computeDatePart } from "./_internal";

/**
 * Returns the weekday number in ISO 8601 format, ranging from 1 (Monday) to 7 (Sunday).
 */
export const $isoDayOfWeek = (
  obj: AnyObject,
  expr: Any,
  options: Options
): number | null =>
  computeDatePart(obj, expr, options, d => d.getUTCDay() || 7);
