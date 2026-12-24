import { describe, expect, it } from "vitest";

import { find, Query } from "../../../src";
import { Any, AnyObject } from "../../../src/types";
import { DEFAULT_OPTS, ObjectId, personData } from "../../support";

const objectId = ObjectId("123456789abe");
const obj = Object.assign({}, personData, { _id: objectId });

describe("operators/query/comparison", () => {
  const queries = [
    [{ _id: objectId }, "can match against user-defined types"],
    [{ firstName: "Francis" }, "can check for equality with $eq"],
    [{ lastName: /^a.+e/i }, "can check against regex with literal"],
    [
      { lastName: { $regex: "a.+e", $options: "i" } },
      "can check against regex with $regex operator"
    ],
    [{ username: { $not: "mufasa" } }, "can apply $not to direct values"],
    [
      { username: { $not: { $ne: "kofrasa" } } },
      "can apply $not to sub queries"
    ],
    [{ jobs: { $gt: 1 } }, "can compare with $gt"],
    [{ jobs: { $gte: 6 } }, "can compare with $gte"],
    [{ jobs: { $lt: 10 } }, "can compare with $lt"],
    [{ jobs: { $lte: 6 } }, "can compare with $lte"],
    [
      { middlename: { $exists: false } },
      "can check if value does not exists with $exists"
    ],
    [{ projects: { $exists: true } }, "can check if value exists with $exists"],
    [
      { "projects.C.1": "student_record" },
      "can compare value inside array at a given index"
    ],
    [
      { "circles.school": { $in: ["Henry"] } },
      "can check that value is in array with $in"
    ],
    [
      { middlename: { $in: [null, "David"] } },
      "can check if value does not exist with $in"
    ],
    [
      { "circles.family": { $nin: ["Pamela"] } },
      "can check that value is not in array with $nin"
    ],
    [{ firstName: { $nin: [null] } }, "can check if value exists with $nin"],
    [
      { "languages.programming": { $size: 7 } },
      "can determine size of nested array with $size"
    ],
    [{ "projects.Python": "Flaskapp" }, "can match nested elements in array"],
    [{ "date.month": { $mod: [8, 1] } }, "can find modulo of values with $mod"],
    [
      { "languages.spoken": { $all: ["french", "english"] } },
      "can check that all values exists in array with $all"
    ],
    [
      { "languages.spoken": { $all: [/french/, /english/] } },
      "can check that all values exists in array with $all using regex"
    ],
    [
      { date: { year: 2013, month: 9, day: 25 } },
      "can match field with object values"
    ],
    [
      { "grades.0.grade": 92 },
      "can match fields for objects in a given position in an array with dot notation"
    ],
    [
      { "grades.mean": { $gt: 70 } },
      "can match fields for all objects within an array with dot notation"
    ],
    [
      { grades: { $elemMatch: { mean: { $gt: 70 } } } },
      "can match fields for all objects within an array with $elemMatch"
    ],
    [{ today: { $type: 9 } }, "can match type of fields with $type"],
    [
      {
        $where: function () {
          return (
            (this as unknown as { jobs: number }).jobs === 6 &&
            (this as unknown as { grades: unknown[] }).grades.length < 10
          );
        }
      },
      "can match with $where expression"
    ]
  ];

  queries.forEach((q: Any[]) => {
    const [criteria, message] = q;
    const query = new Query(criteria as AnyObject, DEFAULT_OPTS);
    it(message as string, () => {
      expect(query.test(obj)).toEqual(true);
    });
  });

  it.each([
    ["$gt", ["𝔸", "😀"]],
    ["$gte", ["\uFFFD", "𝔸", "😀"]],
    ["$lt", ["\uE000", "Ａ"]],
    ["$lte", ["\uE000", "Ａ", "\uFFFD"]]
  ] as const)("%s compares strings in UTF-8 byte order", (op, expected) => {
    const names = ["\uE000", "Ａ", "\uFFFD", "𝔸", "😀"];
    const query = new Query({ name: { [op]: "\uFFFD" } });
    expect(names.filter(name => query.test({ name }))).toEqual(expected);
  });

  it("can match null and missing types correctly", () => {
    //https://github.com/kofrasa/mingo/issues/54
    const data = [{ _id: 1, item: null }, { _id: 2 }];
    const result = find(data, { item: null }, {}, DEFAULT_OPTS).all();
    expect(result).toEqual(data);
  });

  describe("$mod", () => {
    // https://www.mongodb.com/docs/manual/reference/operator/query/mod/
    // only numeric field values (or numeric array elements) can match.
    const query = new Query({ a: { $mod: [5, 0] } }, DEFAULT_OPTS);

    it.each([
      ["null", { a: null }],
      ["missing field", {}],
      ["numeric string", { a: "10" }],
      ["empty string", { a: "" }],
      ["true", { a: true }],
      ["false", { a: false }],
      ["date", { a: new Date(10) }],
      ["NaN", { a: NaN }],
      ["Infinity", { a: Infinity }],
      ["empty array", { a: [] }],
      ["array with null and non-matching number", { a: [null, 3] }],
      ["array with non-numeric values", { a: ["10", false, null] }],
      ["nested array", { a: [[10]] }],
      ["nested empty array", { a: [[]] }]
    ])("does not match non-numeric value: %s", (_, doc) => {
      expect(query.test(doc as AnyObject)).toEqual(false);
    });

    it.each([
      ["number", { a: 10 }],
      ["zero", { a: 0 }],
      ["negative number", { a: -10 }],
      ["array with matching number", { a: [5] }],
      ["array with null and matching number", { a: [null, 3, 10] }]
    ])("matches numeric value: %s", (_, doc) => {
      expect(query.test(doc as AnyObject)).toEqual(true);
    });

    it("does not match booleans coerced to numbers", () => {
      const q = new Query({ a: { $mod: [1, 0] } }, DEFAULT_OPTS);
      expect(q.test({ a: true })).toEqual(false);
      expect(q.test({ a: false })).toEqual(false);
      expect(q.test({ a: 3 })).toEqual(true);
    });

    it("filters mixed documents", () => {
      const docs = [
        { a: null },
        { a: "10" },
        { a: true },
        { a: false },
        { a: 10 },
        { a: [null, 3] },
        { a: [5] },
        {}
      ];
      expect(
        find(docs, { a: { $mod: [5, 0] } }, {}, DEFAULT_OPTS).all()
      ).toEqual([{ a: 10 }, { a: [5] }]);
    });

    it.each([
      ["remainder null", [4, null]],
      ["remainder string", [4, "0"]],
      ["remainder boolean", [4, false]],
      ["divisor string", ["4", 0]],
      ["divisor Infinity", [Infinity, 12]],
      ["divisor truncated to 0", [0.5, 0]],
      ["not an array", null]
    ])("does not match a malformed argument: %s", (_, mod) => {
      const q = new Query({ a: { $mod: mod } }, DEFAULT_OPTS);
      expect(q.test({ a: 12 })).toEqual(false);
      expect(q.test({})).toEqual(false);
    });

    it("matches the issue #659 selectors", () => {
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
      const ids = (q: AnyObject) =>
        find(docs, q, {}, DEFAULT_OPTS)
          .all()
          .map(o => o.id);
      expect(ids({ age: { $mod: [2, 1] } })).toEqual([
        "d01",
        "d03",
        "d08",
        "d09"
      ]);
      expect(ids({ age: { $mod: [2.5, 1] } })).toEqual([
        "d01",
        "d03",
        "d08",
        "d09"
      ]);
      expect(ids({ nums: { $elemMatch: { $mod: [2, 1] } } })).toEqual([
        "d01",
        "d03",
        "d04",
        "d07",
        "d08",
        "d09"
      ]);
    });

    // MongoDB converts the values to 64-bit integers and does not match values out of range.
    it.each([
      ["field value above the range", { a: 1e20 }, [3, 1]],
      ["field value 2^63", { a: 2 ** 63 }, [2, 0]],
      ["field value below the range", { a: -1e19 }, [2, 0]],
      ["divisor above the range", { a: 5 }, [1e20, 5]]
    ])("does not match a value outside the 64-bit range: %s", (_, doc, mod) => {
      expect(new Query({ a: { $mod: mod } }, DEFAULT_OPTS).test(doc)).toBe(
        false
      );
    });

    it.each([
      ["largest double below 2^63", { a: 2 ** 63 - 1024 }, [2, 0]],
      ["-2^63", { a: -(2 ** 63) }, [2, 0]]
    ])("matches a value inside the 64-bit range: %s", (_, doc, mod) => {
      expect(new Query({ a: { $mod: mod } }, DEFAULT_OPTS).test(doc)).toBe(
        true
      );
    });

    describe("truncates decimal values toward zero", () => {
      // https://www.mongodb.com/docs/manual/reference/operator/query/mod/#floating-point-arguments
      const inventory = [
        { _id: 1, item: "abc123", qty: 0 },
        { _id: 2, item: "xyz123", qty: 5 },
        { _id: 3, item: "ijk123", qty: 12 }
      ];

      it.each([[4.0], [4.5], [4.99]])("divisor %s", divisor => {
        expect(
          find(inventory, { qty: { $mod: [divisor, 0] } }, {}, DEFAULT_OPTS)
            .all()
            .map(o => o._id)
        ).toEqual([1, 3]);
      });

      it.each([
        ["remainder", { a: 11 }, [2, 1.5]],
        ["negative remainder", { a: -11 }, [2, -1.5]],
        ["field value", { a: 11.5 }, [2, 1]],
        ["negative field value", { a: -11.5 }, [2, -1]],
        ["array element", { a: [6, 7.5] }, [2, 1]],
        ["divisor, remainder and field value", { a: 11.5 }, [2.5, 1.9]]
      ])("%s", (_, doc, mod) => {
        expect(new Query({ a: { $mod: mod } }, DEFAULT_OPTS).test(doc)).toBe(
          true
        );
      });

      it("matches elements with $elemMatch", () => {
        const docs = [
          { _id: 1, nums: [1, 2, 3] },
          { _id: 2, nums: [6, 7.5] },
          { _id: 3, nums: [0, 2.5] }
        ];
        expect(
          find(
            docs,
            { nums: { $elemMatch: { $mod: [2, 1] } } },
            {},
            DEFAULT_OPTS
          )
            .all()
            .map(o => o._id)
        ).toEqual([1, 2]);
      });
    });
  });

  it("can match non-primitive values with $in", () => {
    const data = [
      { _id: 1, tags: [[1, 2]] },
      { _id: 2, tags: [[3, 4]] },
      { _id: 3, tags: [[5, 6]] }
    ];
    const result = find(
      data,
      {
        tags: {
          $in: [
            [1, 2],
            [5, 6]
          ]
        }
      },
      {},
      DEFAULT_OPTS
    ).all();
    expect(result).toEqual([
      { _id: 1, tags: [[1, 2]] },
      { _id: 3, tags: [[5, 6]] }
    ]);
  });
});
