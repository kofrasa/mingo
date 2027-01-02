import { describe, expect, it } from "vitest";

import { aggregate } from "../../../src";
import * as samples from "../../support";

samples.runTestPipeline("operators/pipeline/unset", [
  {
    message: "Basic Usage: no new fields added",
    pipeline: [
      {
        $addFields: {}
      }
    ],
    input: [
      { _id: 1, item: "abc", scores: [10, 20, 30] },
      { _id: 2, item: "jkl", scores: [15, 25, 35] }
    ],
    expected: [
      { _id: 1, item: "abc", scores: [10, 20, 30] },
      { _id: 2, item: "jkl", scores: [15, 25, 35] }
    ]
  },
  {
    message: "Using Two $addFields Stages",
    pipeline: [
      {
        $addFields: {
          totalHomework: { $sum: "$homework" },
          totalQuiz: { $sum: "$quiz" }
        }
      },
      {
        $addFields: {
          totalScore: {
            $add: ["$totalHomework", "$totalQuiz", "$extraCredit"]
          }
        }
      }
    ],
    input: [
      {
        _id: 1,
        student: "Maya",
        homework: [10, 5, 10],
        quiz: [10, 8],
        extraCredit: 0
      },
      {
        _id: 2,
        student: "Ryan",
        homework: [5, 6, 5],
        quiz: [8, 8],
        extraCredit: 8
      }
    ],
    expected: [
      {
        _id: 1,
        student: "Maya",
        homework: [10, 5, 10],
        quiz: [10, 8],
        extraCredit: 0,
        totalHomework: 25,
        totalQuiz: 18,
        totalScore: 43
      },
      {
        _id: 2,
        student: "Ryan",
        homework: [5, 6, 5],
        quiz: [8, 8],
        extraCredit: 8,
        totalHomework: 16,
        totalQuiz: 16,
        totalScore: 40
      }
    ]
  },
  {
    message: "Adding Fields to an Embedded Document",
    pipeline: [
      {
        $addFields: {
          "specs.fuel_type": "unleaded"
        }
      }
    ],
    input: [
      { _id: 1, type: "car", specs: { doors: 4, wheels: 4 } },
      { _id: 2, type: "motorcycle", specs: { doors: 0, wheels: 2 } },
      { _id: 3, type: "jet ski" }
    ],
    expected: [
      {
        _id: 1,
        type: "car",
        specs: { doors: 4, wheels: 4, fuel_type: "unleaded" }
      },
      {
        _id: 2,
        type: "motorcycle",
        specs: { doors: 0, wheels: 2, fuel_type: "unleaded" }
      },
      { _id: 3, type: "jet ski", specs: { fuel_type: "unleaded" } }
    ]
  },
  {
    message: "Overwriting an existing field",
    pipeline: [
      {
        $addFields: { cats: 20 }
      }
    ],
    input: [{ _id: 1, dogs: 10, cats: 15 }],
    expected: [{ _id: 1, dogs: 10, cats: 20 }]
  },
  {
    message: "Replace one field with another",
    pipeline: [
      {
        $addFields: {
          _id: "$item",
          item: "fruit"
        }
      }
    ],
    input: [
      { _id: 1, item: "tangerine", type: "citrus" },
      { _id: 2, item: "lemon", type: "citrus" },
      { _id: 3, item: "grapefruit", type: "citrus" }
    ],
    expected: [
      { _id: "tangerine", item: "fruit", type: "citrus" },
      { _id: "lemon", item: "fruit", type: "citrus" },
      { _id: "grapefruit", item: "fruit", type: "citrus" }
    ]
  },
  {
    message: "can $addField with boolean values",
    pipeline: [
      {
        $addFields: {
          accountInfo: {
            $arrayElemAt: ["$accounts", 0]
          }
        }
      }
    ],
    input: [
      {
        _id: "59c52580809dd0032d75238a",
        email: "an@email.com",
        deleted: false,
        accounts: [
          {
            createdAt: "2017-09-22T15:00:17.418Z",
            updatedAt: "2017-09-22T15:00:17.418Z"
          }
        ]
      }
    ],
    expected: [
      {
        _id: "59c52580809dd0032d75238a",
        email: "an@email.com",
        deleted: false,
        accountInfo: {
          createdAt: "2017-09-22T15:00:17.418Z",
          updatedAt: "2017-09-22T15:00:17.418Z"
        },
        accounts: [
          {
            createdAt: "2017-09-22T15:00:17.418Z",
            updatedAt: "2017-09-22T15:00:17.418Z"
          }
        ]
      }
    ]
  },
  {
    message: "can be aliased as $set",
    pipeline: [
      {
        $addFields: {
          accountInfo: {
            $arrayElemAt: ["$accounts", 0]
          }
        }
      }
    ],
    input: [
      {
        _id: "59c52580809dd0032d75238a",
        email: "an@email.com",
        deleted: false,
        accounts: [
          {
            createdAt: "2017-09-22T15:00:17.418Z",
            updatedAt: "2017-09-22T15:00:17.418Z"
          }
        ]
      }
    ],
    expected: [
      {
        _id: "59c52580809dd0032d75238a",
        email: "an@email.com",
        deleted: false,
        accountInfo: {
          createdAt: "2017-09-22T15:00:17.418Z",
          updatedAt: "2017-09-22T15:00:17.418Z"
        },
        accounts: [
          {
            createdAt: "2017-09-22T15:00:17.418Z",
            updatedAt: "2017-09-22T15:00:17.418Z"
          }
        ]
      }
    ]
  },
  {
    message: "Nested document keeps the other fields of the existing value",
    pipeline: [
      {
        $addFields: {
          specs: { wheels: 3, engine: { hp: { $add: ["$specs.doors", 100] } } }
        }
      }
    ],
    input: [
      { _id: 1, specs: { doors: 4, wheels: 4, engine: { fuel: "diesel" } } },
      { _id: 2, specs: { doors: 2 } }
    ],
    expected: [
      {
        _id: 1,
        specs: { doors: 4, wheels: 3, engine: { fuel: "diesel", hp: 104 } }
      },
      { _id: 2, specs: { doors: 2, wheels: 3, engine: { hp: 102 } } }
    ]
  },
  {
    message: "Nested document under a dotted path",
    pipeline: [{ $addFields: { "a.b": { c: 9 } } }],
    input: [{ _id: 1, a: { b: { c: 1, d: 2 }, e: 3 } }],
    expected: [{ _id: 1, a: { b: { c: 9, d: 2 }, e: 3 } }]
  },
  {
    message: "Nested document is added to each item of an array",
    pipeline: [{ $addFields: { items: { sold: true } } }],
    input: [
      { _id: 1, items: [{ sku: "a" }, { sku: "b", sold: false }] },
      { _id: 2, items: [1, null, [{ sku: "c" }]] },
      { _id: 3, items: [] }
    ],
    expected: [
      {
        _id: 1,
        items: [
          { sku: "a", sold: true },
          { sku: "b", sold: true }
        ]
      },
      {
        _id: 2,
        items: [{ sold: true }, { sold: true }, [{ sku: "c", sold: true }]]
      },
      { _id: 3, items: [] }
    ]
  },
  {
    message: "Nested document replaces a value that is not a document",
    pipeline: [{ $addFields: { a: { x: 1 } } }],
    input: [{ _id: 1 }, { _id: 2, a: null }, { _id: 3, a: 5 }],
    expected: [
      { _id: 1, a: { x: 1 } },
      { _id: 2, a: { x: 1 } },
      { _id: 3, a: { x: 1 } }
    ]
  },
  {
    message: "Nested field with a missing value is removed",
    pipeline: [{ $addFields: { a: { x: "$missing", y: "$$REMOVE" } } }],
    input: [{ _id: 1, a: { x: 1, y: 2, z: 3 } }, { _id: 2 }],
    expected: [
      { _id: 1, a: { z: 3 } },
      { _id: 2, a: {} }
    ]
  },
  {
    message: "Empty document and $literal replace the existing value",
    pipeline: [{ $addFields: { a: {}, b: { $literal: { y: 1 } } } }],
    input: [{ _id: 1, a: { x: 1 }, b: { x: 1 } }],
    expected: [{ _id: 1, a: {}, b: { y: 1 } }]
  }
]);

describe(samples.testPath(import.meta.url), () => {
  it("does not modify the input when a later stage changes a kept field", () => {
    const input = [{ _id: 1, a: { x: 1, y: { z: 1 } }, items: [{ sku: "a" }] }];
    const output = aggregate(input, [
      { $addFields: { a: { x: 2 }, items: { sold: true } } },
      { $addFields: { "a.y.z": 5 } }
    ]);

    expect(output).toEqual([
      { _id: 1, a: { x: 2, y: { z: 5 } }, items: [{ sku: "a", sold: true }] }
    ]);
    expect(input).toEqual([
      { _id: 1, a: { x: 1, y: { z: 1 } }, items: [{ sku: "a" }] }
    ]);
  });

  it("evaluates nested fields before creating the parents of a dotted path", () => {
    const pipeline = [{ $addFields: { "a.b.c": { d: { $type: "$a.b" } } } }];
    expect(aggregate([{ _id: 1, a: {} }], pipeline)).toEqual([
      { _id: 1, a: { b: { c: { d: "missing" } } } }
    ]);
  });

  it("does not modify Object.prototype", () => {
    const expr = JSON.parse('{"a":{"__proto__":{"polluted":true}}}') as {
      a: object;
    };
    aggregate([{ _id: 1, a: { x: 1 } }], [{ $addFields: expr }]);
    expect("polluted" in {}).toBe(false);
  });
});
