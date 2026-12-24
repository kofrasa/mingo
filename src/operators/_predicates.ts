import { ComputeOptions } from "../core/_internal";
import { Query } from "../query";
import {
  Any,
  AnyObject,
  BsonType,
  Callback,
  JsType,
  Options,
  Predicate
} from "../types";
import {
  compare,
  ensureArray,
  flatten,
  HashMap,
  isArray,
  isBoolean,
  isDate,
  isEqual,
  isInteger,
  isNil,
  isNumber,
  isObject,
  isObjectLike,
  isOperator,
  isRegExp,
  isString,
  resolve,
  truthy,
  typeOf
} from "../util/_internal";

type ConversionType = number | Exclude<JsType, "function"> | BsonType;

/**
 * Builds a predicate for $elemMatch operator to remove repeated work required for each element in the array.
 * This includes pre-compiling the query and determining if we need to wrap non-objects in a temporary object.
 */
function elemMatchPredicate(criteria: AnyObject, options: Options) {
  // MongoDB parity: an empty $elemMatch matches arrays that contain
  // at least one document (object) element.
  if (Object.keys(criteria).length === 0) {
    return (v: Any) => isObject(v);
  }
  // precompute criteria and format function at query compilation time
  let format = (x: Any) => x;
  // determine if we need to wrap the criteria in a temporary key to avoid confusion with top-level operators.
  let wrap = true;
  for (const k of Object.keys(criteria)) {
    wrap &&= isOperator(k) && "$and" !== k && "$or" !== k && "$nor" !== k;
    if (!wrap) break;
  }
  if (wrap) {
    criteria = { field: criteria };
    format = x => ({ field: x });
  }
  // create query once, reuse for all documents
  const q = new Query(criteria, options);
  if (wrap) return (v: Any) => q.test(format(v) as AnyObject) as boolean;
  // MongoDB parity: field criteria only match embedded documents (or arrays), never scalars.
  return (v: Any) => isObjectLike(v) && (q.test(v as AnyObject) as boolean);
}

export function processQuery(
  selector: string,
  value: Any,
  options: Options,
  predicate: Predicate
): (_: AnyObject) => boolean {
  let [begin, depth] = [-1, 0];
  while ((begin = selector.indexOf(".", begin + 1)) !== -1) depth++;
  const copts = ComputeOptions.init(options).update({ depth });
  const opts = { unwrapArray: true };
  if (predicate === $elemMatch) {
    value = elemMatchPredicate(value as AnyObject, options);
  }
  return (o: AnyObject): boolean => {
    // value of field must be fully resolved.
    const lhs = resolve(o, selector, opts);
    return predicate(lhs, value, copts);
  };
}

/**
 * Checks that two values are equal.
 */
export function $eq(a: Any, b: Any, options?: Options): boolean {
  // start with simple equality check
  if (isEqual(a, b)) return true;

  // https://docs.mongodb.com/manual/tutorial/query-for-null-fields/
  if (isNil(a) && isNil(b)) return true;

  // check
  if (isArray(a)) {
    const depth = (options as ComputeOptions)?.local?.depth ?? 1;
    return (
      a.some(v => isEqual(v, b)) || flatten(a, depth).some(v => isEqual(v, b))
    );
  }

  return false;
}

/**
 * Matches all values that are not equal to the value specified in the query.
 */
export function $ne(a: Any, b: Any, options?: Options): boolean {
  return !$eq(a, b, options);
}

/**
 * Compiles a reusable matcher for `$in`.
 *
 * The right-hand side is fixed when the query is compiled, so its exact values
 * are indexed once instead of rebuilding an intersection for every document.
 */
export function compileInPredicate(value: Any[]): (a: Any) => boolean {
  const lookup = HashMap.init<Any, boolean>();
  const patterns: RegExp[] = [];
  let hasNull = false;

  for (const v of value) {
    lookup.set(v, true);
    hasNull ||= v === null;
    // MongoDB parity: a regular expression in the query array matches
    // string values as a pattern, in addition to equal regex values.
    // https://docs.mongodb.com/manual/reference/operator/query/in/
    if (isRegExp(v)) patterns.push(v);
  }

  return (a: Any): boolean => {
    // queries for null should be able to find undefined fields
    if (isNil(a)) return hasNull;
    const values = ensureArray(a);
    if (values.some(v => lookup.has(v))) return true;
    return (
      patterns.length > 0 &&
      values.some(v => isString(v) && patterns.some(re => re.test(v)))
    );
  };
}

/**
 * Matches values that are less than the value specified in the query.
 */
export function $lt(a: Any, b: Any, _options?: Options): boolean {
  return queryCmp(a, b, [-1]);
}

/**
 * Matches values that are less than or equal to the value specified in the query.
 */
export function $lte(a: Any, b: Any, _options?: Options): boolean {
  return queryCmp(a, b, [0, -1]);
}

/**
 * Matches values that are greater than the value specified in the query.
 */
export function $gt(a: Any, b: Any, _options?: Options): boolean {
  return queryCmp(a, b, [1]);
}

/**
 * Matches values that are greater than or equal to the value specified in the query.
 */
export function $gte(a: Any, b: Any, _options?: Options): boolean {
  return queryCmp(a, b, [0, 1]);
}

/** Checks that an integral number fits in a signed 64-bit integer, like MongoDB's `long`. */
const isInt64 = (n: number) => n >= -(2 ** 63) && n < 2 ** 63;

/**
 * Performs a modulo operation on the value of a field and selects documents with a specified result.
 * Only numeric values match, to avoid JavaScript type coercion (e.g. `null % 5 === 0`).
 * Like MongoDB, decimal values of the divisor, remainder and field are truncated toward zero.
 * An argument that is not an array of two finite numbers matches nothing (MongoDB rejects it).
 * A field value outside the 64-bit integer range does not match, as in MongoDB.
 * A divisor or remainder outside that range matches nothing (MongoDB rejects it).
 */
export function $mod(a: Any, b: number[], _options: Options): boolean {
  if (!isArray(b) || b.length !== 2 || !b.every(Number.isFinite)) return false;
  const divisor = Math.trunc(b[0]);
  const remainder = Math.trunc(b[1]);
  if (!isInt64(divisor) || !isInt64(remainder)) return false;
  return ensureArray(a).some((x: Any) => {
    if (!isNumber(x)) return false;
    const n = Math.trunc(x);
    return isInt64(n) && n % divisor === remainder;
  });
}

/**
 * Selects documents where values match a specified regular expression.
 */
export function $regex(a: Any, b: RegExp, options?: Options): boolean {
  const lhs = ensureArray(a) as string[];
  const match = (x: string) =>
    isString(x) && truthy(b.exec(x), options?.useStrictMode);
  return lhs.some(match) || flatten(lhs, 1).some(match as Callback);
}

/**
 * Matches arrays that contain all elements specified in the query.
 * Like MongoDB, `{ a: { $all: [x, y] } }` is the same as `{ $and: [{ a: x }, { a: y }] }`,
 * so a non-array field matches when it equals every value.
 */
export function $all(values: Any, rhs: AnyObject[], options: Options): boolean {
  if (!isArray(rhs) || !rhs.length) return false;

  for (const expr of rhs) {
    let matched: boolean;
    if (isObject(expr) && Object.keys(expr)[0] === "$elemMatch") {
      const criteria = expr["$elemMatch"] as AnyObject;
      const pred = elemMatchPredicate(criteria, options);
      matched = $elemMatch(values as Any[], pred, options);
    } else if (isRegExp(expr)) {
      matched = ensureArray(values).some(s => isString(s) && expr.test(s));
    } else {
      matched = $eq(values, expr, options);
    }
    // no need to check all the queries.
    if (!matched) return false;
  }
  return true;
}

/**
 * Selects documents if the array field is a specified size.
 */
export function $size(a: Any[], b: number, _options?: Options): boolean {
  return Array.isArray(a) && a.length === b;
}

/**
 * Selects documents if element in the array field matches all the specified $elemMatch condition.
 */
export function $elemMatch(
  a: Any[],
  b: ReturnType<typeof elemMatchPredicate>,
  _options: Options
): boolean {
  // should return false for non-matching input
  if (isArray(a) && a.length !== 0) {
    for (let i = 0, len = a.length; i < len; i++) if (b(a[i])) return true;
  }
  return false;
}

// helper functions
const isNull = (a: Any) => a === null;

/** Mapping of type to predicate */
const compareFuncs: Record<ConversionType, Predicate> = {
  array: isArray,
  boolean: isBoolean,
  bool: isBoolean,
  date: isDate,
  number: isNumber,
  int: isInteger,
  long: isInteger,
  double: isNumber,
  decimal: isNumber,
  null: isNull,
  object: isObject,
  regexp: isRegExp,
  regex: isRegExp,
  string: isString,
  // added for completeness
  undefined: isNil, // deprecated
  // Mongo identifiers
  1: isNumber, //double
  2: isString,
  3: isObject,
  4: isArray as Predicate,
  6: isNil, // deprecated
  8: isBoolean,
  9: isDate,
  10: isNull,
  11: isRegExp,
  16: isInteger, //int
  18: isInteger, //long
  19: isNumber //decimal
};

/**
 * Selects documents if a field is of the specified type.
 */
function compareType(a: Any, b: ConversionType, _?: Options): boolean {
  const f = compareFuncs[b];
  return f ? f(a) : false;
}

/**
 * Selects documents if a field is of the specified type.
 */
export function $type(
  a: Any,
  b: ConversionType | ConversionType[],
  options?: Options
): boolean {
  const matches = (v: Any) =>
    isArray(b)
      ? b.some(t => compareType(v, t, options))
      : compareType(v, b, options);
  // MongoDB parity: an array field also matches when one of its elements has the type.
  return matches(a) || (isArray(a) && a.some(matches));
}

function queryCmp(a: Any, b: Any, expectedValues: number[]): boolean {
  // MongoDB treats a missing field as null, so `$gte: null` and `$lte: null` match it.
  // https://www.mongodb.com/docs/manual/reference/bson-type-comparison-order/
  if (b === null && a === undefined && expectedValues.includes(0)) return true;
  return ensureArray(a).some(
    v => typeOf(v) === typeOf(b) && expectedValues.includes(compare(v, b))
  );
}
