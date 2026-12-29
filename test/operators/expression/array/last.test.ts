import * as support from "../../../support";

support.runTest(support.testPath(import.meta.url), {
  $last: [
    [[1, 2, 3], 3],
    [[[]], []],
    [[null], null],
    [[], null],
    [null, null],
    [undefined, null],
    [5, Error()],
    // unwrapped string expression
    ["$a", 3, { obj: { a: [1, 2, 3] } }],
    // wrapped string expression
    [["$a"], 3, { obj: { a: [1, 2, 3] } }],
    // unwrapped non-string expression.
    [
      { $last: { $concatArrays: ["$a", "$b"] } },
      5,
      { obj: { a: [1], b: [5] } }
    ],
    // wrapped non-string expression.
    [
      { $last: [{ $concatArrays: ["$a", "$b"] }] },
      5,
      { obj: { a: [1], b: [5] } }
    ]
  ]
});
