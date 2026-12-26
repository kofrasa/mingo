import { Any, AnyObject } from "../../types";
import { assert, has, HashMap, isArray, isObject } from "../../util";
import {
  applyUpdate,
  clone,
  DEFAULT_OPTIONS,
  walkExpression
} from "./_internal";

/** Adds a value to an array unless the value is already present. */
export function $addToSet(
  expr: AnyObject,
  arrayFilters: AnyObject[] = [],
  options = DEFAULT_OPTIONS
) {
  for (const valueSpec of Object.values(expr)) {
    assert(
      !(isObject(valueSpec) && has(valueSpec, "$each")) ||
        isArray(valueSpec.$each),
      `The argument to $each in $addToSet must be an array.`
    );
  }

  return (obj: AnyObject) => {
    return walkExpression(expr, arrayFilters, options, (val, node, queries) => {
      const args = { $each: [val] };
      if (isObject(val) && has(val, "$each")) {
        Object.assign(args, val);
      }
      return applyUpdate(
        obj,
        node,
        queries,
        (o: AnyObject, k: string) => {
          const prev = o[k] as Any[];
          if (prev !== undefined && !isArray(prev)) return false;

          // only the new values are deduplicated. existing items are never removed.
          const seen = HashMap.init<Any, boolean>();
          for (const v of prev ?? []) seen.set(v, true);
          const added = args.$each.filter(v => {
            if (seen.has(v)) return false;
            seen.set(v, true);
            return true;
          });

          if (prev && !added.length) return false;
          o[k] = clone((prev ?? []).concat(added), options);
          return true;
        },
        { buildGraph: true }
      );
    });
  };
}
