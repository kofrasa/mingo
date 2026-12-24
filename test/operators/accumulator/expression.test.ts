import { describe, expect, it } from "vitest";

import { aggregate } from "../../../src";
import { testPath } from "../../support";

const project = (doc: object, expr: object) =>
  aggregate([{ _id: 1, ...doc }], [{ $project: { _id: 0, v: expr } }]);

describe(testPath(import.meta.url), () => {
  describe.each([
    ["$sum", 3, 0],
    ["$avg", 3, null],
    ["$min", 3, null],
    ["$max", 3, null],
    ["$stdDevPop", 0, null],
    ["$stdDevSamp", null, null]
  ])("%s with a single operand", (operator, one, none) => {
    it.each([
      ["a value", "$n", one],
      ["a list with one value", ["$n"], one],
      ["a missing field", "$missing", none],
      ["null", "$nil", none]
    ])("accepts %s", (_, operand, expected) => {
      const result = project({ n: 3, nil: null }, { [operator]: operand });

      expect(result).toEqual([{ v: expected }]);
    });
  });

  describe.each([
    ["$sum", 9],
    ["$avg", 3],
    ["$min", 1],
    ["$max", 5],
    ["$stdDevPop", Math.sqrt(8 / 3)],
    ["$stdDevSamp", 2]
  ])("%s with an array field", (operator, expected) => {
    it.each([
      ["alone", "$nums"],
      ["in a list with one expression", ["$nums"]]
    ])("uses the elements when the field is %s", (_, operand) => {
      const [{ v }] = project({ nums: [1, 5, 3] }, { [operator]: operand });

      expect(v).toBeCloseTo(expected);
    });
  });

  it("does not use the elements of an array in a longer list", () => {
    const result = project({ nums: [1, 5], n: 3 }, { $sum: ["$nums", "$n"] });

    expect(result).toEqual([{ v: 3 }]);
  });

  it.each([
    ["$min", 3],
    ["$max", 5]
  ])("%s ignores missing and null fields in a list", (operator, expected) => {
    const result = project(
      { a: 3, b: 5, nil: null },
      { [operator]: ["$a", "$missing", "$b", "$nil"] }
    );

    expect(result).toEqual([{ v: expected }]);
  });
});
