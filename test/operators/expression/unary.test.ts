import { describe, expect, it } from "vitest";

import { aggregate } from "../../../src";
import { testPath } from "../../support";

const doc = {
  _id: 1,
  num: -2,
  half: 0.5,
  one: 1,
  str: "héllo",
  digits: "12",
  bool: true,
  date: new Date("2024-02-29T13:45:30.123Z"),
  list: [3, 1, 2],
  empty: [],
  nested: [[1, 2], [3]],
  pairs: [{ k: "a", v: 1 }],
  obj: { a: 1 }
};

const project = (expr: object) =>
  aggregate([doc], [{ $project: { _id: 0, v: expr } }], {
    useStrictMode: true
  })[0]?.v;

describe(testPath(import.meta.url), () => {
  // results are the ones MongoDB returns.
  it.each([
    ["$abs", "$num", 2],
    ["$ceil", "$half", 1],
    ["$exp", "$one", Math.E],
    ["$floor", "$half", 0],
    ["$ln", "$one", 0],
    ["$log10", "$one", 0],
    ["$sqrt", "$one", 1],
    ["$arrayToObject", "$pairs", { a: 1 }],
    ["$first", "$list", 3],
    ["$first", "$empty", undefined],
    ["$first", "$nested", [1, 2]],
    ["$last", "$list", 2],
    ["$last", "$empty", undefined],
    ["$last", "$nested", [3]],
    ["$reverseArray", "$list", [2, 1, 3]],
    ["$size", "$list", 3],
    ["$size", "$empty", 0],
    ["$bitNot", "$num", 1],
    ["$dayOfMonth", "$date", 29],
    ["$dayOfWeek", "$date", 5],
    ["$dayOfYear", "$date", 60],
    ["$hour", "$date", 13],
    ["$isoDayOfWeek", "$date", 4],
    ["$isoWeek", "$date", 9],
    ["$isoWeekYear", "$date", 2024],
    ["$millisecond", "$date", 123],
    ["$minute", "$date", 45],
    ["$month", "$date", 2],
    ["$second", "$date", 30],
    ["$week", "$date", 8],
    ["$year", "$date", 2024],
    ["$objectToArray", "$obj", [{ k: "a", v: 1 }]],
    ["$strLenBytes", "$str", 6],
    ["$strLenCP", "$str", 5],
    ["$isNumber", "$num", true],
    ["$toBool", "$missing", null],
    ["$toBool", "$num", true],
    ["$toDate", "$date", doc.date],
    ["$toDecimal", "$digits", 12],
    ["$toDouble", "$digits", 12],
    ["$toInt", "$bool", 1],
    ["$toInt", "$missing", null],
    ["$toLong", "$date", doc.date.getTime()],
    ["$toString", "$num", "-2"],
    ["$type", "$num", "int"],
    ["$type", "$list", "array"]
  ])("%s accepts [%j]", (operator, operand, expected) => {
    expect(project({ [operator]: [operand] })).toEqual(expected);
    expect(project({ [operator]: operand })).toEqual(expected);
  });

  it.each([
    "$acos",
    "$acosh",
    "$asin",
    "$asinh",
    "$atan",
    "$cos",
    "$cosh",
    "$degreesToRadians",
    "$radiansToDegrees",
    "$sin",
    "$sinh",
    "$tan",
    "$tanh",
    "$toHashedIndexKey"
  ])("%s reads a list with one expression as that expression", operator => {
    const value = project({ [operator]: "$one" });

    expect(typeof value).toBe("number");
    expect(project({ [operator]: ["$one"] })).toEqual(value);
  });

  it.each(["$first", "$last"])(
    "does not unwrap a list given to the %s accumulator",
    operator => {
      const group = { _id: null, v: { [operator]: ["$num"] } };

      expect(aggregate([doc], [{ $group: group }])).toEqual([
        { _id: null, v: [-2] }
      ]);
    }
  );

  it("does not unwrap the value of the expression", () => {
    expect(project({ $size: [["$list"]] })).toEqual(1);
    expect(project({ $size: { $concatArrays: [["$list"]] } })).toEqual(1);
  });
});
