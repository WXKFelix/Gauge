import { localDate } from "./journal";

export const goals = {
  free: { title: "自由时间", step: "留出 15 分钟，做一件自己喜欢的事" },
  family: { title: "陪伴家人", step: "放下手机，和家人聊 15 分钟" },
  study: { title: "学习成长", step: "选一个想弄懂的问题，专注学习 15 分钟" },
  work: { title: "工作时间上限", step: "为今天设一个收工时间，推迟一项非必要任务" },
  exercise: { title: "运动", step: "按自己的节奏散步 5 分钟" },
  friends: { title: "朋友联系", step: "给一位老朋友发条问候" },
};
export type Goal = keyof typeof goals;

export interface Action {
  goal: Goal;
  actual: number;
  target: number;
  action: string;
  completed: string;
  cue?: string;
  days?: string[];
  unplanned?: boolean;
}

export const fixedLabels = { sleep: "睡眠", commute: "通勤", chores: "吃饭与家务", other: "其他固定安排" };
export type Fixed = Partial<Record<keyof typeof fixedLabels, number>>;

export interface Blueprint extends Action {
  city: string;
  role: string;
  vision: string;
  extra?: Action[];
  archived?: Action[];
  fixed?: Fixed;
}

export function actions({ city, role, vision, extra, archived, fixed, ...primary }: Blueprint): Action[] {
  return [primary, ...(extra ?? [])];
}

export function replaceActions(profile: Blueprint, [first, ...extra]: Action[]): Blueprint {
  const kept = new Set([first, ...extra].map(item => item.goal));
  const removed = actions(profile).filter(item => !kept.has(item.goal) && history(item).length);
  return { city: profile.city, role: profile.role, vision: profile.vision, fixed: profile.fixed,
    archived: [...(profile.archived ?? []), ...removed], ...first, extra };
}

// Preserve dates after retiring an action. Count a direction once per date.
export function reportActions(profile: Blueprint) {
  const byGoal = new Map<Goal, Action>();
  for (const item of [...(profile.archived ?? []), ...actions(profile)]) {
    const previous = byGoal.get(item.goal);
    const days = [...new Set([...(previous ? history(previous) : []), ...history(item)])];
    byGoal.set(item.goal, { ...item, days });
  }
  return Array.from(byGoal.values());
}

export function gap(plan: Action) {
  if (plan.unplanned) return "尚未设置时长";
  const reduction = plan.goal === "work";
  const difference = reduction ? plan.actual - plan.target : plan.target - plan.actual;
  return difference <= 0 ? "已达到目标" :
    `每周还需${reduction ? "减少" : "增加"} ${Number(difference.toFixed(2))} 小时`;
}

export function history(item: Action) {
  return item.days ?? (item.completed ? [item.completed] : []);
}

export function toggleDay(item: Action, today: string): Action {
  const dates = new Set(history(item));
  if (!dates.delete(today)) dates.add(today);
  const days = [...dates].sort();
  return { ...item, days, completed: days[days.length - 1] ?? "" };
}

export function budget(items: Action[], fixed: Fixed = {}) {
  const base = Object.values(fixed).reduce((sum, value) => sum + value, 0);
  const planned = items.filter(item => !item.unplanned);
  const total = (key: "actual" | "target") =>
    Number((168 - base - planned.reduce((sum, item) => sum + item[key], 0)).toFixed(2));
  return { current: total("actual"), target: total("target"), skipped: items.length - planned.length };
}

export function readBlueprint(key: string): Blueprint | null {
  const raw = localStorage.getItem(key);
  return raw === null ? null : parseBlueprint(raw);
}

function hours(n: unknown) {
  return typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 168;
}

function validDay(day: string) {
  return typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    localDate(new Date(day + "T12:00:00")) === day;
}

function validAction(item: Action) {
  return item && typeof item.goal === "string" && Object.prototype.hasOwnProperty.call(goals, item.goal) &&
    typeof item.action === "string" && (item.completed === "" || validDay(item.completed)) &&
    hours(item.actual) && hours(item.target) &&
    (item.cue === undefined || typeof item.cue === "string") &&
    (item.unplanned === undefined || typeof item.unplanned === "boolean") &&
    (item.days === undefined || (Array.isArray(item.days) && item.days.every(validDay) &&
      new Set(item.days).size === item.days.length));
}

export function parseBlueprint(raw: string): Blueprint {
  const data: Blueprint = JSON.parse(raw);
  if (!data || ![data.city, data.role, data.vision].every(v => typeof v === "string") ||
      (data.archived !== undefined && (!Array.isArray(data.archived) || !data.archived.every(validAction))) ||
      !validAction(data) || (data.extra !== undefined && (!Array.isArray(data.extra) ||
      !data.extra.every(validAction))) ||
      new Set(actions(data).map(a => a.goal)).size !== actions(data).length ||
      (data.fixed !== undefined && (!data.fixed || typeof data.fixed !== "object" ||
        Array.isArray(data.fixed) || !Object.entries(data.fixed).every(([key, value]) =>
          Object.keys(fixedLabels).includes(key) && hours(value))))) {
    throw new Error("Invalid blueprint");
  }
  return data;
}
