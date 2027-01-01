import { describe, expect, it } from "vitest";

import { find } from "../../../src";
import { testPath } from "../../support";

describe(testPath(import.meta.url), () => {
  const docs = [
    { _id: 1, a: 54, binaryValueofA: "00110110" },
    { _id: 2, a: 20, binaryValueofA: "00010100" },
    { _id: 3, a: 20.0, binaryValueofA: "00010100" },
    { _id: 4, a: 102, binaryValueofA: "01100110" }
  ];

  describe("matches only integers, up to 64 bits", () => {
    const values = [
      { _id: 1 },
      { _id: 2, a: "x" },
      { _id: 3, a: null },
      { _id: 4, a: 2 ** 35 },
      { _id: 5, a: 8 },
      { _id: 6, a: -1 },
      { _id: 7, a: [2, 1] },
      { _id: 8, a: 2.5 },
      { _id: 9, a: true }
    ];

    it.each([
      [{ $bitsAllClear: 1 }, [4, 5, 7]],
      [{ $bitsAllClear: [40] }, [4, 5, 7]],
      [{ $bitsAnyClear: 1 }, [4, 5, 7]],
      [{ $bitsAllSet: [35] }, [4, 6]],
      [{ $bitsAllSet: [] }, [4, 5, 6, 7]],
      [{ $bitsAnySet: [31] }, [6]],
      [{ $bitsAnySet: 1 }, [6, 7]]
    ])("%j", (criteria, expected) => {
      const result = find<{ _id: number }>(values, { a: criteria }).all();
      expect(result.map(o => o._id)).toEqual(expected);
    });
  });

  // $bitsAllClear
  it("can match with $bitsAllClear", () => {
    for (const mask of [[1, 5], 35]) {
      const result = find(docs, { a: { $bitsAllClear: mask } }).all();
      expect(result).toEqual([
        { _id: 2, a: 20, binaryValueofA: "00010100" },
        { _id: 3, a: 20, binaryValueofA: "00010100" }
      ]);
    }
  });

  // $bitsAllSet
  it("can match with $bitsAllSet", () => {
    let result = find(docs, { a: { $bitsAllSet: [1, 5] } }).all();
    expect(result).toEqual([
      { _id: 1, a: 54, binaryValueofA: "00110110" },
      { _id: 4, a: 102, binaryValueofA: "01100110" }
    ]);

    result = find(docs, { a: { $bitsAllSet: 50 } }).all();
    expect(result).toEqual([{ _id: 1, a: 54, binaryValueofA: "00110110" }]);
  });

  // $bitsAnyClear
  it("can match with $bitsAnyClear", () => {
    let result = find(docs, { a: { $bitsAnyClear: [1, 5] } }).all();
    expect(result).toEqual([
      { _id: 2, a: 20, binaryValueofA: "00010100" },
      { _id: 3, a: 20, binaryValueofA: "00010100" }
    ]);

    result = find(docs, { a: { $bitsAnyClear: 35 } }).all();
    expect(result).toEqual([
      { _id: 1, a: 54, binaryValueofA: "00110110" },
      { _id: 2, a: 20, binaryValueofA: "00010100" },
      { _id: 3, a: 20, binaryValueofA: "00010100" },
      { _id: 4, a: 102, binaryValueofA: "01100110" }
    ]);
  });

  // $bitsAnySet
  it("can match with $bitsAnyClear", () => {
    let result = find(docs, { a: { $bitsAnySet: [1, 5] } }).all();
    expect(result).toEqual([
      { _id: 1, a: 54, binaryValueofA: "00110110" },
      { _id: 4, a: 102, binaryValueofA: "01100110" }
    ]);

    result = find(docs, { a: { $bitsAnySet: 35 } }).all();
    expect(result).toEqual([
      { _id: 1, a: 54, binaryValueofA: "00110110" },
      { _id: 4, a: 102, binaryValueofA: "01100110" }
    ]);
  });
});
