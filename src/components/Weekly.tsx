import { useState } from "react";
import { goals, type Action } from "../blueprint";
import { dimensions } from "../dimensions";
import type { Entry } from "../journal";
import { monday, shift, weeklyReport, type Intentions } from "../weekly";

interface Props {
  items: Action[];
  entries: Entry[] | null;
  today: string;
  intentions: Intentions;
  onChange: (next: Intentions) => void;
  saved: boolean;
}

export function Weekly({ items, entries, today, intentions, onChange, saved }: Props) {
  const [offset, setOffset] = useState(0);
  const current = monday(today);
  const next = shift(current, 7);
  const [draft, setDraft] = useState(intentions[next] ?? "");
  const [updated, setUpdated] = useState(false);
  const report = weeklyReport(today, offset, items, entries ?? []);
  const following = shift(report.start, 7);
  const hasData = report.records + report.actions > 0;

  return <section className="metric-sliders weekly" aria-label="每周回顾">
    {intentions[current] && <p className="weekly-intent">本周想试试 · {intentions[current]}</p>}
    <details>
      <summary>每周回顾 <span>{offset ? "往期" : "本周"} · 行动 {report.days} 天</span></summary>
      <div className="today-line">
        <button className="btn-ghost" onClick={() => setOffset(offset + 1)}>上一周</button>
        <strong>{report.start.slice(5)} 至 {report.end.slice(5)}</strong>
        <button className="btn-ghost" disabled={!offset} onClick={() => setOffset(offset - 1)}>下一周</button>
      </div>
      <p>{report.start} 至 {report.end}{offset === 0 && " · 截至今天"}</p>
      {offset > 0 && <button className="btn-ghost" onClick={() => setOffset(0)}>回到本周</button>}
      {offset > 0 && intentions[report.start] && <p>当周想试试 · {intentions[report.start]}</p>}
      {!entries && <p role="alert">日记无法读取，本次仅显示蓝图行动。</p>}
      <div className="weekly-stats">
        <div>行动天数<b>{report.days}</b></div>
        <div>完成次数<b>{report.actions}</b></div>
        <div>记录天数<b>{entries ? report.records : "—"}</b></div>
      </div>
      {!hasData && entries && <p>这一周还没有记录。做过一件小事，或写下一句话，就能在这里回顾。</p>}
      {report.actions > 0 && <>
        {report.counts.filter(row => row.count).map(row =>
          <div className="weekly-row" key={row.goal}>
            <span>{goals[row.goal].title}</span>
            <meter aria-label={goals[row.goal].title + "行动天数"} min="0" max="7" value={row.count} />
            <b>{row.count} 天</b>
          </div>)}
        <p>包含归档行动。相同方向每天计一次，多项行动按日期去重统计天数。</p>
      </>}
      {report.ratings.length > 0 && <>
        <h3>生活自评 · 10 分制</h3>
        {report.ratings.map(r => <div className="weekly-row" key={r.key}>
          <span>{dimensions[r.key][0]}</span>
          <span>{r.average} 分 · {r.count} 天</span>
          <b>{r.delta === null ? "—" : r.delta === 0 ? "持平" : (r.delta > 0 ? "+" : "") + r.delta}</b>
        </div>)}
        <p>与 {report.previousStart} 至 {report.previousEnd} 比较单项均分。两期各至少记录两天才显示变化，未填项不计分。</p>
      </>}
      {report.notes.length > 0 && <details key={report.start}>
        <summary>重读这周的文字 · {report.notes.length} 篇</summary>
        {report.notes.map(e => <blockquote key={e.date}><small>{e.date}</small>{e.note}</blockquote>)}
      </details>}
      {offset ? <p>{intentions[following] && "后来想试试 · " + intentions[following]}</p> :
        <div className="weekly-next">
          <h3>下周，试一件小事</h3>
          <p>{report.suggestion}</p>
          <button className="btn-ghost" onClick={() => { setDraft(report.suggestion); setUpdated(false); }}>采用这条建议</button>
          <textarea rows={2} maxLength={100} aria-label="下周想试试" value={draft}
            placeholder="例如，周三晚饭后和家人散步十分钟"
            onChange={e => { setDraft(e.target.value); setUpdated(false); }} />
          <button className="btn-primary" disabled={!draft.trim()} onClick={() => {
            onChange({ ...intentions, [next]: draft.trim() });
            setUpdated(true);
          }}>留给下周</button>
          {intentions[next] && <button className="btn-ghost" onClick={() => {
            const copy = { ...intentions };
            delete copy[next];
            onChange(copy);
            setDraft("");
            setUpdated(true);
          }}>取消安排</button>}
          {updated && <p role="status">{!saved ? "尚未保存到本机" : intentions[next] ?
            `已保存，${next} 起在今日页显示。` : "已取消安排"}</p>}
        </div>}
    </details>
  </section>;
}
