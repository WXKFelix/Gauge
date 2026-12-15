import { describe, expect, it } from "vitest";
import { estimate, validPlanning, validScenario, validWeights } from "./planning";
import { actions, parseBlueprint, replaceActions, reportActions, type Blueprint } from "./blueprint";

const job = { hours: 8, commute: 30, income: 9000, expenses: 5000, cost: 1000, days: 22 };

describe("决策和目标", () => {
  it("将通勤计入时间，一次性成本只扣一次", () => {
    const result = estimate(job, 5000);
    expect(result.year).toBe(47000);
    expect(result.runway).toBeNull();
    expect(estimate({ ...job, hours: 11, commute: 60 }, 5000).hours - result.hours).toBe(77);
    expect(validScenario({ ...job, hours: 24 })).toBe(false);
  });

  it("休整期间不显示时薪，按剩余资金计算可支撑月数", () => {
    expect(estimate({ ...job, income: 0, days: 0 }, 11000)).toMatchObject({ hourly: null, runway: 2 });
    expect(estimate(job, 0).runway).toBe(0);
  });

  it("拒绝无效的备份权重和季度目标", () => {
    expect(validWeights([0, 0, 0])).toBe(false);
    expect(validWeights([0, 0, 100])).toBe(true);
    const goal = { title: "阅读", progress: 0, factor: 1, weight: 20 };
    const plan = (count: number) => ({ quarters: { "2026-Q2": Array(count).fill(goal) }, decisions: [] });
    expect(validPlanning(plan(3))).toBe(true);
    expect(validPlanning(plan(4))).toBe(false);
  });

  it("移除后仍能回顾，再次添加同方向也不会重复计数", () => {
    const profile: Blueprint = { city: "", role: "", vision: "", goal: "study",
      actual: 1, target: 2, action: "读书", completed: "2026-02-02" };
    const [study] = actions(profile);
    const next = replaceActions(profile, [{ ...study, goal: "free", completed: "" }]);
    const restored = parseBlueprint(JSON.stringify(next));
    expect(actions(restored)).toHaveLength(1);
    expect(reportActions(restored)[0].days).toEqual(["2026-02-02"]);
    expect(reportActions(replaceActions(restored, [study]))[0].days).toEqual(["2026-02-02"]);
  });
});
