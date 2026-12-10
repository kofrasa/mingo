import { aggregate } from "../src";
import { AnyObject } from "../src/types";
import { compare } from "../src/util";

/* eslint-disable no-console */

const SIZE = 10_000;
const WARMUPS = 8;
const SAMPLES = 31;
const legacyCompare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
let sink = 0;

function strings(alphabet: string): string[] {
  let seed = 42;
  const chars = Array.from(alphabet);
  const next = () => chars[(seed = (seed * 16807) % 2147483647) % chars.length];
  return Array.from(
    { length: SIZE },
    (_, i) => Array.from({ length: 12 }, next).join("") + i.toString(36)
  );
}

function legacySort(docs: AnyObject[]): AnyObject[] {
  const groups = new Map<string, AnyObject[]>();
  for (const doc of docs) {
    const name = doc.name as string;
    const group = groups.get(name) ?? [];
    group.push(doc);
    groups.set(name, group);
  }
  return Array.from(groups.keys())
    .sort()
    .flatMap(name => groups.get(name)!);
}

function median(values: number[]): number {
  return values.sort((a, b) => a - b)[values.length >> 1];
}

function benchmark(label: string, baseline: () => void, current: () => void) {
  baseline();
  current();
  const times = [[], []] as [number[], number[]];
  for (let i = 0; i < WARMUPS + SAMPLES; i++) {
    for (const index of i % 2 ? [1, 0] : [0, 1]) {
      const start = performance.now();
      (index === 0 ? baseline : current)();
      const elapsed = performance.now() - start;
      if (i >= WARMUPS) times[index].push(elapsed);
    }
  }
  const [before, after] = times.map(median);
  console.log(
    `${label}: ${before.toFixed(3)} ms -> ${after.toFixed(3)} ms (${(after / before).toFixed(2)}x)`
  );
}

for (const [label, alphabet] of [
  ["ASCII", "abcdefghijklmnopqrstuvwxyz0123456789"],
  ["Mixed Unicode", "abcd0123é中ΩΩ\uE000Ａ\uFFFD\uFFFF𐀀𝔸😀😁"]
]) {
  const words = strings(alphabet);
  const docs = words.map(name => ({ name }));
  const baseline = words.slice().sort();
  const expected = words.slice().sort(compare);
  const actual = aggregate(docs.slice(), [{ $sort: { name: 1 } }]).map(
    doc => doc.name
  );

  if (actual.some((name, i) => name !== expected[i]))
    throw new Error(`${label}: $sort does not match compare()`);
  if (label === "ASCII" && baseline.some((name, i) => name !== expected[i]))
    throw new Error("ASCII order changed");
  if (
    label === "Mixed Unicode" &&
    baseline.every((name, i) => name === expected[i])
  )
    throw new Error("Mixed Unicode input did not exercise the changed order");

  const last = words.length - 1;
  benchmark(
    `${label} 10k compare pairs`,
    () => {
      for (let i = 0; i < last; i++)
        sink += legacyCompare(words[i], words[i + 1]);
    },
    () => {
      for (let i = 0; i < last; i++) sink += compare(words[i], words[i + 1]);
    }
  );
  benchmark(
    `${label} sort(compare)`,
    () => {
      const sorted = words.slice().sort(legacyCompare);
      sink += sorted[0].length + sorted[last].length;
    },
    () => {
      const sorted = words.slice().sort(compare);
      sink += sorted[0].length + sorted[last].length;
    }
  );
  benchmark(
    `${label} $sort`,
    () => {
      const sorted = legacySort(docs);
      sink +=
        (sorted[0].name as string).length +
        (sorted[last].name as string).length;
    },
    () => {
      const sorted = aggregate(docs.slice(), [{ $sort: { name: 1 } }]);
      sink +=
        (sorted[0].name as string).length +
        (sorted[last].name as string).length;
    }
  );
}

console.log(`Checksum: ${sink}`);
