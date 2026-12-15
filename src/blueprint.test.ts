import { describe, expect, it } from "vitest";
import { actions, budget, history, parseBlueprint, replaceActions, toggleDay, type Blueprint } from "./blueprint";

const old: Blueprint = {
  city: "杭州", role: "", vision: "一起读书", goal: "family",
  action: "读书", actual: 3, target: 8, completed: "2026-12-31",
};

describe("daily actions", () => {
  it("retains the old completion and supports undo across years", () => {
    const first = parseBlueprint(JSON.stringify(old));
    const next = toggleDay(first, "2027-01-01");
    expect(history(next)).toEqual(["2026-12-31", "2027-01-01"]);
    expect(history(toggleDay(next, "2027-01-01"))).toEqual(["2026-12-31"]);
  });

  it("keeps other actions and fixed costs after removing a primary goal", () => {
    const added = { ...actions(old)[0], goal: "study" as const, completed: "" };
    const current = replaceActions({ ...old, fixed: { sleep: 56 } }, [...actions(old), added]);
    const loaded = parseBlueprint(JSON.stringify(current));
    const next = replaceActions(loaded, actions(loaded).slice(1));
    expect(next.goal).toBe("study");
    expect(history(next)).toEqual([]);
    expect(next.fixed?.sleep).toBe(56);
    expect(next.vision).toBe(old.vision);
  });

  it("rejects duplicate goals, invalid hours and invalid completion dates", () => {
    for (const change of [{ extra: [old] }, { fixed: { sleep: -1 } }, { days: ["2026-02-30"] }]) {
      expect(() => parseBlueprint(JSON.stringify({ ...old, ...change }))).toThrow();
    }
  });

  it("reports overbooking, fractional hours and omitted estimates", () => {
    expect(budget([old, { ...old, unplanned: true }], { sleep: 56, other: 105.5 }))
      .toEqual({ current: 3.5, target: -1.5, skipped: 1 });
  });
});
