import { evalExpr } from "../../../core/_internal";
import { Any, AnyObject, Options } from "../../../types";
import { isArray, isBoolean, isRegExp } from "../../../util/_internal";
import { coerceToString } from "./_internal";

/**
 * Converts a string to lowercase. Null or missing is an empty string.
 */
export const $toLower = (obj: AnyObject, expr: Any, options: Options): Any => {
  if (isArray(expr) && expr.length === 1) expr = expr[0];
  const val = evalExpr(obj, expr, options);
  // MongoDB rejects booleans and regular expressions, but they are accepted here.
  const s =
    isBoolean(val) || isRegExp(val)
      ? String(val)
      : coerceToString(val, options.failOnError, "$toLower");
  return s === null ? s : s.toLowerCase();
};
