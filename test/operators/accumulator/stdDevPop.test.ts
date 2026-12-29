import { runTest, testPath } from "../../support";

runTest(testPath(import.meta.url), {
  $stdDevPop: [
    [[], null],
    [["a", null], null],
    [[3], 0],
    [[1, 5, "a"], 2]
  ]
});
