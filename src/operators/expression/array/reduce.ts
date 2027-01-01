import { ComputeOptions, evalExpr } from "../../../core/_internal";
import { Any, AnyObject, Options } from "../../../types";
import { assert, has, isArray, isNil, isObject } from "../../../util";
import { errExpectArray } from "../_internal";

/**
 * Applies an expression to each element in an array and combines them into a single value.
 */
export function $reduce(
  obj: AnyObject,
  expr: AnyObject,
  options: Options
): Any {
  assert(
    isObject(expr) && has(expr, "input", "initialValue", "in"),
    "$reduce expects object { input, initialValue, in }"
  );
  const input = evalExpr(obj, expr.input, options) as Any[];
  const initialValue = evalExpr(obj, expr.initialValue, options);
  const inExpr = expr["in"];

  if (isNil(input)) return null;
  if (!isArray(input))
    return errExpectArray(options.failOnError, "$reduce 'input'");

  const copts = ComputeOptions.init(options);
  // set 'this' explicitly since an outer $map, $filter or $reduce may have already defined it.
  const locals = { variables: { value: null as Any, this: null as Any } };
  let result = initialValue;
  for (let i = 0; i < input.length; i++) {
    locals.variables.value = result;
    locals.variables.this = input[i];
    result = evalExpr(input[i], inExpr, copts.update(locals));
  }
  return result;
}
