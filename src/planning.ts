export const factors = ["体验指数", "生活利用率", "穿搭满意度"] as const;
export type Weights = [number, number, number];
export const standard: Weights = [50, 25, 25];

export function validWeights(value: unknown): value is Weights {
  return Array.isArray(value) && value.length === 3 && value.some(v => v > 0) &&
    value.every(v => Number.isInteger(v) && v >= 0 && v <= 100);
}

export interface Objective {
  title: string;
  factor: number;
  progress: number;
  weight: number;
}
export interface Scenario {
  income: number;
  expenses: number;
  hours: number;
  commute: number;
  days: number;
  cost: number;
}
export interface Decision {
  title: string;
  date: string;
  reserve: number;
  current: Scenario;
  next: Scenario;
}
export interface Planning {
  hidden?: string[];
  quarters: Record<string, Objective[]>;
  decisions: Decision[];
}
export const emptyPlanning: Planning = { quarters: {}, decisions: [] };

const amount = (n: number, max = 1e10) => Number.isFinite(n) && n >= 0 && n <= max;
export function validScenario(s: Scenario) {
  return !!s && [s.income, s.expenses, s.cost].every(n => amount(n)) &&
    Number.isInteger(s.days) && amount(s.days, 31) && amount(s.hours, 24) &&
    amount(s.commute, 1440) && s.hours * 60 + s.commute <= 1440;
}

export function validPlanning(p: unknown): p is Planning {
  if (!p || typeof p !== "object") return false;
  const { quarters, decisions, hidden } = p as Planning;
  if (hidden !== undefined && (!Array.isArray(hidden) || !hidden.every(key => typeof key === "string"))) return false;
  return !!quarters && typeof quarters === "object" && !Array.isArray(quarters) &&
    Object.entries(quarters).every(([key, list]) =>
      /^\d{4}-Q[1-4]$/.test(key) && Array.isArray(list) && list.length <= 3 &&
      list.every(o => o && typeof o.title === "string" && o.title.trim() &&
        [0, 1, 2].includes(o.factor) && amount(o.progress, 100) && amount(o.weight, 100))) &&
    Array.isArray(decisions) && decisions.every(d => d && typeof d.title === "string" &&
      typeof d.date === "string" && amount(d.reserve) && validScenario(d.current) && validScenario(d.next));
}

export function estimate(s: Scenario, reserve: number) {
  const hours = (s.hours + s.commute / 60) * s.days;
  const net = s.income - s.expenses;
  const available = reserve - s.cost;
  return {
    hours, net, hourly: hours > 0 ? s.income / hours : null,
    year: net * 12 - s.cost, available,
    runway: available < 0 ? 0 : net < 0 ? available / -net : null,
  };
}
