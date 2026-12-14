import { describe, expect, it } from "vitest";

import { Query } from "../../../src";
import { AnyObject } from "../../../src/types";
import { testPath } from "../../support";

const ids = (criteria: AnyObject, docs: AnyObject[]): string[] =>
  new Query(criteria)
    .find(docs)
    .all()
    .map(d => d.id as string);

describe(testPath(__filename), () => {
  describe("$gte/$lte with null match missing fields", () => {
    const docs = [
      { id: "todo1", note: "x", nested: { b: "x" }, items: [{ s: "x" }] },
      { id: "todo2", items: [{}] },
      { id: "todo3", note: "y", nested: { b: null }, items: [{ s: null }] },
      { id: "todo4", note: null, nested: {}, items: [{ s: "y" }] }
    ];

    it.each([
      [{ note: { $gte: null } }, ["todo2", "todo4"]],
      [{ note: { $lte: null } }, ["todo2", "todo4"]],
      [{ note: { $gt: null } }, []],
      [{ note: { $lt: null } }, []],
      [{ "nested.b": { $gte: null } }, ["todo2", "todo3", "todo4"]],
      [{ "nested.b": { $lte: null } }, ["todo2", "todo3", "todo4"]],
      [
        { $or: [{ note: { $gte: null } }, { note: "y" }] },
        ["todo2", "todo3", "todo4"]
      ],
      [{ note: { $not: { $lte: null } } }, ["todo1", "todo3"]],
      [{ items: { $elemMatch: { s: { $gte: null } } } }, ["todo2", "todo3"]]
    ] as [AnyObject, string[]][])("%j", (criteria, expected) => {
      expect(ids(criteria, docs)).toEqual(expected);
    });
  });

  describe("$mod truncates decimals toward zero", () => {
    const docs = [
      { id: "d01", age: 9, nums: [1, 2, 3] },
      { id: "d02", age: 10, nums: [] },
      { id: "d03", age: 11.5, nums: [6, 7.5] },
      { id: "d04", age: -7, nums: [-4, 9] },
      { id: "d05" },
      { id: "d06", age: 0, nums: [0] },
      { id: "d07", age: 12, nums: [12, 15, 18] },
      { id: "d08", age: 21, nums: [21] },
      { id: "d09", age: 3, nums: [3, 3] },
      { id: "d10", age: 6, nums: [100] }
    ];

    it.each([
      [{ age: { $mod: [2, 1] } }, ["d01", "d03", "d08", "d09"]],
      [{ age: { $mod: [2.5, 1] } }, ["d01", "d03", "d08", "d09"]],
      [
        { nums: { $elemMatch: { $mod: [2, 1] } } },
        ["d01", "d03", "d04", "d07", "d08", "d09"]
      ],
      [{ age: { $mod: [3, 0] } }, ["d01", "d06", "d07", "d08", "d09", "d10"]],
      [{ age: { $mod: [-4, 1] } }, ["d01", "d08"]]
    ] as [AnyObject, string[]][])("%j", (criteria, expected) => {
      expect(ids(criteria, docs)).toEqual(expected);
    });
  });
});
