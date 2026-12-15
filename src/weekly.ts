import { history, type Action } from "./blueprint";
import { dimensions, keys } from "./dimensions";
import { localDate, type Entry } from "./journal";

export type Intentions = Record<string, string>;

export function shift(date: string, days: number) {
  const d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() + days);
  return localDate(d);
}

export function monday(date: string) {
  return shift(date, -((new Date(date + "T12:00:00").getDay() + 6) % 7));
}

export function validIntentions(value: unknown): value is Intentions {
  return !!value && typeof value === "object" && !Array.isArray(value) &&
    Object.entries(value).every(([date, text]) => /^\d{4}-\d{2}-\d{2}$/.test(date) &&
      monday(date) === date && typeof text === "string" && !!text.trim() && text.length <= 100);
}

export function weeklyReport(today: string, offset: number, items: Action[], entries: Entry[]) {
  const start = shift(monday(today), -7 * offset);
  const end = offset ? shift(start, 6) : today;
  const previousStart = shift(start, -7);
  const previousEnd = shift(end, -7);
  const within = (date: string) => date >= start && date <= end;
  const current = entries.filter(e => within(e.date));
  const previous = entries.filter(e => e.date >= previousStart && e.date <= previousEnd);
  const active = new Set<string>();
  const counts = items.map(item => {
    const dates = history(item).filter(within);
    dates.forEach(date => active.add(date));
    return { goal: item.goal, count: dates.length };
  });

  const ratings = keys.flatMap(key => {
    const scores = (rows: Entry[]) => rows.flatMap(e => e.ratings?.[key] ? [e.ratings[key]!.score] : []);
    const now = scores(current);
    if (!now.length) return [];
    const before = scores(previous);
    const mean = (list: number[]) => Math.round(list.reduce((a, b) => a + b, 0) * 10 / list.length) / 10;
    const average = mean(now);
    const delta = now.length >= 2 && before.length >= 2 ? Number((average - mean(before)).toFixed(1)) : null;
    return [{ key, average, count: now.length, previousCount: before.length, delta }];
  });

  const low = ratings.filter(row => row.count >= 2 && row.average < 6)
    .sort((a, b) => a.average - b.average)[0];
  const suggestion = low ? dimensions[low.key][2] :
    active.size ? "选一个做起来最顺手的行动，给它留一个固定时间。" :
    "挑一个晚上，用一句话记下当天最值得保留的片刻。";
  return {
    start, end, previousStart, previousEnd, counts, ratings, suggestion,
    days: active.size, actions: counts.reduce((sum, row) => sum + row.count, 0),
    notes: current.filter(e => e.note.trim()).sort((a, b) => b.date.localeCompare(a.date)),
    records: current.length,
  };
}
