import { evalExpr } from "../../../core/_internal";
import { Any, AnyObject, Options } from "../../../types";
import {
  assert,
  isArray,
  isInteger,
  isNil,
  isString
} from "../../../util/_internal";
import { errExpectInteger, errExpectString } from "../_internal";

const OP = "$indexOfBytes";

/** Returns the number of bytes of the string in UTF-8. */
const utf8Length = (s: string): number => {
  let n = 0;
  for (const c of s) {
    const cp = c.codePointAt(0) as number;
    n += cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
  }
  return n;
};

/**
 * Searches a string for an occurrence of a substring and returns the UTF-8 byte index (zero-based) of the first occurrence.
 * If the substring is not found, returns -1.
 *
 * See {@link https://www.mongodb.com/docs/manual/reference/operator/aggregation/indexOfBytes/}.
 */
export const $indexOfBytes = (
  obj: AnyObject,
  expr: Any,
  options: Options
): Any => {
  assert(
    isArray(expr) && expr.length > 1 && expr.length < 5,
    `${OP} expects array(4)`
  );
  const args = evalExpr(obj, expr, options) as Any[];
  const foe = options.failOnError;

  const str = args[0] as string;
  if (isNil(str)) return null;
  if (!isString(str)) return errExpectString(foe, `${OP} arg1 <string>`);

  const search = args[1] as string;
  if (!isString(search)) return errExpectString(foe, `${OP} arg2 <search>`);

  const start = (args[2] as number) ?? 0;
  const strSize = utf8Length(str);
  const end = (args[3] as number) ?? strSize;

  if (!isInteger(start) || start < 0)
    return errExpectInteger(foe, `${OP} arg3 <start>`, { min: 0 });
  if (!isInteger(end) || end < 0)
    return errExpectInteger(foe, `${OP} arg4 <end>`, { min: 0 });

  // only bytes from start to end are searched.
  const limit = Math.min(end, strSize);
  if (start > limit) return -1;
  if (search === "") return start;

  const searchSize = utf8Length(search);
  let bytePos = 0;
  let prev = 0;
  let index = str.indexOf(search);
  while (index > -1) {
    bytePos += utf8Length(str.slice(prev, index));
    if (bytePos + searchSize > limit) return -1;
    if (bytePos >= start) return bytePos;
    prev = index;
    index = str.indexOf(search, index + 1);
  }
  return -1;
};
