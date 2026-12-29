import { evalExpr } from "../../../core/_internal";
import { Any, AnyObject, Options } from "../../../types";
import { isArray, isNil, isString } from "../../../util";
import { assert, simpleCmp } from "../../../util/_internal";
import { errExpectArray } from "../_internal";

// Code point at index "i", with ASCII letters upper-cased as in MongoDB.
const upperAt = (s: string, i: number): number => {
  const c = s.codePointAt(i)!;
  return c >= 97 && c <= 122 ? c - 32 : c;
};

/**
 * Performs case-insensitive comparison of two strings.
 */
export const $strcasecmp = (
  obj: AnyObject,
  expr: Any,
  options: Options
): Any => {
  assert(isArray(expr) && expr.length === 2, `$strcasecmp expects array(2)`);
  const args: string[] = evalExpr(obj, expr, options) as string[];
  const foe = options.failOnError;
  let t_nil = true;
  let t_str = true;
  for (const v of args) {
    t_nil &&= isNil(v);
    t_str &&= isString(v);
  }
  if (t_nil) return 0;
  if (!t_str)
    return errExpectArray(foe, `$strcasecmp arguments`, { type: "string" });

  const [a, b] = args;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const order = simpleCmp(upperAt(a, i), upperAt(b, i));
    if (order !== 0) return order;
  }
  return simpleCmp(a.length, b.length);
};
