import { Any, Options } from "../../../types";
import { ensureArray, isArray, isInteger } from "../../../util";
import { processQuery } from "../../_predicates";

type Bitmask = number | number[];

export const processBitwiseQuery = (
  selector: string,
  value: Any,
  options: Options,
  predicate: (_1: bigint, _2: bigint) => boolean
) => {
  // BigInt is used because the bitwise operators of a number see only 32 bits.
  const bitmask = value as Bitmask;
  const mask = isArray(bitmask)
    ? bitmask.reduce((b, n) => b | (BigInt(1) << BigInt(n)), BigInt(0))
    : BigInt(bitmask);
  // only numbers without a fraction can match.
  return processQuery(selector, value, options, (value: Any): boolean =>
    ensureArray(value).some(
      n => isInteger(n) && predicate(BigInt(n as number) & mask, mask)
    )
  );
};
