import { evalExpr } from "../../../core/_internal";
import { Any, AnyObject, Options } from "../../../types";
import { assert, isDate, isNil, isString } from "../../../util/_internal";
import { errExpectString } from "../_internal";

const WHITESPACE_CHARS = [
  0x0000, // '\0' Null character
  0x0020, // ' ', Space
  0x0009, // '\t' Horizontal tab
  0x000a, // '\n' Line feed/new line
  0x000b, // '\v' Vertical tab
  0x000c, // '\f' Form feed
  0x000d, // '\r' Carriage return
  0x00a0, // Non-breaking space
  0x1680, // Ogham space mark
  0x2000, // En quad
  0x2001, // Em quad
  0x2002, // En space
  0x2003, // Em space
  0x2004, // Three-per-em space
  0x2005, // Four-per-em space
  0x2006, // Six-per-em space
  0x2007, // Figure space
  0x2008, // Punctuation space
  0x2009, // Thin space
  0x200a // Hair space
];

/**
 * Converts an operand to a string as MongoDB does. Numbers and dates are converted,
 * and null or missing is an empty string. Other types are an error.
 */
export function coerceToString(
  val: Any,
  failOnError: boolean,
  prefix: string
): string | null {
  if (isNil(val)) return "";
  if (isString(val)) return val;
  if (isDate(val)) return val.toISOString();
  if (typeof val === "number" || typeof val === "bigint") return String(val);
  return errExpectString(failOnError, prefix);
}

/** Trims the resolved string */
export function trimString(
  obj: AnyObject,
  expr: Any,
  options: Options,
  trimOpts: { left: boolean; right: boolean }
): string | null {
  const val = evalExpr(obj, expr, options) as {
    input: string;
    chars: string;
  };
  const s = val.input;
  if (isNil(s)) return null;

  const codepoints = isNil(val.chars)
    ? WHITESPACE_CHARS
    : (val.chars as string).split("").map((c: string) => c.codePointAt(0));

  let i = 0;
  let j = s.length - 1;

  while (
    trimOpts.left &&
    i <= j &&
    codepoints.indexOf(s[i].codePointAt(0)) !== -1
  )
    i++;
  while (
    trimOpts.right &&
    i <= j &&
    codepoints.indexOf(s[j].codePointAt(0)) !== -1
  )
    j--;

  return s.substring(i, j + 1);
}

export function regexSearch(
  obj: AnyObject,
  expr: Any,
  options: Options,
  reOpts: { global: boolean }
): Any[] | undefined {
  const val = evalExpr(obj, expr, options) as {
    input: string;
    regex: string;
    options: string;
  };

  if (!isString(val.input)) return [];

  const regexOptions = val.options;

  if (regexOptions) {
    assert(
      regexOptions.indexOf("x") === -1,
      "extended capability option 'x' not supported"
    );
    assert(regexOptions.indexOf("g") === -1, "global option 'g' not supported");
  }

  const input = val.input;
  const { source, flags } = new RegExp(val.regex, regexOptions);
  // always search the whole input, so that `idx` and anchors refer to its start.
  const re = new RegExp(source, flags.includes("g") ? flags : flags + "g");

  let m: RegExpExecArray | null;
  const matches = new Array<Any>();
  // MongoDB counts `idx` in code points, `m.index` is in UTF-16 units.
  let idx = 0;
  let prev = 0;
  while ((m = re.exec(input))) {
    idx += [...input.slice(prev, m.index)].length;
    prev = m.index;
    const result: {
      match: string;
      idx: number;
      captures: Array<string | null>;
    } = {
      match: m[0],
      idx,
      captures: []
    };
    for (let i = 1; i < m.length; i++) result.captures.push(m[i] || null);
    matches.push(result);
    if (!reOpts.global) break;

    // an empty match does not move `lastIndex`, so step over one code point.
    if (!m[0]) re.lastIndex += input.codePointAt(m.index)! > 0xffff ? 2 : 1;
    if (re.lastIndex >= input.length) break;
  }

  return matches;
}
