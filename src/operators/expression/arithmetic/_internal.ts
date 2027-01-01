import { isInteger, isNil, isNumber } from "../../../util";
import { errExpectInteger, errExpectNumber } from "../_internal";

/**
 * Rounds a non-negative number to the nearest multiple of 10^-precision. A tie goes to the even neighbour.
 */
function roundHalfEven(num: number, precision: number): number {
  if (precision < 0) {
    const unit = Math.pow(10, -precision);
    const excess = num % unit;
    const half = unit / 2;
    const isOdd = num % (2 * unit) >= unit;
    const roundUp = excess > half || (excess === half && isOdd);
    return num - excess + (roundUp ? unit : 0);
  }
  // no fraction to round
  if (isInteger(num)) return num;
  // toFixed() works on the exact value of the number, and rounds a tie up.
  const digits = num.toFixed(precision);
  // multiplying by a power of 2 is exact, so this is true only for a real tie.
  const isTie = (num * Math.pow(2, precision + 1)) % 2 === 1;
  const last = Number(digits[digits.length - 1]);
  return Number(
    isTie && last % 2 === 1 ? digits.slice(0, -1) + (last - 1) : digits
  );
}

/**
 * Truncates the exact binary value of a non-negative number to a decimal place.
 */
function truncateFraction(num: number, precision: number): number {
  if (isInteger(num)) return num;

  // Decode the IEEE 754 value to avoid rounding before taking its integer part.
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, num);
  const bits = view.getBigUint64(0);
  const exponent = Number((bits >> 52n) & 0x7ffn);
  const significand =
    (bits & ((1n << 52n) - 1n)) | (exponent === 0 ? 0n : 1n << 52n);
  const shift = exponent === 0 ? 1074 : 1075 - exponent;
  const scaled = (significand * 10n ** BigInt(precision)) >> BigInt(shift);

  // Convert the exact truncated decimal directly to a number without double rounding.
  return Number(`${scaled}e-${precision}`);
}

/**
 * Truncates integer value to number of places. If roundOff is specified round value instead to the number of places.
 */
export function truncate(
  num: number,
  precision: number,
  opts: { roundOff: boolean; failOnError: boolean; name: string }
) {
  const { name, roundOff, failOnError } = opts;

  if (isNil(num)) return null;
  if (Number.isNaN(num) || Math.abs(num) === Infinity) return num;

  if (!isNumber(num)) {
    return errExpectNumber(failOnError, `${name} arg1 <number>`);
  }

  if (!isInteger(precision) || precision < -20 || precision > 100) {
    return errExpectInteger(failOnError, `${name} arg2 <precision>`, {
      min: -20,
      max: 100
    });
  }

  const sign = Math.abs(num) === num ? 1 : -1;
  num = Math.abs(num);

  if (roundOff) return sign * roundHalfEven(num, precision);

  if (precision > 0) return sign * truncateFraction(num, precision);

  let result = Math.trunc(num);
  if (precision < 0) {
    // handle negative decimal places
    const offset = Math.pow(10, -1 * precision);
    result = Math.max(0, result - (result % offset));
  }

  return result * sign;
}
