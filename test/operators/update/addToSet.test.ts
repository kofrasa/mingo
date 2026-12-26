import { describe, expect, it } from "vitest";

import { $addToSet } from "../../../src/operators/update";
import { AnyObject } from "../../../src/types";

describe("operators/update/addToSet", () => {
  it("Add value to undefined array", () => {
    const state = { _id: 1 };
    $addToSet({ set: 1 })(state);
    expect(state).toEqual({ _id: 1, set: [1] });
  });

  it("Cannot add to non-array field", () => {
    const state = { _id: 1, name: "Tom" };
    $addToSet({ name: 1 })(state);
    expect(state).toEqual({ _id: 1, name: "Tom" });
  });

  it("Value to Add is An Array", () => {
    const state = { _id: 1, letters: ["a", "b"] };
    $addToSet({ letters: ["c", "d"] })(state);
    expect(state).toEqual({ _id: 1, letters: ["a", "b", ["c", "d"]] });
  });

  it("Value to Add is a Document", () => {
    const state = {
      _id: 1,
      item: "polarizing_filter",
      tags: ["electronics", "camera"]
    };
    expect($addToSet({ tags: "accessories" })(state)).toEqual(["tags"]);
    expect($addToSet({ tags: "camera" })(state)).toEqual([]);
    expect(state).toEqual({
      _id: 1,
      item: "polarizing_filter",
      tags: ["electronics", "camera", "accessories"]
    });
  });

  it("Add with $each Modifier", () => {
    const state = { _id: 2, item: "cable", tags: ["electronics", "supplies"] };
    $addToSet({ tags: { $each: ["camera", "electronics", "accessories"] } })(
      state
    );
    expect(state).toEqual({
      _id: 2,
      item: "cable",
      tags: ["electronics", "supplies", "camera", "accessories"]
    });
  });

  it("Keeps duplicates that are already in the array", () => {
    const state = { _id: 1, nums: [1, 1, 2], docs: [{ x: 1 }, { x: 1 }] };
    expect($addToSet({ nums: 3 })(state)).toEqual(["nums"]);
    expect($addToSet({ docs: { x: 2 } })(state)).toEqual(["docs"]);
    expect(state).toEqual({
      _id: 1,
      nums: [1, 1, 2, 3],
      docs: [{ x: 1 }, { x: 1 }, { x: 2 }]
    });

    // nothing to add
    expect($addToSet({ nums: 1 })(state)).toEqual([]);
    expect($addToSet({ nums: { $each: [] } })(state)).toEqual([]);
    expect($addToSet({ docs: { x: 1 } })(state)).toEqual([]);
    expect(state.nums).toEqual([1, 1, 2, 3]);
    expect(state.docs).toEqual([{ x: 1 }, { x: 1 }, { x: 2 }]);
  });

  it("Adds repeated values in $each once", () => {
    const state: AnyObject = { _id: 1, nums: [1, 1] };
    $addToSet({ nums: { $each: [2, 1, 2, 3] } })(state);
    expect(state.nums).toEqual([1, 1, 2, 3]);

    // missing field
    $addToSet({ other: { $each: [{ x: 1 }, 2, { x: 1 }, 2] } })(state);
    expect(state.other).toEqual([{ x: 1 }, 2]);
    expect($addToSet({ empty: { $each: [] } })(state)).toEqual(["empty"]);
    expect(state.empty).toEqual([]);
  });
});
