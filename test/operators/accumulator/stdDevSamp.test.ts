import { runTest, testPath } from "../../support";

runTest(testPath(import.meta.url), {
  $stdDevSamp: [
    [[], null],
    [["a", null], null],
    [[3], null],
    [[1, 3, 5, "a"], 2]
  ]
});
