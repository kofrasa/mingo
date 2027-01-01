import { describe, expect, it } from "vitest";

import { aggregate } from "../../../../src";
import { runTest, testPath } from "../../../support";

runTest(testPath(import.meta.url), {
  $reduce: [
    [{ input: null, initialValue: null, in: null }, null],
    [
      { input: "invalid", initialValue: null, in: null },
      Error("resolve to array")
    ],
    [
      {
        input: ["a", "b", "c"],
        initialValue: "",
        in: { $concat: ["$$value", "$$this"] }
      },
      "abc"
    ],
    [
      {
        input: [1, 2, 3, 4],
        initialValue: { sum: 5, product: 2 },
        in: {
          sum: { $add: ["$$value.sum", "$$this"] },
          product: { $multiply: ["$$value.product", "$$this"] }
        }
      },
      { sum: 15, product: 48 }
    ],
    [
      {
        input: [
          [3, 4],
          [5, 6]
        ],
        initialValue: [1, 2],
        in: { $concatArrays: ["$$value", "$$this"] }
      },
      [1, 2, 3, 4, 5, 6]
    ],
    // "$$this" is the item of the inner array
    [
      {
        input: [[1, 2], [3]],
        initialValue: [],
        in: {
          $concatArrays: [
            "$$value",
            [
              {
                $reduce: {
                  input: "$$this",
                  initialValue: 0,
                  in: { $add: ["$$value", "$$this"] }
                }
              }
            ],
            ["$$this"]
          ]
        }
      },
      [3, [1, 2], 3, [3]]
    ]
  ],
  $map: [
    [
      {
        input: [
          [1, 2],
          [3, 4]
        ],
        in: {
          sum: {
            $reduce: {
              input: "$$this",
              initialValue: 0,
              in: { $add: ["$$value", "$$this"] }
            }
          },
          items: "$$this"
        }
      },
      [
        { sum: 3, items: [1, 2] },
        { sum: 7, items: [3, 4] }
      ]
    ]
  ],
  $filter: [
    [
      {
        input: [
          [1, 2],
          [3, 4]
        ],
        cond: {
          $gt: [
            {
              $reduce: {
                input: "$$this",
                initialValue: 0,
                in: { $add: ["$$value", "$$this"] }
              }
            },
            4
          ]
        }
      },
      [[3, 4]]
    ]
  ]
});

describe(`${testPath(import.meta.url)}: More tests`, () => {
  it("should resolve fields with both variables and current object", () => {
    const result = aggregate(
      [
        {
          skills: {
            data: [
              {
                name: "Respiratory Therapst",
                categories: {
                  data: [
                    {
                      name: "Healthcare"
                    }
                  ]
                }
              },
              {
                name: "Phlebotomy",
                categories: {
                  data: [
                    {
                      name: "Skills (N-R) - DNU for Postings"
                    },
                    {
                      name: "Healthcare"
                    }
                  ]
                }
              }
            ]
          },
          location: "abcd"
        }
      ],
      [
        {
          $project: {
            specialties: {
              $reduce: {
                input: "$skills.data",
                initialValue: [],
                in: {
                  $concatArrays: [
                    "$$value",
                    {
                      $map: {
                        input: "$$this.categories.data",
                        as: "category",
                        in: {
                          skill: "$$this.name",
                          category: "$$category.name"
                        }
                      }
                    }
                  ]
                }
              }
            },
            location: "$location"
          }
        }
      ]
    );

    expect(result).toEqual([
      {
        specialties: [
          {
            skill: "Respiratory Therapst",
            category: "Healthcare"
          },
          {
            skill: "Phlebotomy",
            category: "Skills (N-R) - DNU for Postings"
          },
          {
            skill: "Phlebotomy",
            category: "Healthcare"
          }
        ],
        location: "abcd"
      }
    ]);
  });
});
