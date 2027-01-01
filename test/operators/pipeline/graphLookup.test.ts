import { describe, expect, it } from "vitest";

import { aggregate, ProcessingMode } from "../../../src";
import type { AnyObject } from "../../../src/types";
import { DEFAULT_OPTS, testPath } from "../../support";

describe(testPath(import.meta.url), () => {
  const employees = [
    { _id: 1, name: "Dev" },
    { _id: 2, name: "Eliot", reportsTo: "Dev" },
    { _id: 3, name: "Ron", reportsTo: "Eliot" },
    { _id: 4, name: "Andrew", reportsTo: "Eliot" },
    { _id: 5, name: "Asya", reportsTo: "Ron" },
    { _id: 6, name: "Dan", reportsTo: "Andrew" }
  ];

  it("Within a Single Collection", () => {
    const result = aggregate(employees, [
      {
        $graphLookup: {
          from: employees,
          startWith: "$reportsTo",
          connectFromField: "reportsTo",
          connectToField: "name",
          as: "reportingHierarchy"
        }
      },
      {
        $addFields: {
          reportingHierarchy: {
            $sortArray: { input: "$reportingHierarchy", sortBy: { _id: -1 } }
          }
        }
      }
    ]);

    expect(result).toEqual([
      {
        _id: 1,
        name: "Dev",
        reportingHierarchy: []
      },
      {
        _id: 2,
        name: "Eliot",
        reportsTo: "Dev",
        reportingHierarchy: [{ _id: 1, name: "Dev" }]
      },
      {
        _id: 3,
        name: "Ron",
        reportsTo: "Eliot",
        reportingHierarchy: [
          { _id: 2, name: "Eliot", reportsTo: "Dev" },
          { _id: 1, name: "Dev" }
        ]
      },
      {
        _id: 4,
        name: "Andrew",
        reportsTo: "Eliot",
        reportingHierarchy: [
          { _id: 2, name: "Eliot", reportsTo: "Dev" },
          { _id: 1, name: "Dev" }
        ]
      },
      {
        _id: 5,
        name: "Asya",
        reportsTo: "Ron",
        reportingHierarchy: [
          { _id: 3, name: "Ron", reportsTo: "Eliot" },
          { _id: 2, name: "Eliot", reportsTo: "Dev" },
          { _id: 1, name: "Dev" }
        ]
      },
      {
        _id: 6,
        name: "Dan",
        reportsTo: "Andrew",
        reportingHierarchy: [
          { _id: 4, name: "Andrew", reportsTo: "Eliot" },
          { _id: 2, name: "Eliot", reportsTo: "Dev" },
          { _id: 1, name: "Dev" }
        ]
      }
    ]);
  });

  it("Across Multiple Collections", () => {
    const airports = [
      { _id: 0, airport: "JFK", connects: ["BOS", "ORD"] },
      { _id: 1, airport: "BOS", connects: ["JFK", "PWM"] },
      { _id: 2, airport: "ORD", connects: ["JFK"] },
      { _id: 3, airport: "PWM", connects: ["BOS", "LHR"] },
      { _id: 4, airport: "LHR", connects: ["PWM"] }
    ];

    const travelers = [
      { _id: 1, name: "Dev", nearestAirport: "JFK" },
      { _id: 2, name: "Eliot", nearestAirport: "JFK" },
      { _id: 3, name: "Jeff", nearestAirport: "BOS" }
    ];

    const result = aggregate(travelers, [
      {
        $graphLookup: {
          from: airports,
          startWith: "$nearestAirport",
          connectFromField: "connects",
          connectToField: "airport",
          maxDepth: 2,
          depthField: "numConnections",
          as: "destinations"
        }
      },
      {
        $addFields: {
          destinations: {
            $sortArray: { input: "$destinations", sortBy: { _id: -1 } }
          }
        }
      }
    ]);

    expect(result).toEqual([
      {
        _id: 1,
        name: "Dev",
        nearestAirport: "JFK",
        destinations: [
          {
            _id: 3,
            airport: "PWM",
            connects: ["BOS", "LHR"],
            numConnections: 2
          },
          { _id: 2, airport: "ORD", connects: ["JFK"], numConnections: 1 },
          {
            _id: 1,
            airport: "BOS",
            connects: ["JFK", "PWM"],
            numConnections: 1
          },
          {
            _id: 0,
            airport: "JFK",
            connects: ["BOS", "ORD"],
            numConnections: 0
          }
        ]
      },
      {
        _id: 2,
        name: "Eliot",
        nearestAirport: "JFK",
        destinations: [
          {
            _id: 3,
            airport: "PWM",
            connects: ["BOS", "LHR"],
            numConnections: 2
          },
          { _id: 2, airport: "ORD", connects: ["JFK"], numConnections: 1 },
          {
            _id: 1,
            airport: "BOS",
            connects: ["JFK", "PWM"],
            numConnections: 1
          },
          {
            _id: 0,
            airport: "JFK",
            connects: ["BOS", "ORD"],
            numConnections: 0
          }
        ]
      },
      {
        _id: 3,
        name: "Jeff",
        nearestAirport: "BOS",
        destinations: [
          { _id: 4, airport: "LHR", connects: ["PWM"], numConnections: 2 },
          {
            _id: 3,
            airport: "PWM",
            connects: ["BOS", "LHR"],
            numConnections: 1
          },
          { _id: 2, airport: "ORD", connects: ["JFK"], numConnections: 2 },
          {
            _id: 1,
            airport: "BOS",
            connects: ["JFK", "PWM"],
            numConnections: 0
          },
          {
            _id: 0,
            airport: "JFK",
            connects: ["BOS", "ORD"],
            numConnections: 1
          }
        ]
      }
    ]);
  });

  it("With a Query Filter", () => {
    const people = [
      {
        _id: 1,
        name: "Tanya Jordan",
        friends: ["Shirley Soto", "Terry Hawkins", "Carole Hale"],
        hobbies: ["tennis", "unicycling", "golf"]
      },
      {
        _id: 2,
        name: "Carole Hale",
        friends: ["Joseph Dennis", "Tanya Jordan", "Terry Hawkins"],
        hobbies: ["archery", "golf", "woodworking"]
      },
      {
        _id: 3,
        name: "Terry Hawkins",
        friends: ["Tanya Jordan", "Carole Hale", "Angelo Ward"],
        hobbies: ["knitting", "frisbee"]
      },
      {
        _id: 4,
        name: "Joseph Dennis",
        friends: ["Angelo Ward", "Carole Hale"],
        hobbies: ["tennis", "golf", "topiary"]
      },
      {
        _id: 5,
        name: "Angelo Ward",
        friends: ["Terry Hawkins", "Shirley Soto", "Joseph Dennis"],
        hobbies: ["travel", "ceramics", "golf"]
      },
      {
        _id: 6,
        name: "Shirley Soto",
        friends: ["Angelo Ward", "Tanya Jordan", "Carole Hale"],
        hobbies: ["frisbee", "set theory"]
      }
    ];

    const result = aggregate(
      people,
      [
        { $match: { name: "Tanya Jordan" } },
        {
          $graphLookup: {
            from: "people",
            startWith: "$friends",
            connectFromField: "friends",
            connectToField: "name",
            as: "golfers",
            restrictSearchWithMatch: { hobbies: "golf" }
          }
        },
        {
          $project: {
            name: 1,
            friends: 1,
            golfer_connections: "$golfers.name"
          }
        },
        {
          $addFields: {
            golfer_connections: {
              $sortArray: { input: "$golfer_connections", sortBy: 1 }
            }
          }
        }
      ],
      { ...DEFAULT_OPTS, collectionResolver: (_: string) => people }
    );

    expect(result).toEqual([
      {
        _id: 1,
        name: "Tanya Jordan",
        friends: ["Shirley Soto", "Terry Hawkins", "Carole Hale"],
        golfer_connections: [
          "Angelo Ward",
          "Carole Hale",
          "Joseph Dennis",
          "Tanya Jordan"
        ]
      }
    ]);
  });

  it("does not ignore JOIN when 'restrictSearchWithMatch' is specified (#624)", () => {
    const employees = [
      { _id: 1, name: "Dev", reportsTo: null },
      { _id: 2, name: "Eliot", reportsTo: "Dev" },
      { _id: 3, name: "Ron", reportsTo: "Eliot" },
      { _id: 4, name: "Andrew", reportsTo: "Eliot" },
      { _id: 5, name: "Asya", reportsTo: "Ron" },
      { _id: 6, name: "Dan", reportsTo: "Andrew" }
    ];

    const pipeline = [
      { $match: { name: "Ron" } },
      {
        $graphLookup: {
          from: "employees",
          startWith: "$reportsTo",
          connectFromField: "reportsTo",
          connectToField: "name",
          as: "reportingHierarchy",
          restrictSearchWithMatch: { name: { $ne: "nobody" } }
        }
      }
    ];

    const result = aggregate(employees, pipeline, {
      ...DEFAULT_OPTS,
      collectionResolver: () => employees,
      processingMode: ProcessingMode.CLONE_INPUT
    });

    expect(result).toEqual([
      {
        _id: 3,
        name: "Ron",
        reportingHierarchy: [
          { _id: 2, name: "Eliot", reportsTo: "Dev" },
          { _id: 1, name: "Dev", reportsTo: null }
        ],
        reportsTo: "Eliot"
      }
    ]);
  });

  it("reads 'connectToField' once for all documents and depths", () => {
    let reads = 0;
    const from = [
      { _id: 1, name: "Dev" },
      { _id: 2, name: "Eliot", reportsTo: "Dev" },
      { _id: 3, name: "Ron", reportsTo: "Eliot" },
      {
        _id: 4,
        get name() {
          reads++;
          return "Nobody";
        }
      }
    ];
    const pipeline = [
      {
        $graphLookup: {
          from,
          startWith: "$reportsTo",
          connectFromField: "reportsTo",
          connectToField: "name",
          as: "managers"
        }
      },
      { $project: { managers: "$managers._id" } }
    ];

    expect(aggregate([], pipeline)).toEqual([]);
    expect(reads).toBe(0);

    const result = aggregate(employees, pipeline);
    expect(result[4]).toEqual({ _id: 5, managers: [3, 2, 1] });
    expect(reads).toBe(1);
  });

  it("expands a document once when many paths lead to it", () => {
    const readsOfRoot = (levels: number) => {
      let reads = 0;
      const from: AnyObject[] = [
        {
          _id: "a0",
          get parents() {
            reads++;
            return [];
          }
        },
        { _id: "b0", parents: [] }
      ];
      for (let i = 1; i < levels; i++) {
        const parents = [`a${i - 1}`, `b${i - 1}`];
        from.push({ _id: `a${i}`, parents }, { _id: `b${i}`, parents });
      }

      const result = aggregate(
        [{ _id: 1, parents: [`a${levels - 1}`, `b${levels - 1}`] }],
        [
          {
            $graphLookup: {
              from,
              startWith: "$parents",
              connectFromField: "parents",
              connectToField: "_id",
              depthField: "depth",
              as: "ancestors"
            }
          },
          { $project: { _id: 0, depths: "$ancestors.depth" } }
        ]
      );

      const depths = Array.from({ length: levels * 2 }, (_, i) => i >> 1);
      expect(result).toEqual([{ depths }]);
      return reads;
    };

    expect(readsOfRoot(10)).toBe(readsOfRoot(3));
  });
});
