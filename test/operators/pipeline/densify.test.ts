import { describe, expect, it } from "vitest";

import { aggregate } from "../../../src";
import { AnyObject } from "../../../src/types";
import { testPath } from "../../support";

const exampleData = [
  {
    altitude: 600,
    variety: "Arabica Typica",
    score: 68.3
  },
  {
    altitude: 750,
    variety: "Arabica Typica",
    score: 69.5
  },
  {
    altitude: 950,
    variety: "Arabica Typica",
    score: 70.5
  },
  {
    altitude: 1250,
    variety: "Gesha",
    score: 88.15
  },
  {
    altitude: 1700,
    variety: "Gesha",
    score: 95.5,
    price: 1029
  }
];

describe(testPath(import.meta.url), () => {
  it("passes: Densify Time Series Data", () => {
    const res = aggregate(
      [
        {
          metadata: { sensorId: 5578, type: "temperature" },
          timestamp: new Date("2021-05-18T00:00:00.000Z"),
          temp: 12
        },
        {
          metadata: { sensorId: 5578, type: "temperature" },
          timestamp: new Date("2021-05-18T04:00:00.000Z"),
          temp: 11
        },
        {
          metadata: { sensorId: 5578, type: "temperature" },
          timestamp: new Date("2021-05-18T08:00:00.000Z"),
          temp: 11
        },
        {
          metadata: { sensorId: 5578, type: "temperature" },
          timestamp: new Date("2021-05-18T12:00:00.000Z"),
          temp: 12
        }
      ],
      [
        {
          $densify: {
            field: "timestamp",
            range: {
              step: 1,
              unit: "hour",
              bounds: [
                new Date("2021-05-18T00:00:00.000Z"),
                new Date("2021-05-18T08:00:00.000Z")
              ]
            }
          }
        }
      ]
    );

    expect(res).toEqual([
      {
        metadata: { sensorId: 5578, type: "temperature" },
        timestamp: new Date("2021-05-18T00:00:00.000Z"),
        temp: 12
      },
      { timestamp: new Date("2021-05-18T01:00:00.000Z") },
      { timestamp: new Date("2021-05-18T02:00:00.000Z") },
      { timestamp: new Date("2021-05-18T03:00:00.000Z") },
      {
        metadata: { sensorId: 5578, type: "temperature" },
        timestamp: new Date("2021-05-18T04:00:00.000Z"),
        temp: 11
      },
      { timestamp: new Date("2021-05-18T05:00:00.000Z") },
      { timestamp: new Date("2021-05-18T06:00:00.000Z") },
      { timestamp: new Date("2021-05-18T07:00:00.000Z") },
      {
        metadata: { sensorId: 5578, type: "temperature" },
        timestamp: new Date("2021-05-18T08:00:00.000Z"),
        temp: 11
      },
      {
        metadata: { sensorId: 5578, type: "temperature" },
        timestamp: new Date("2021-05-18T12:00:00.000Z"),
        temp: 12
      }
    ]);
  });

  it("passes: Densify the Full Range of Values", () => {
    const res = aggregate(exampleData, [
      {
        $densify: {
          field: "altitude",
          partitionByFields: ["variety"],
          range: {
            bounds: "full",
            step: 200
          }
        }
      }
    ]);

    expect(res).toEqual([
      {
        altitude: 600,
        variety: "Arabica Typica",
        score: 68.3
      },
      {
        altitude: 750,
        variety: "Arabica Typica",
        score: 69.5
      },
      { variety: "Arabica Typica", altitude: 800 },
      {
        altitude: 950,
        variety: "Arabica Typica",
        score: 70.5
      },
      { variety: "Gesha", altitude: 600 },
      { variety: "Gesha", altitude: 800 },
      { variety: "Gesha", altitude: 1000 },
      { variety: "Gesha", altitude: 1200 },
      {
        altitude: 1250,
        variety: "Gesha",
        score: 88.15
      },
      { variety: "Gesha", altitude: 1400 },
      { variety: "Gesha", altitude: 1600 },
      {
        altitude: 1700,
        variety: "Gesha",
        score: 95.5,
        price: 1029
      },
      { variety: "Arabica Typica", altitude: 1000 },
      { variety: "Arabica Typica", altitude: 1200 },
      { variety: "Arabica Typica", altitude: 1400 },
      { variety: "Arabica Typica", altitude: 1600 }
    ]);
  });

  it("passes: Densify Values within Each Partition", () => {
    const res = aggregate(exampleData, [
      {
        $densify: {
          field: "altitude",
          partitionByFields: ["variety"],
          range: {
            bounds: "partition",
            step: 200
          }
        }
      }
    ]);

    expect(res).toEqual([
      {
        altitude: 600,
        variety: "Arabica Typica",
        score: 68.3
      },
      {
        altitude: 750,
        variety: "Arabica Typica",
        score: 69.5
      },
      { variety: "Arabica Typica", altitude: 800 },
      {
        altitude: 950,
        variety: "Arabica Typica",
        score: 70.5
      },
      {
        altitude: 1250,
        variety: "Gesha",
        score: 88.15
      },
      { variety: "Gesha", altitude: 1450 },
      { variety: "Gesha", altitude: 1650 },
      {
        altitude: 1700,
        variety: "Gesha",
        score: 95.5,
        price: 1029
      }
    ]);
  });

  describe("Densify up to the upper bound", () => {
    const densify = (docs: AnyObject[], stage: AnyObject) =>
      aggregate(docs, [{ $densify: { field: "v", ...stage } }]);

    it("adds values after the last document", () => {
      const range = { step: 2, bounds: [0, 9] };
      expect(densify([{ v: 3 }, { v: 20 }, { v: -4 }], { range })).toEqual(
        [-4, 0, 2, 3, 4, 6, 8, 20].map(v => ({ v }))
      );
      expect(densify([{ v: 3 }, { v: 4 }], { range })).toEqual(
        [0, 2, 3, 4, 6, 8].map(v => ({ v }))
      );
    });

    it("adds the whole range when no document has a value", () => {
      const range = { step: 1, bounds: [0, 3] };
      expect(densify([], { range })).toEqual([{ v: 0 }, { v: 1 }, { v: 2 }]);
      expect(densify([{ v: null }], { range })).toEqual([
        { v: null },
        { v: 0 },
        { v: 1 },
        { v: 2 }
      ]);
      expect(densify([], { range, partitionByFields: ["p"] })).toEqual([]);
    });

    it("adds values after the last document of each partition", () => {
      const docs = [
        { v: 3, p: "a" },
        { v: 4, p: "b" },
        { v: 5, p: "a" }
      ];
      const range = { step: 1, bounds: [3, 7] };
      const res = densify(docs, { range, partitionByFields: ["p"] });
      for (const p of ["a", "b"]) {
        expect(res.filter(o => o.p === p).map(o => o.v)).toEqual([3, 4, 5, 6]);
      }
      expect(res.length).toEqual(8);
    });

    it("adds dates", () => {
      const day = (n: number) => new Date(Date.UTC(2024, 0, n));
      const range = { step: 1, unit: "day", bounds: [day(1), day(5)] };
      expect(densify([{ v: day(2) }], { range })).toEqual(
        [1, 2, 3, 4].map(n => ({ v: day(n) }))
      );
    });
  });

  it("Densify Unpartitioned Input", () => {
    const res = aggregate(exampleData, [
      {
        $densify: {
          field: "altitude",
          range: {
            bounds: "full",
            step: 200
          }
        }
      }
    ]);

    expect(res).toEqual([
      { altitude: 600, variety: "Arabica Typica", score: 68.3 },
      { altitude: 750, variety: "Arabica Typica", score: 69.5 },
      { altitude: 800 },
      { altitude: 950, variety: "Arabica Typica", score: 70.5 },
      { altitude: 1000 },
      { altitude: 1200 },
      { altitude: 1250, variety: "Gesha", score: 88.15 },
      { altitude: 1400 },
      { altitude: 1600 },
      { altitude: 1700, variety: "Gesha", score: 95.5, price: 1029 }
    ]);
  });
});
