import type { NodeAdviceOption } from "./life-advice-types";

export type NavigatorHorizon = "today" | "week";

export interface NavigatorTask {
  id: string;
  label: string;
  horizon: NavigatorHorizon;
  completed: boolean;
  completedAt?: string;
}

/** Active execution plan derived from a node optimal solution (module 2). */
export interface NavigatorPlan {
  sourceBundleId: string;
  sourceOptionId: string;
  nodeLabel?: string;
  title: string;
  activatedAt: string;
  tasks: NavigatorTask[];
}

export function createPlanFromOption(
  bundleId: string,
  nodeLabel: string | undefined,
  option: NodeAdviceOption
): NavigatorPlan {
  const tasks: NavigatorTask[] = option.steps.map((step, index) => ({
    id: `${option.id}-step-${index}`,
    label: step,
    horizon: index === 0 ? "today" : "week",
    completed: false,
  }));

  return {
    sourceBundleId: bundleId,
    sourceOptionId: option.id,
    nodeLabel,
    title: option.title,
    activatedAt: new Date().toISOString(),
    tasks,
  };
}

export function planProgressPercent(plan: NavigatorPlan): number {
  if (plan.tasks.length === 0) return 0;
  const done = plan.tasks.filter((t) => t.completed).length;
  return Math.round((done / plan.tasks.length) * 100);
}

export function confidenceLabel(progressPercent: number): string {
  if (progressPercent >= 80) return "高";
  if (progressPercent >= 40) return "中";
  return "待加强";
}

export function toggleNavigatorTask(
  plan: NavigatorPlan,
  taskId: string
): NavigatorPlan {
  return {
    ...plan,
    tasks: plan.tasks.map((task) => {
      if (task.id !== taskId) return task;
      const completed = !task.completed;
      return {
        ...task,
        completed,
        completedAt: completed ? new Date().toISOString() : undefined,
      };
    }),
  };
}

// Keep the day's focus stable after checking it off. Advance at local midnight.
export function groupTasks(plan: NavigatorPlan, now: Date) {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((today.getDay() + 6) % 7));

  const focus = plan.tasks.find(task =>
    !task.completed || (task.completedAt && Date.parse(task.completedAt) >= today.getTime())
  );
  const remaining = plan.tasks.filter(task => task !== focus);
  return {
    today: focus ? [focus] : [],
    week: remaining.filter(task => !task.completed),
    history: remaining.filter(task => task.completed),
    weeklyCount: plan.tasks.filter(task =>
      task.completed && task.completedAt &&
      Date.parse(task.completedAt) >= monday.getTime() &&
      Date.parse(task.completedAt) <= now.getTime()
    ).length,
  };
}
