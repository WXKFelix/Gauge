import { Dimensions } from "./Dimensions";
import { dimensions, keys, summarize, type Ratings, type Dimension } from "../dimensions";
import { journalKey } from "../space";
import { useEffect, useState } from "react";
import { lastWeek, readEntries, writeEntry, type Entry } from "../journal";
import { buildQuantifiedLifeSnapshot, type QuantifiedLifeInputs } from "../quantified-life";

import type { FocusAreaId } from "../user-focus";

const prompts: Record<FocusAreaId, string> = {
  career: "今天哪件工作值得你继续投入？",
  health: "今天什么让你恢复了一点精力？",
  finance: "今天哪一笔花费或积累让你觉得值得？",
  relationship: "今天想记住和谁一起度过的片刻？",
  growth: "今天学到什么，明天想试一试？",
  daily: "今天哪一刻让你觉得值得？",
};

const fields = {
  workload: "工作量",
  assets: "资产指数",
  wardrobeUtilization: "生活利用率",
  outfitSatisfaction: "穿搭满意度",
  meaningScore: "意义分",
};

export function Journal({ today, inputs, space, focusAreas, onRatings }: {
  onRatings?: (ratings?: Ratings) => void;
  today: string;
  inputs: QuantifiedLifeInputs;
  space: string;
  focusAreas: FocusAreaId[];
}) {
  const areas = focusAreas.filter(id => Object.prototype.hasOwnProperty.call(prompts, id));
  const prompt = prompts[areas[Number(today.slice(-2)) % areas.length]] ?? prompts.daily;
  const key = journalKey(space);
  const [entries, setEntries] = useState<Entry[] | null>(() => {
    try { return readEntries(key); } catch { return null; }
  });
  const current = entries?.find(e => e.date === today);
  const [ratings, setRatings] = useState<Ratings>(current?.ratings ?? {});
  useEffect(() => { onRatings?.(current?.ratings); }, [current, onRatings]);
  const [note, setNote] = useState(current?.note ?? "");
  const [attach, setAttach] = useState(false);
  const [message, setMessage] = useState("");
  const [metric, setMetric] = useState<keyof typeof fields | Dimension>(summarize(current?.ratings).rated[0] ?? "workload");

  if (!entries) return <p role="alert">无法读取今日记录，请检查浏览器存储。原记录未被覆盖。</p>;

  const previous: Ratings = {};
  for (const entry of entries) {
    if (entry.date >= today || !entry.ratings) continue;
    for (const key of keys) previous[key] ??= entry.ratings[key];
  }
  const hasRatings = Object.keys(ratings).length > 0;
  const values = attach ? inputs : current?.inputs;
  const days = lastWeek(today);
  const byDate = new Map(entries.map(entry => [entry.date, entry]));
  const dimension = keys.find(k => k === metric);
  const metricName = dimension ? dimensions[dimension][0] : fields[metric as keyof typeof fields];
  const points = days.map(date => {
    if (dimension) return byDate.get(date)?.ratings?.[dimension]?.score ?? null;
    const saved = byDate.get(date)?.inputs;
    return saved ? Math.round(buildQuantifiedLifeSnapshot(saved)[metric as keyof typeof fields]) : null;
  });
  const scores = points.filter(n => n !== null);
  const delta = scores[scores.length - 1] - scores[0];

  function persist(date: string, entry?: Entry) {
    if (!entry && !window.confirm("删除 " + date + " 的记录？此操作无法撤销。")) return;
    try {
      setEntries(writeEntry(key, date, entry));
      if (date === today) {
        setNote(entry?.note ?? "");
        setAttach(false);
        setRatings(entry?.ratings ?? {});
        const first = summarize(entry?.ratings).rated[0];
        if (first && !dimension) setMetric(first);
      }
      setMessage(entry ? "已保存今日记录" : "记录已删除");
    } catch {
      setMessage("保存失败，原记录未变动。请检查本机存储空间。");
    }
  }

  return (
    <section className="metric-sliders journal" aria-label="每日回顾">
      <h2>记今天 <small>{today}</small></h2>
      <p className="metric-sliders-lede">可以只写一句话。记录保存在当前本地空间。</p>
      <textarea aria-label="今天想记住的事" maxLength={500} rows={3}
        placeholder={prompt} value={note}
        onChange={e => { setNote(e.target.value); setMessage(""); }} />
      <label className="journal-check">
        <input type="checkbox" checked={attach}
          onChange={e => { setAttach(e.target.checked); setMessage(""); }} />
        {current?.inputs ? "用上方自评替换今日数据" : "同时记录上方自评"}
      </label>
      <Dimensions value={ratings} previous={previous}
        onChange={next => { setRatings(next); setMessage(""); }} />
      <button type="button" className="btn-primary" disabled={!note.trim() && !values && !hasRatings}
        onClick={() => persist(today, { date: today, note: note.trim(), inputs: values, ratings: hasRatings ? ratings : undefined })}>
        {current ? "更新今日记录" : "保存今日记录"}
      </button>
      <span role="status">{message}</span>
      <div className="journal-header">
        <h2>近 7 天</h2>
        <select aria-label="回顾指标" value={metric}
          onChange={e => setMetric(e.target.value as typeof metric)}>
          {keys.map(k => <option key={k} value={k}>{dimensions[k][0]}（10 分）</option>)}
          {Object.entries(fields).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </div>
      <div className="journal-chart">
        {days.map((date, i) => (
          <div key={date} aria-label={date}>
            <span>{points[i] ?? "—"}</span>
            <div className="journal-track"><i style={{ height: (points[i] ?? 0) * (dimension ? 10 : 1) + "%" }} /></div>
            <small>{i === 6 ? "今天" : date.slice(5).replace("-", "/")}</small>
          </div>
        ))}
      </div>
      <p className="metric-sliders-lede">
        {scores.length < 2 ? "记录两天自评后可比较变化。横线表示未记录。" :
          `共记录 ${scores.length} 天自评，${metricName}从 ${scores[0]} 到 ${scores[scores.length - 1]}（${delta > 0 ? "+" : ""}${delta}）。`}
      </p>
      {entries.length > 0 && <details>
        <summary>全部记录 · {entries.length} 天</summary>
        {entries.map(e => (
          <article key={e.date}>
            <strong>{e.date}</strong>
            {e.ratings && <p>加权均分 {summarize(e.ratings).average} / 10<br />
              {summarize(e.ratings).rated.map(k =>
                dimensions[k][0] + " " + e.ratings![k]!.score + "（×" + e.ratings![k]!.weight + "）"
              ).join(" · ")}</p>}
            {e.note && <p>{e.note}</p>}
            {e.inputs && <p>{(Object.keys(fields) as Array<keyof typeof fields>)
              .map(k => fields[k] + " " + Math.round(buildQuantifiedLifeSnapshot(e.inputs!)[k])).join(" · ")}</p>}
            <button type="button" className="btn-ghost" aria-label={"删除 " + e.date}
              onClick={() => persist(e.date)}>删除</button>
          </article>
        ))}
      </details>}
    </section>
  );
}
