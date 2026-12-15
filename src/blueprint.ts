export const goals = {
  free: { title: "自由时间", step: "留出 15 分钟，做一件自己喜欢的事" },
  family: { title: "陪伴家人", step: "放下手机，和家人聊 15 分钟" },
  study: { title: "学习成长", step: "选一个想弄懂的问题，专注学习 15 分钟" },
  work: { title: "工作时间上限", step: "为今天设一个收工时间，推迟一项非必要任务" },
};
export type Goal = keyof typeof goals;

export interface Blueprint {
  city: string;
  role: string;
  vision: string;
  goal: Goal;
  actual: number;
  target: number;
  action: string;
  completed: string;
}

export function gap(plan: Blueprint) {
  const reduction = plan.goal === "work";
  const difference = reduction ? plan.actual - plan.target : plan.target - plan.actual;
  return difference <= 0 ? "已达到目标" :
    `每周还需${reduction ? "减少" : "增加"} ${Number(difference.toFixed(2))} 小时`;
}

export function readBlueprint(key: string): Blueprint | null {
  const raw = localStorage.getItem(key);
  if (raw === null) return null;
  return parseBlueprint(raw);
}

export function parseBlueprint(raw: string): Blueprint {
  const data = JSON.parse(raw);
  if (!data || typeof data.goal !== "string" || !Object.prototype.hasOwnProperty.call(goals, data.goal) ||
      ![data.city, data.role, data.vision, data.action, data.completed].every(v => typeof v === "string") ||
      ![data.actual, data.target].every(n => Number.isFinite(n) && n >= 0 && n <= 168)) {
    throw new Error("Invalid blueprint");
  }
  return data;
}
