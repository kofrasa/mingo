import { evalExpr } from "../../../core/_internal";
import { Any, AnyObject, Options } from "../../../types";
import { isArray, isBoolean, isRegExp } from "../../../util/_internal";
import { coerceToString } from "./_internal";

/**
 * Converts a string to uppercase. Null or missing is an empty string.
 */
export const $toUpper = (obj: AnyObject, expr: Any, options: Options): Any => {
  if (isArray(expr) && expr.length === 1) expr = expr[0];
  const val = evalExpr(obj, expr, options);
  // MongoDB rejects booleans and regular expressions, but they are accepted here.
  const s =
    isBoolean(val) || isRegExp(val)
      ? String(val)
      : coerceToString(val, options.failOnError, "$toUpper");
  return s === null ? s : s.toUpperCase();
};
