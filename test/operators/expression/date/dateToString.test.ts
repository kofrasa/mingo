import { afterEach, describe, expect, it } from "vitest";

import { evalExpr } from "../../../../src/core";
import { isDST } from "../../../../src/operators/expression/date/_internal";
import { DEFAULT_OPTS, runTest, testPath } from "../../../support";

const date = new Date("2014-01-01T08:15:39.736Z");

runTest(testPath(import.meta.url), {
  $dateToString: [
    [
      {
        date: new Date("2026-04-05T13:05:30.257Z")
      },
      "2026-04-05T13:05:30.257Z"
    ],

    [
      {
        date: null,
        onNull: "returnNull",
        format: "Hello"
      },
      "returnNull"
    ],

    [
      {
        date: new Date("2021-01-28T13:05:30.257Z"),
        format: "hello"
      },
      "hello"
    ],

    [
      {
        date: new Date("2021-01-28T13:05:30.257Z"),
        format: "%Y/%m/%d %H:%M:%S.%L%z isoDayOfWeek=%u isoWeek=%V"
      },
      "2021/01/28 13:05:30.257+0000 isoDayOfWeek=4 isoWeek=04"
    ],

    // edge case for weeks when first day of month is not a Sunday.
    [
      {
        date: new Date("2021-01-01T12:05:30.257Z"),
        format: "isoDayOfWeek=%u, week=%U, isoWeek=%V"
      },
      "isoDayOfWeek=5, week=00, isoWeek=53"
    ],

    // yearMonthDayUTC
    [{ format: "%Y-%m-%d", date }, "2014-01-01"],

    [{ format: "%G", date }, "2014"],

    // %G is the ISO week-numbering year of %V
    [
      { format: "%G-W%V-%u", date: new Date("2021-01-01T00:00:00Z") },
      "2020-W53-5"
    ],
    [
      { format: "%G-W%V-%u", date: new Date("2024-12-31T00:00:00Z") },
      "2025-W01-2"
    ],
    [{ format: "%U", date: new Date("2023-01-01T00:00:00Z") }, "01"],
    [{ format: "%U", date: new Date("2024-01-07T00:00:00Z") }, "01"],

    // timewithOffsetNY
    [
      {
        format: "%H:%M:%S:%L%z",
        date,
        timezone: "America/New_York"
      },
      isDST(date) ? "04:15:39:736-0400" : "03:15:39:736-0500"
    ],

    // timewithOffset430
    [
      { format: "%H:%M:%S:%L%z", date, timezone: "+04:30" },
      "12:45:39:736+0430"
    ],

    // minutesOffsetNY
    [
      { format: "%Z", date, timezone: "America/New_York" },
      isDST(date) ? "-240" : "-300"
    ],

    // minutesOffset430
    [{ format: "%Z", date, timezone: "+04:30" }, "270"],

    // abbreviated_month
    [{ format: "%b", date, timezone: "+04:30" }, "Jan"],

    // full_month
    [{ format: "%B", date, timezone: "+04:30" }, "January"],

    // day_of_year
    [{ format: "%j", date }, "001"],
    [{ format: "%j", date: new Date("2023-02-08T12:00:00Z") }, "039"],

    // day of week (1-7) - wednesday (4)
    [{ format: "%w", date }, "4"],
    [{ format: "%w", date: new Date("2023-02-05T12:00:00Z") }, "1"],
    [{ format: "%w", date: new Date("2023-02-11T12:00:00Z") }, "7"],

    // percent literal
    [{ format: "%d%%", date: new Date("2023-02-08T12:00:00Z") }, "08%"],
    [{ format: "%%d %d", date: new Date("2023-02-08T12:00:00Z") }, "%d 08"],

    // no specifiers
    [{ format: "text", date }, "text"]
  ]
});

describe("$dateToString month names", () => {
  const { env } = (
    globalThis as unknown as { process: { env: Record<string, string> } }
  ).process;
  const hostTimezone = env.TZ;

  afterEach(() => {
    if (hostTimezone === undefined) delete env.TZ;
    else env.TZ = hostTimezone;
  });

  it.each(["UTC", "Asia/Seoul", "America/New_York"])(
    "do not depend on the timezone of the host (%s)",
    timezone => {
      env.TZ = timezone;

      const format = (date: string, format: string, timezone?: string) =>
        evalExpr(
          {},
          { $dateToString: { date: new Date(date), format, timezone } },
          DEFAULT_OPTS
        );

      expect(format("2024-01-31T20:00:00Z", "%d %b %Y")).toEqual("31 Jan 2024");
      expect(format("2024-02-01T00:00:00Z", "%d %B %Y")).toEqual(
        "01 February 2024"
      );
      // 19:00 on the last day, and 05:00 on the first day of the next month
      expect(
        format("2024-01-31T10:00:00Z", "%d %b %H:%M", "Asia/Seoul")
      ).toEqual("31 Jan 19:00");
      expect(
        format("2024-01-31T20:00:00Z", "%d %b %H:%M", "Asia/Seoul")
      ).toEqual("01 Feb 05:00");
    }
  );
});
