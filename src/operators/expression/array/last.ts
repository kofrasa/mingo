import { evalExpr } from "../../../core/_internal";
import { Any, AnyObject, Options } from "../../../types";
import { flatten, isArray, isNil, isString } from "../../../util";
import { $last as __last } from "../../accumulator/last";
import { errExpectArray } from "../_internal";

/**
 * Returns the last element in an array.
 */
export const $last = (obj: AnyObject, expr: Any, options: Options): Any => {
  if (isArray(obj)) return __last(obj, expr, options);
  const arr = evalExpr(obj, expr, options) as Any[];
  if (isNil(arr)) return null;
  if (!isArray(arr)) {
    return errExpectArray(options.failOnError, "$last", { size: 0 });
  }
  // Non-string single valued array expressions are not unwrapped during evaluation with evalExpr(),
  // so we explicitly flatten the array before taking the last element. If the single element
  // is an array, we use the entire array as the argument per MongoDB behavior so do not flatten.
  if (isArray(expr) && expr.length === 1) {
    if (!(isString(expr[0]) || isArray(expr[0]))) {
      const res = flatten(arr) as Any[];
      return res[res.length - 1] ?? null;
    }
  }
  return arr[arr.length - 1] ?? null;
};
