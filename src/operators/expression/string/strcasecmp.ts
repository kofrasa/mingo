import { evalExpr } from "../../../core/_internal";
import { Any, AnyObject, Options } from "../../../types";
import { isArray } from "../../../util";
import { assert, simpleCmp } from "../../../util/_internal";
import { coerceToString } from "./_internal";

// Code point at index "i", with ASCII letters upper-cased as in MongoDB.
const upperAt = (s: string, i: number): number => {
  const c = s.codePointAt(i)!;
  return c >= 97 && c <= 122 ? c - 32 : c;
};

/**
 * Performs case-insensitive comparison of two strings.
 * Numbers and dates are compared as strings, and null or missing as an empty string.
 */
export const $strcasecmp = (
  obj: AnyObject,
  expr: Any,
  options: Options
): Any => {
  assert(isArray(expr) && expr.length === 2, `$strcasecmp expects array(2)`);
  const args = evalExpr(obj, expr, options) as Any[];
  const foe = options.failOnError;
  const a = coerceToString(args[0], foe, "$strcasecmp arg1 <string>");
  const b = coerceToString(args[1], foe, "$strcasecmp arg2 <string>");
  if (a === null || b === null) return null;

  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const order = simpleCmp(upperAt(a, i), upperAt(b, i));
    if (order !== 0) return order;
  }
  return simpleCmp(a.length, b.length);
};
