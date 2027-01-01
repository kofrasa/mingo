import { describe, expect, it } from "vitest";

import { find, Query } from "../src";

describe("Query", () => {
  it("should query deeply nested arrays", () => {
    const query = new Query({ "children.children.flags": "foobar" });
    const result = query.test({
      children: [
        {
          children: [
            {
              flags: ["foobar"]
            }
          ]
        },
        {
          children: [
            {
              flags: []
            }
          ]
        }
      ]
    });

    expect(result).toBe(true);
  });

  it("should fail for unknown operator", () => {
    expect(() => find([{ a: 1 }], { a: { $cut: 3 } }, { a: 1 }).all()).toThrow(
      /unknown query operator/
    );
  });

  it.each([
    { name: "next to a field", criteria: { a: 1, $comment: "why" } },
    { name: "inside $and", criteria: { $and: [{ a: 1, $comment: "why" }] } },
    { name: "inside $or", criteria: { $or: [{ a: 1, $comment: "why" }] } }
  ])("should ignore a comment $name", ({ criteria }) => {
    expect(find([{ a: 1 }, { a: 2 }], criteria).all()).toEqual([{ a: 1 }]);
  });

  it("should match every document when there is only a $comment", () => {
    expect(find([{ a: 1 }, { a: 2 }], { $comment: "why" }).all()).toEqual([
      { a: 1 },
      { a: 2 }
    ]);
  });

  it.each([
    { name: "at the top level", criteria: { l: 2, $comment: "why" } },
    { name: "inside $and", criteria: { $and: [{ l: 2, $comment: "why" }] } }
  ])("should ignore a comment $name in a positional projection", args => {
    expect(find([{ l: [1, 2, 3] }], args.criteria, { "l.$": 1 }).all()).toEqual(
      [{ l: [2] }]
    );
  });

  it("should fail for $comment inside the condition of a field", () => {
    expect(() => find([{ a: 1 }], { a: { $gt: 0, $comment: "why" } })).toThrow(
      /unknown query operator/
    );
  });

  it("should match NaN with NaN using $eq operator. Issue #602", () => {
    const result = find([{ value: NaN }, { value: 1 }], {
      value: { $eq: NaN }
    }).all();
    expect(result).toEqual([
      {
        value: NaN
      }
    ]);
  });
});
