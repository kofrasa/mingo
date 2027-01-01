import * as samples from "../../support";

samples.runTestPipeline("operators/pipeline/sample", [
  {
    message: "can $sample pipeline input",
    input: [
      { _id: 1, name: "dave123", q1: true, q2: true },
      { _id: 2, name: "dave2", q1: false, q2: false },
      { _id: 3, name: "ahn", q1: true, q2: true },
      { _id: 4, name: "li", q1: true, q2: false },
      { _id: 5, name: "annT", q1: false, q2: true },
      { _id: 6, name: "li", q1: true, q2: true },
      { _id: 7, name: "ty", q1: false, q2: true }
    ],
    pipeline: [{ $sample: { size: 3 } }, { $count: "size" }],
    expected: [{ size: 3 }]
  },
  {
    message: "returns each document once when the size is the input size",
    input: [{ _id: 1 }, { _id: 2 }, { _id: 3 }, { _id: 4 }, { _id: 5 }],
    pipeline: [{ $sample: { size: 5 } }, { $sort: { _id: 1 } }],
    expected: [{ _id: 1 }, { _id: 2 }, { _id: 3 }, { _id: 4 }, { _id: 5 }]
  },
  {
    message: "returns all documents when the size is larger than the input",
    input: [{ _id: 1 }, { _id: 2 }, { _id: 3 }],
    pipeline: [{ $sample: { size: 10 } }, { $sort: { _id: 1 } }],
    expected: [{ _id: 1 }, { _id: 2 }, { _id: 3 }]
  },
  {
    message: "returns nothing for an empty input",
    input: [],
    pipeline: [{ $sample: { size: 3 } }],
    expected: []
  }
]);
