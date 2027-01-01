import { evalExpr } from "../../../core/_internal";
import { Any, AnyObject, Options } from "../../../types";
import { assert, isArray, isInteger } from "../../../util";
import { errExpectInteger, errInvalidArgs } from "../_internal";
import { coerceToString } from "./_internal";

const OP = "$substrBytes";

/**
 * Returns a substring of a string, starting at a specified index position and including the specified number of characters.
 * The index is zero-based. A count that is negative or goes past the end returns the rest of the string.
 *
 * See {@link https://www.mongodb.com/docs/manual/reference/operator/aggregation/substrBytes/}.
 */
export const $substrBytes = (obj: AnyObject, expr: Any, options: Options) => {
  assert(isArray(expr) && expr.length === 3, `${OP} expects array(3)`);
  const [val, index, count] = evalExpr(obj, expr, options) as [
    Any,
    number,
    number
  ];
  const foe = options.failOnError;

  const s = coerceToString(val, foe, `${OP} arg1 <string>`);
  if (s === null) return null;
  if (!isInteger(index) || index < 0)
    return errExpectInteger(foe, `${OP} arg2 <index>`, { min: 0 });
  if (!isInteger(count)) return errExpectInteger(foe, `${OP} arg3 <count>`);

  const endByte = count < 0 ? Infinity : index + count;
  let utf8Pos = 0;
  // an index past the end gives an empty string, an end past it the rest.
  let start16 = s.length;
  let end16 = s.length;
  const err = `${OP} UTF-8 boundary falls inside a continuation byte`;

  for (let i = 0; i < s.length; ) {
    const cp = s.codePointAt(i);
    if (cp === undefined)
      return errInvalidArgs(foe, `${OP} byte index out of range`);
    const utf8Len = cp < 0x80 ? 1 : cp < 0x800 ? 2 : cp < 0x10000 ? 3 : 4;
    const utf16Len = cp > 0xffff ? 2 : 1;

    // Validate start boundary
    if (index > utf8Pos && index < utf8Pos + utf8Len)
      return errInvalidArgs(foe, err);
    if (utf8Pos === index) start16 = i;

    // Validate end boundary
    if (endByte > utf8Pos && endByte < utf8Pos + utf8Len)
      return errInvalidArgs(foe, err);
    if (utf8Pos === endByte) {
      end16 = i;
      break;
    }

    utf8Pos += utf8Len;
    i += utf16Len;
  }

  return s.slice(start16, end16);
};
