import { runTest, testPath } from "../../../support";

runTest(testPath(import.meta.url), {
  $first: [
    [[1, 2, 3], 1],
    [[[]], []], // single nested array argument. MongoDB uses the outer array as the argument.
    [[null], null],
    [[], null], // null in MongoDB. we keep undefined to disambiguate from null values.
    [null, null],
    [undefined, null],
    [5, Error()],
    [5, null, { failOnError: false }],
    // unwrapped string expression
    ["$a", 1, { obj: { a: [1, 2, 3] } }],
    // wrapped string expression
    [["$a"], 1, { obj: { a: [1, 2, 3] } }],
    // unwrapped non-string expression.
    [
      { $first: { $concatArrays: ["$a", "$b"] } },
      1,
      { obj: { a: [1], b: [5] } }
    ],
    // wrapped non-string expression.
    [
      { $first: [{ $concatArrays: ["$a", "$b"] }] },
      1,
      { obj: { a: [1], b: [5] } }
    ]
  ]
});
