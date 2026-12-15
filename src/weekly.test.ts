import { expect, it } from "vitest";
import { monday, validIntentions, weeklyReport } from "./weekly";
import { parsePersistedState } from "./storage";
import type { Action } from "./blueprint";
import type { Entry } from "./journal";

function entry(date: string, score: number): Entry {
  return { date, note: "", ratings: { time: { score, weight: 2 } } };
}

const action: Action = {
  goal: "study", actual: 0, target: 2, action: "读书", completed: "2026-01-01",
  days: ["2025-12-28", "2025-12-29", "2026-01-01"],
};

it("counts distinct action days across a year boundary and excludes future days", () => {
  expect(monday("2026-01-04")).toBe("2025-12-29");
  const report = weeklyReport("2026-01-01", 0, [action, {
    ...action, goal: "family", days: ["2026-01-01", "2026-01-02"],
  }], [{ date: "2025-12-29", note: "散步" }, entry("2026-01-02", 5)]);
  expect(report.days).toBe(2);
  expect(report.actions).toBe(3);
  expect(report.records).toBe(1);
  expect(report.notes[0].note).toBe("散步");
  expect(report.ratings).toEqual([]);
});

it("compares equal weekday windows without filling missing scores", () => {
  const report = weeklyReport("2026-01-01", 0, [], [
    entry("2025-12-22", 0), entry("2025-12-23", 4), entry("2025-12-28", 10),
    entry("2025-12-29", 3), entry("2026-01-01", 5),
  ]);
  expect(report.previousEnd).toBe("2025-12-25");
  expect(report.ratings[0]).toMatchObject({ average: 4, delta: 2, previousCount: 2 });
  expect(report.suggestion).toContain("十五分钟");
});

it("shows a full prior week and suppresses comparisons for sparse data", () => {
  const report = weeklyReport("2026-01-05", 1, [action], [entry("2026-01-04", 0)]);
  expect(report.end).toBe("2026-01-04");
  expect(report.ratings[0]).toMatchObject({ average: 0, delta: null });
  expect(weeklyReport("2026-01-05", 0, [], []).ratings).toEqual([]);
});

it("reads saved plans by local Monday and accepts older spaces", () => {
  const intentions = { "2026-01-05": "早点睡" };
  expect(validIntentions(intentions)).toBe(true);
  expect(validIntentions({ "2026-01-06": "周二" })).toBe(false);
  expect(validIntentions({ "2026-01-05": {} })).toBe(false);
  expect(parsePersistedState(JSON.stringify({ version: 1, intentions })).intentions).toEqual(intentions);
  expect(parsePersistedState('{"version":1}').intentions).toEqual({});
});
