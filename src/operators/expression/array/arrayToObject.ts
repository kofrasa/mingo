import { evalExpr } from "../../../core/_internal";
import { Any, AnyObject, Options } from "../../../types";
import { has, isArray, isNil, isObject } from "../../../util";
import { errExpectArray } from "../_internal";

const ERR_OPTS = {
  generic: { type: "key-value pairs" },
  array: { type: "[k,v]" },
  object: { type: "{k,v}" }
};

/**
 * Converts an array of key value pairs to a document.
 */
export const $arrayToObject = (obj: Any, expr: Any, options: Options) => {
  const foe = options.failOnError;
  let arr = evalExpr(obj, expr, options) as Any[];
  if (isNil(arr)) return null;
  if (!isArray(arr))
    return errExpectArray(foe, "$arrayToObject", ERR_OPTS.generic);

  // the pairs may be the only item of an argument list, e.g. { $arrayToObject: [[["a", 1], ["b", 2]]] }
  if (isArray(expr) && arr.length === 1 && isArray(arr[0])) {
    const isPair = (v: Any) => isArray(v) || isObject(v);
    if (arr[0].length > 0 && arr[0].every(isPair)) arr = arr[0];
  }

  let tag = 0;
  const newObj: AnyObject = {};

  for (const item of arr) {
    if (isArray(item)) {
      if (!tag) tag = 1;
      if (tag !== 1) {
        return errExpectArray(foe, "$arrayToObject", ERR_OPTS.object);
      }
      const [k, v] = item as [string, Any];
      newObj[k] = v;
    } else if (isObject(item) && has(item, "k", "v")) {
      if (!tag) tag = 2;
      if (tag !== 2) {
        return errExpectArray(foe, "$arrayToObject", ERR_OPTS.array);
      }
      const { k, v } = item as { k: string; v: Any };
      newObj[k] = v;
    } else {
      return errExpectArray(foe, "$arrayToObject", ERR_OPTS.generic);
    }
  }

  return newObj;
};
