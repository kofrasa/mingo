import { Any, Options } from "../../../types";
import { compileInPredicate, processQuery } from "../../_predicates";

/**
 * Matches values that do not exist in an array specified to the query.
 */
export const $nin = (selector: string, value: Any, options: Options) => {
  const matches = compileInPredicate(value as Any[]);
  return processQuery(selector, value, options, (a: Any) => !matches(a));
};
