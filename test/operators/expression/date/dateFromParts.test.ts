import { runTest, testPath } from "../../../support";

/**
 * A test fixture of inputs and output.
 * @param d The date string of the result to be produced.
 * @param parts The parts in order; year, month, day
 * @returns
 */
const fixture = (d: string, ...parts: number[]) => [
  {
    year: parts[0],
    month: parts[1],
    day: parts[2],
    hour: parts[3],
    minute: parts[4],
    second: parts[5]
  },
  new Date(d)
];

const fixtureWithTz = (d: string, tz: string, ...parts: number[]) => {
  const data = fixture(d, ...parts);
  data[0]["timezone"] = tz;
  return data;
};

runTest(testPath(import.meta.url), {
  $dateFromParts: [
    // exampels
    fixture("2022-01-31T00:00:00Z", 2022, 2, 0),
    fixture("2022-01-30T00:00:00Z", 2022, 1, 30),
    fixture("2022-02-28T00:00:00Z", 2022, 3, 0),
    fixture("2021-12-01T00:00:00Z", 2022, 0, 1),
    fixture("2021-12-31T00:00:00Z", 2022, 1, 0),
    fixture("2016-02-29T00:00:00Z", 2016, 2, 29), // leap year
    fixture("2017-03-02T00:00:00Z", 2017, 2, 30), // carry into next month
    [{ year: 2017 }, new Date("2017-01-01T00:00:00Z")], // month and day default to 1
    [{ year: 2017, month: 3 }, new Date("2017-03-01T00:00:00Z")],
    // ISO week dates. 2009-W01-1 is 2008-12-29 and 2009-W53-7 is 2010-01-03.
    [{ isoWeekYear: 2009 }, new Date("2008-12-29T00:00:00Z")],
    [
      { isoWeekYear: 2009, isoWeek: 53, isoDayOfWeek: 7 },
      new Date("2010-01-03T00:00:00Z")
    ],
    // MongoDB examples
    fixture("2017-02-08T12:00:00Z", 2017, 2, 8, 12),
    fixture("2018-02-01T12:00:00Z", 2017, 14, 1, 12),
    fixture("2017-01-31T12:00:00Z", 2017, 2, 0, 12),
    fixtureWithTz("2017-01-01T04:46:12Z", "-0500", 2016, 12, 31, 23, 46, 12),
    // the offset is the one of the date, not of today
    fixtureWithTz("2024-01-15T17:00:00Z", "America/New_York", 2024, 1, 15, 12),
    fixtureWithTz("2024-07-15T16:00:00Z", "America/New_York", 2024, 7, 15, 12),
    // the second time when a DST change repeats it
    fixtureWithTz(
      "2024-11-03T06:30:00Z",
      "America/New_York",
      2024,
      11,
      3,
      1,
      30
    ),
    fixtureWithTz("2024-10-27T01:30:00Z", "Europe/Berlin", 2024, 10, 27, 2, 30),
    [
      { isoWeekYear: 2017, isoWeek: 6, isoDayOfWeek: 3, hour: 12 },
      new Date("2017-02-08T12:00:00Z")
    ],
    // MongoDB server tests (jstests/aggregation/expressions/date_from_parts.js)
    [{ year: 1 }, new Date("0001-01-01T00:00:00Z")],
    [{ year: 2017, month: -1 }, new Date("2016-11-01T00:00:00Z")],
    [{ year: 2017, month: 13 }, new Date("2018-01-01T00:00:00Z")],
    [{ year: 2017, day: -1 }, new Date("2016-12-30T00:00:00Z")],
    [{ year: 2017, day: 61 }, new Date("2017-03-02T00:00:00Z")],
    [{ year: 2017, hour: 25 }, new Date("2017-01-02T01:00:00Z")],
    [{ year: 2017, minute: -1 }, new Date("2016-12-31T23:59:00Z")],
    [{ year: 2017, second: 61 }, new Date("2017-01-01T00:01:01Z")],
    [
      { year: 1970, millisecond: 1502095918551 },
      new Date("2017-08-07T08:51:58.551Z")
    ],
    [
      { year: 2017, minute: 6, second: 19, millisecond: 15 },
      new Date("2017-01-01T00:06:19.015Z")
    ],
    [
      { isoWeekYear: 2017, isoWeek: 6, isoDayOfWeek: 4 },
      new Date("2017-02-09T00:00:00Z")
    ],
    [
      {
        isoWeekYear: 2017,
        isoWeek: 25,
        isoDayOfWeek: 1,
        hour: 15,
        minute: 1,
        second: 51,
        millisecond: 551,
        timezone: "-0320"
      },
      new Date("2017-06-19T18:21:51.551Z")
    ],
    [
      {
        year: 2017,
        month: 6,
        day: 19,
        hour: 15,
        minute: 1,
        second: 51,
        millisecond: 551,
        timezone: "-0320"
      },
      new Date("2017-06-19T18:21:51.551Z")
    ]
  ]
});
