import { evalExpr } from "../../core/_internal";
import { Iterator, Lazy } from "../../lazy";
import { Query } from "../../query";
import type { Any, AnyObject, Options } from "../../types";
import { assert, HashMap, isArray, isNil, setValue } from "../../util";
import { resolveCollection } from "./_internal";
import { $lookup } from "./lookup";

interface InputExpr {
  /** Collection for the $graphLookup operation to search. */
  from: string | AnyObject[];
  /** Expression that specifies the value of the connectFromField with which to start the recursive search. */
  startWith: Any;
  /** Field name whose value $graphLookup uses to recursively match against the connectToField. */
  connectFromField: string;
  /** Field name in other documents against which to match the value of the field. */
  connectToField: string;
  /** Name of the array field added to each output document. */
  as: string;
  /** Non-negative integral number specifying the maximum recursion depth. */
  maxDepth?: number;
  /** Name of the field to add to each traversed document in the search path. */
  depthField?: string;
  /** A document specifying additional conditions for the recursive search. The syntax is identical to query filter syntax. */
  restrictSearchWithMatch?: AnyObject;
}

/**
 * Performs a recursive search on a collection.
 * To each output document, adds a new array field that contains the traversal results of the recursive search for that document.
 *
 * See {@link https://www.mongodb.com/docs/manual/reference/operator/aggregation/graphLookup/ usage}.
 */
export function $graphLookup(
  coll: Iterator,
  expr: InputExpr,
  options: Options
): Iterator {
  const fromColl = resolveCollection("$graphLookup", expr.from, options);
  assert(
    isArray(fromColl),
    "$graphLookup: expression 'from' must resolve to array"
  );

  const {
    connectFromField,
    connectToField,
    as: asField,
    maxDepth,
    depthField,
    restrictSearchWithMatch: matchExpr
  } = expr;

  // extra match condition
  const query = new Query(matchExpr ?? {}, options);

  let frontier = Lazy([]);
  let lookup: Iterator | undefined;

  return coll.map((obj: AnyObject) => {
    // initial object to start matching
    const matchObj = {};
    setValue(
      matchObj,
      connectFromField,
      evalExpr(obj, expr.startWith, options)
    );
    // create the lookup once because it hashes the entire 'from' collection.
    lookup ??= $lookup(
      Lazy(() => frontier.next()),
      {
        from: fromColl,
        localField: connectFromField,
        foreignField: connectToField,
        as: asField
      },
      options
    );
    let matches: AnyObject[] = [matchObj];
    let i = -1;
    const map = HashMap.init<AnyObject, number>();
    do {
      i++;
      frontier = Lazy(matches);
      // only new items are expanded at the next depth
      matches = [];
      lookup.each((o: AnyObject) => {
        for (const k of o[asField] as AnyObject[]) {
          // filter matches by additional 'restrictSearchWithMatch' condition
          if (!query.test(k) || map.has(k)) continue;
          map.set(k, i);
          matches.push(k);
        }
      });
    } while (matches.length && (isNil(maxDepth) || i < maxDepth));

    const result = new Array(map.size);
    let n = 0;
    for (const [k, v] of map.entries()) {
      result[n++] = Object.assign(depthField ? { [depthField]: v } : {}, k);
    }
    return { ...obj, [asField]: result };
  });
}
