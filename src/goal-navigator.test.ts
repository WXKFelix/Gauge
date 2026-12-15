import { parsePersistedState } from "./storage";
import { groupTasks } from "./goal-navigator";
import { describe, expect, it } from "vitest";
import {
  confidenceLabel,
  createPlanFromOption,
  planProgressPercent,
  toggleNavigatorTask,
} from "./goal-navigator";
import type { NodeAdviceOption } from "./life-advice-types";

const sampleOption: NodeAdviceOption = {
  id: "opt-a",
  title: "边界实验",
  steps: ["今日写下一条边界", "本周拒绝一次低价值请求", "周末复盘精力"],
  effects: { workload: "down" },
  riskNote: "示意",
  tier: "optimal",
};

describe("goal-navigator", () => {
  it("maps first step to today and rest to week", () => {
    const plan = createPlanFromOption("bundle-1", "30 岁复盘", sampleOption);
    expect(plan.tasks[0].horizon).toBe("today");
    expect(plan.tasks[1].horizon).toBe("week");
    expect(plan.nodeLabel).toBe("30 岁复盘");
  });

  it("computes progress and toggles tasks", () => {
    let plan = createPlanFromOption("b", undefined, sampleOption);
    expect(planProgressPercent(plan)).toBe(0);
    plan = toggleNavigatorTask(plan, plan.tasks[0].id);
    expect(planProgressPercent(plan)).toBe(33);
    expect(confidenceLabel(33)).toBe("待加强");
  });
});

describe("local calendar", () => {
  const plan = createPlanFromOption("b", undefined, sampleOption);
  plan.tasks[0].completed = true;
  plan.tasks[0].completedAt = new Date(2026, 0, 4, 20).toISOString();

  it("keeps today's completed focus until midnight", () => {
    const groups = groupTasks(plan, new Date(2026, 0, 4, 23));
    expect(groups.today).toEqual([plan.tasks[0]]);
    expect(groups.weeklyCount).toBe(1);
  });

  it("advances on Monday without resetting progress", () => {
    const groups = groupTasks(plan, new Date(2026, 0, 5));
    expect(groups.weeklyCount).toBe(0);
    expect(groups.history).toEqual([plan.tasks[0]]);
    expect(groups.today).toEqual([plan.tasks[1]]);
    expect(groups.week).toEqual([plan.tasks[2]]);
    expect(planProgressPercent(plan)).toBe(33);
  });

  it("retains valid progress after reload", () => {
    expect(parsePersistedState(JSON.stringify({ version: 1, navigatorPlan: plan })).navigatorPlan).toEqual(plan);
  });

  it.each([[null], [plan.tasks[0], plan.tasks[0]], [{...plan.tasks[0], label: {}}]])(
    "isolates invalid task data %#", (...tasks) => {
      const state = parsePersistedState(JSON.stringify({
        version: 1, inputs: { age: 42 }, navigatorPlan: { ...plan, tasks },
      }));
      expect(state.navigatorPlan).toBeNull();
      expect(state.inputs.age).toBe(42);
    }
  );
});
