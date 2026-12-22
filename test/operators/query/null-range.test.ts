import { describe, expect, it } from "vitest";

import { Query } from "../../../src";
import { AnyObject } from "../../../src/types";
import { testPath } from "../../support";

const ids = (criteria: AnyObject, docs: AnyObject[]): string[] =>
  new Query(criteria)
    .find(docs)
    .all()
    .map(d => (d as AnyObject).id as string);

describe(testPath(import.meta.url), () => {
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
});
