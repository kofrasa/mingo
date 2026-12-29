import { evalExpr } from "../../../core/_internal";
import { Any, AnyObject, Options } from "../../../types";
import { flatten, isArray, isNil, isString } from "../../../util";
import { $first as __first } from "../../accumulator/first";
import { errExpectArray } from "../_internal";

/**
 * Returns the first element in an array.
 */
export const $first = (obj: AnyObject, expr: Any, options: Options): Any => {
  if (isArray(obj)) return __first(obj, expr, options);
  const arr = evalExpr(obj, expr, options) as Any[];
  if (isNil(arr)) return null;
  if (!isArray(arr)) {
    return errExpectArray(options.failOnError, "$first");
  }
  // Non-string single valued array expressions are not unwrapped during evaluation with evalExpr(),
  // so we explicitly flatten the array before taking the first elememt. If the single element
  // is an array, we use the entire array as the argument per MongoDB behavior so do not flatten.
  if (isArray(expr) && expr.length === 1) {
    if (!(isString(expr[0]) || isArray(expr[0])))
      return flatten(arr)[0] ?? null;
  }
  return arr[0] ?? null;
};
