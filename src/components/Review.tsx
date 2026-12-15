import { useState } from "react";
import { history, type Action } from "../blueprint";
import { dimensions, keys } from "../dimensions";
import type { Entry } from "../journal";

export function Review({ entries, items, today }: { entries: Entry[]; items: Action[]; today: string }) {
  const [annual, setAnnual] = useState(false);
  const [period, select] = useState("");
  const dates = items.flatMap(history).filter(date => date <= today);
  const length = annual ? 4 : 7;
  const periods = [...new Set([today, ...dates, ...entries.map(e => e.date)]
    .filter(d => d <= today).map(d => d.slice(0, length)))].sort().reverse();
  const current = periods.includes(period) ? period : periods[0];
  const days = dates.filter(d => d.startsWith(current));
  const records = entries.filter(e => e.date.startsWith(current) && e.date <= today);
  const notes = records.filter(e => e.note.trim());
  return <details className="tool-card">
    <summary>月报与年度回忆</summary>
    <div className="today-line">
      <button className="btn-secondary" onClick={() => { setAnnual(!annual); select(""); }}>
        {annual ? "切换月报" : "切换年报"}
      </button>
      <label>回顾时段<select value={current} onChange={e => select(e.target.value)}>
        {periods.map(p => <option key={p}>{p}</option>)}
      </select></label>
    </div>
    <div className="weekly-stats">
      <div>行动天数<b>{new Set(days).size}</b></div>
      <div>完成次数<b>{days.length}</b></div>
      <div>日记篇数<b>{notes.length}</b></div>
    </div>
    <p>行动包含归档记录，按方向与日期去重。以下为记录日的单项平均分，缺失日期不计入。</p>
    {keys.map(key => {
      const scores = records.flatMap(e => e.ratings?.[key] ? [e.ratings[key]!.score] : []);
      if (!scores.length) return null;
      const mean = scores.reduce((a,b) => a+b, 0) / scores.length;
      return <div className="weekly-row" key={key}>
        <span>{dimensions[key][0]}</span>
        <meter min={0} max={10} value={mean} aria-label={dimensions[key][0] + "均分"} />
        <span>{mean.toFixed(1)} 分</span>
      </div>;
    })}
    {notes.length ? <details key={current} className="weekly"><summary>查看回忆</summary>
      {notes.map(e => <blockquote key={e.date}><small>{e.date}</small>{e.note}</blockquote>)}
    </details> : <p>还没有文字记录，可以从「记今天」写下一个片刻。</p>}
  </details>;
}
