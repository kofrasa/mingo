import { describe, expect, it } from "vitest";

import { $push } from "../../../src/operators/update";
import { AnyObject } from "../../../src/types";

describe("operators/update/push", () => {
  it("Cannot push onto invalid field", () => {
    const state = { _id: 1, scores: "100" };
    expect($push({ scores: 89 })(state)).toEqual([]);
    expect(state).toEqual({ _id: 1, scores: "100" });
  });

  it("Append a Value to an Array", () => {
    const state = { _id: 1, scores: [44, 78, 38, 80] };
    $push({ scores: 89 })(state);
    expect(state).toEqual({ _id: 1, scores: [44, 78, 38, 80, 89] });
  });

  it("Append a Value to Arrays in Multiple Sub-Documents", () => {
    const state = {
      _id: 1,
      allScores: [
        { _id: 2, scores: [45, 78, 38, 80, 89] },
        { _id: 3, scores: [46, 78, 38, 80, 89] },
        { _id: 4, scores: [47, 78, 38, 80, 89] }
      ]
    };
    $push({ "allScores.scores": 95 })(state);
    expect(state).toEqual({
      _id: 1,
      allScores: [
        { _id: 2, scores: [45, 78, 38, 80, 89, 95] },
        { _id: 3, scores: [46, 78, 38, 80, 89, 95] },
        { _id: 4, scores: [47, 78, 38, 80, 89, 95] }
      ]
    });
  });

  it("Use $push Operator with Multiple Modifiers", () => {
    const state = {
      _id: 5,
      quizzes: [
        { wk: 1, score: 10 },
        { wk: 2, score: 8 },
        { wk: 3, score: 5 },
        { wk: 4, score: 6 }
      ]
    };
    $push({
      quizzes: {
        $each: [
          { wk: 5, score: 8 },
          { wk: 6, score: 7 },
          { wk: 7, score: 6 }
        ],
        $sort: { score: -1 },
        $slice: 3
      }
    })(state);
    expect(state).toEqual({
      _id: 5,
      quizzes: [
        { wk: 1, score: 10 },
        { wk: 2, score: 8 },
        { wk: 5, score: 8 }
      ]
    });
  });

  it("should build object graph if missing", () => {
    const state = {
      _id: "1",
      name: "Celsoppe"
    };

    $push({
      "attributes.scores.bar": {
        a: 1
      }
    })(state);
    expect(state).toEqual({
      _id: "1",
      attributes: {
        scores: {
          bar: [
            {
              a: 1
            }
          ]
        }
      },
      name: "Celsoppe"
    });
  });

  describe("$slice modifier", () => {
    it("Slice from the End of the Array", () => {
      const state = { _id: 1, scores: [40, 50, 60] };
      $push({ scores: { $each: [80, 78, 86], $slice: -5 } }, [])(state);
      expect(state).toEqual({ _id: 1, scores: [50, 60, 80, 78, 86] });
    });

    it("Slice from the Front of the Array", () => {
      const state = { _id: 2, scores: [89, 90] };
      $push({ scores: { $each: [100, 20], $slice: 3 } }, [])(state);
      expect(state).toEqual({ _id: 2, scores: [89, 90, 100] });
    });

    it("Update Array Using Slice Only", () => {
      const state = { _id: 3, scores: [89, 70, 100, 20] };
      $push({ scores: { $each: [], $slice: -3 } }, [])(state);
      expect(state).toEqual({ _id: 3, scores: [70, 100, 20] });
    });
  });

  describe("$position modifier", () => {
    it("Add Elements at the Start of the Array", () => {
      const state = { _id: 1, scores: [100] };
      $push({ scores: { $each: [50, 60, 70], $position: 0 } }, [])(state);
      expect(state).toEqual({ _id: 1, scores: [50, 60, 70, 100] });
    });

    it("Add Elements to the Middle of the Array", () => {
      const state = { _id: 2, scores: [50, 60, 70, 100] };
      // now push to middle
      $push({ scores: { $each: [20, 30], $position: 2 } }, [])(state);
      expect(state).toEqual({ _id: 2, scores: [50, 60, 20, 30, 70, 100] });
    });

    it("Use a Negative Index to Add Elements to the Array", () => {
      const state = { _id: 3, scores: [50, 60, 20, 30, 70, 100] };
      $push({ scores: { $each: [90, 80], $position: -2 } }, [])(state);
      expect(state).toEqual({
        _id: 3,
        scores: [50, 60, 20, 30, 90, 80, 70, 100]
      });
    });
  });

  describe("$sort modifier", () => {
    it("Sort Array of Documents by a Field in the Documents", () => {
      const state = {
        _id: 1,
        quizzes: [
          { id: 1, score: 6 },
          { id: 2, score: 9 }
        ]
      };

      $push(
        {
          quizzes: {
            $each: [
              { id: 3, score: 8 },
              { id: 4, score: 7 },
              { id: 5, score: 6 }
            ],
            $sort: { score: 1 }
          }
        },
        []
      )(state);

      expect(state).toEqual({
        _id: 1,
        quizzes: [
          { id: 1, score: 6 },
          { id: 5, score: 6 },
          { id: 4, score: 7 },
          { id: 3, score: 8 },
          { id: 2, score: 9 }
        ]
      });
    });

    it("Sort Array Elements That Are Not Documents", () => {
      const state = { _id: 2, tests: [89, 70, 89, 50] };
      $push({ tests: { $each: [40, 60], $sort: 1 } }, [])(state);
      expect(state.tests).toEqual([40, 50, 60, 70, 89, 89]);
    });

    it("Update Array Using Sort Only", () => {
      const state = { _id: 3, tests: [89, 70, 100, 20] };
      expect($push({ tests: { $each: [], $sort: -1 } }, [])(state)).toEqual([
        "tests"
      ]);
      expect(state).toEqual({ _id: 3, tests: [100, 89, 70, 20] });
    });

    it("Sort Array of Documents by Several Fields", () => {
      const state = {
        items: [
          { a: 1, b: 1 },
          { a: 1, b: 2 }
        ]
      };
      $push(
        { items: { $each: [{ a: 0, b: 5 }], $sort: { a: 1, b: -1 } } },
        []
      )(state);
      expect(state.items).toEqual([
        { a: 0, b: 5 },
        { a: 1, b: 2 },
        { a: 1, b: 1 }
      ]);
    });
  });

  describe("modifiers on a missing field", () => {
    it.each([
      [{ $each: [3, 1, 2], $sort: 1 }, [1, 2, 3]],
      [{ $each: [3, 1, 2], $slice: 2 }, [3, 1]],
      [{ $each: [3, 1, 2], $slice: -1 }, [2]],
      [{ $each: [3, 1, 2], $slice: 0 }, []],
      [{ $each: [3, 1, 2], $sort: 1, $slice: 2 }, [1, 2]],
      [{ $each: [] }, []]
    ])("%j", (spec, expected) => {
      const state: AnyObject = {};
      expect($push({ scores: spec }, [])(state)).toEqual(["scores"]);
      expect(state).toEqual({ scores: expected });
    });
  });
});
