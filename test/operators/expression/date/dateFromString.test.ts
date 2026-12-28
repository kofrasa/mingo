import { runTest, testPath } from "../../../support";

runTest(testPath(import.meta.url), {
  $dateFromString: [
    [
      { dateString: "20240229", format: "%Y%m%d" },
      new Date("2024-02-29T00:00:00Z")
    ],
    [
      { dateString: "2024-0229T143506", format: "%Y-%m%dT%H%M%S" },
      new Date("2024-02-29T14:35:06Z")
    ],
    [
      { dateString: "202400110", format: "%Y0%m%d" },
      new Date("2024-01-10T00:00:00Z")
    ],
    [{ dateString: null, onNull: "NULL" }, "NULL"],
    [{ dateString: "Mon Jul, 2018", onError: "ERROR" }, "ERROR"],
    [
      { dateString: "2017-02-08T12:10:40.787" },
      new Date("2017-02-08T12:10:40.787Z")
    ],
    [
      { dateString: "2017-02-08T12:10:40.787Z" },
      new Date("2017-02-08T12:10:40.787Z")
    ],
    [
      { dateString: "2017-02-08T12:10:40Z" },
      new Date("2017-02-08T12:10:40.000Z")
    ],
    [{ dateString: "2017-02-08A" }, new Date("2017-02-07T23:00:00Z")],
    [{ dateString: "2017-02-08B" }, new Date("2017-02-07T22:00:00Z")],
    [{ dateString: "2017-02-08N" }, new Date("2017-02-08T01:00:00Z")],
    [{ dateString: "2017-02-08Y" }, new Date("2017-02-08T12:00:00Z")],
    [
      { dateString: "2017-02-08T12:10:40.787", timezone: "-0500" },
      new Date("2017-02-08T17:10:40.787Z")
    ],
    // the offset is the one of the date, not of today
    [
      { dateString: "2024-01-15T12:00:00", timezone: "America/New_York" },
      new Date("2024-01-15T17:00:00Z")
    ],
    [
      { dateString: "2024-07-15T12:00:00", timezone: "America/New_York" },
      new Date("2024-07-15T16:00:00Z")
    ],
    // the second time when a DST change repeats it
    [
      { dateString: "2024-11-03T01:30:00", timezone: "America/New_York" },
      new Date("2024-11-03T06:30:00Z")
    ],
    [{ dateString: "2017-02-08" }, new Date("2017-02-08T00:00:00Z")],
    [
      {
        dateString: "06-15-2018",
        format: "%m-%d-%Y"
      },
      new Date("2018-06-15T00:00:00Z")
    ],
    [
      {
        dateString: "15-06-2018",
        format: "%d-%m-%Y"
      },
      new Date("2018-06-15T00:00:00Z")
    ],
    [
      {
        dateString: "2017-02-09T03:35:02.055",
        timezone: "-0500"
      },
      new Date("2017-02-09T08:35:02.055Z")
    ],
    [
      {
        dateString: "10 June 2025",
        format: "%d %B %Y"
      },
      new Date("2025-06-10T00:00:00Z")
    ],
    [
      {
        dateString: "18 Apr 2025",
        format: "%d %b %Y"
      },
      new Date("2025-04-18T00:00:00Z")
    ]
  ]
});
