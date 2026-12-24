import { evalExpr } from "../../../core/_internal";
import { Any, AnyObject, Options } from "../../../types";
import { isArray, isNil } from "../../../util";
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
  return arr[0];
};
