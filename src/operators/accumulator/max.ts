import { Any, AnyObject, Options } from "../../types";
import { compare, isNil } from "../../util";
import { $push } from "./push";

/**
 * Returns the maximum value
 */
export const $max = (coll: AnyObject[], expr: Any, options: Options) => {
  const items = $push(coll, expr, options)
    .filter(o => !isNil(o))
    .sort(compare);
  return items.length ? items[items.length - 1] : null;
};
