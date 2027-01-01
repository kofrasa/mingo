import { describe, expect, it } from "vitest";

import { aggregate } from "../../../../src";
import { testPath } from "../../../support";

describe(testPath(import.meta.url), () => {
  const docs = [{ _id: 1, date: new Date("2024-01-01T10:20:30.400Z") }];

  it.each([
    "$dayOfMonth",
    "$dayOfWeek",
    "$dayOfYear",
    "$hour",
    "$isoDayOfWeek",
    "$isoWeek",
    "$isoWeekYear",
    "$millisecond",
    "$minute",
    "$month",
    "$second",
    "$week",
    "$year"
  ])("%s returns null for a null or missing date", op => {
    const [result] = aggregate(docs, [
      {
        $project: {
          _id: 0,
          nullDate: { [op]: null },
          missingDate: { [op]: "$missing" },
          nullField: { [op]: { date: null } },
          missingField: { [op]: { date: "$missing", timezone: "+01:00" } },
          nullTimezone: { [op]: { date: "$date", timezone: null } }
        }
      }
    ]);
    expect(result).toStrictEqual({
      nullDate: null,
      missingDate: null,
      nullField: null,
      missingField: null,
      nullTimezone: null
    });
  });

  it("still fails for a value that is not a date", () => {
    expect(() =>
      aggregate(docs, [{ $project: { year: { $year: "text" } } }])
    ).toThrow("cannot convert");
  });
});
