import { expect, it } from "vitest";
import { summarize, validRatings } from "./dimensions";
import { validEntry } from "./journal";

it("only counts explicit scores, including zero", () => {
  expect(summarize().average).toBeNull();
  expect(summarize({ time: { score: 0, weight: 1 } }).average).toBe(0);
  expect(summarize({
    time: { score: 4, weight: 3 }, body: { score: 8, weight: 1 }
  }).average).toBe(5);
});

it("suggests one low-scoring priority only when relevant", () => {
  expect(summarize({
    joy: { score: 5, weight: 3 }, mood: { score: 3, weight: 1 }
  }).priority).toBe("joy");
  expect(summarize({ growth: { score: 6, weight: 3 } }).priority).toBeUndefined();
});

it("supports old notes and standalone ratings, rejecting corrupt backup data", () => {
  const entry = { note: "", date: "2026-01-01" };
  expect(validEntry({ ...entry, note: "日记" })).toBe(true);
  expect(validEntry({ ...entry, ratings: { career: { score: 0, weight: 2 } } })).toBe(true);
  for (const ratings of [null, {}, [], { mood: { score: 11, weight: 1 } },
    { time: { score: 5, weight: 0 } }, { other: { score: 5, weight: 1 } }]) {
    expect(validRatings(ratings)).toBe(false);
  }
});
