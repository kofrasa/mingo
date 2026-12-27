import { Iterator, Lazy } from "../../lazy";
import { Any, Options } from "../../types";

/**
 * Randomly selects the specified number of documents from its input.
 *
 * See {@link https://www.mongodb.com/docs/manual/reference/operator/aggregation/sample/ usage}.
 */
export function $sample(
  coll: Iterator,
  expr: { size: number },
  _options: Options
): Iterator {
  return coll.transform((xs: Any[]) => {
    const size = Math.min(expr.size, xs.length);
    let i = 0;
    return Lazy(() => {
      if (i >= size) return { done: true };
      // pick from the items not selected yet, which are at index 'i' and above.
      const n = i + Math.floor(Math.random() * (xs.length - i));
      const value = xs[n];
      xs[n] = xs[i++];
      return { value, done: false };
    });
  });
}
