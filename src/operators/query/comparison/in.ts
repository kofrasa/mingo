import { Any, Options } from "../../../types";
import { compileInPredicate, processQuery } from "../../_predicates";

/**
 * Matches any of the values that exist in an array specified in the query.
 */
export const $in = (selector: string, value: Any, options: Options) =>
  processQuery(selector, value, options, compileInPredicate(value as Any[]));
