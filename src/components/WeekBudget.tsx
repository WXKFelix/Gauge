import { useState } from "react";
import { budget, fixedLabels, gap, goals, type Action, type Fixed } from "../blueprint";

const fixedKeys = Object.keys(fixedLabels) as (keyof Fixed)[];

export function WeekBudget({ items, fixed = {}, save }: {
  items: Action[];
  fixed?: Fixed;
  save: (value: Fixed) => boolean;
}) {
  const [draft, setDraft] = useState<Partial<Record<keyof Fixed, string>>>({});
  const [saved, setSaved] = useState(false);
  const values: Fixed = { ...fixed };
  for (const key of fixedKeys) {
    const input = draft[key];
    if (input === "") delete values[key];
    else if (input !== undefined) values[key] = Number(input);
  }
  const result = budget(items, values);
  return <details className="week-budget">
    <summary>我的一周 · 168 小时</summary>
    <p>填写每周固定安排，预览目标能否排下。每段时间只算一次，已列为目标的工作等时段无需重复填写。</p>
    <form onSubmit={e => {
      e.preventDefault();
      if (save(values)) { setSaved(true); setDraft({}); }
    }}>
      <div className="today-pair">
        {fixedKeys.map(key => <label key={key}>{fixedLabels[key]}
          <input type="number" step="0.1" min="0" max="168" placeholder="小时 / 周"
            value={draft[key] ?? fixed[key] ?? ""}
            onChange={e => { setSaved(false); setDraft({ ...draft, [key]: e.target.value }); }} />
        </label>)}
      </div>
      {items.map(item => <div className="week-row" key={item.goal}>
        <span>{goals[item.goal].title}</span>
        <span>{item.unplanned ? "未计入" : `${item.actual} → ${item.target} 小时`}</span>
        <small>{gap(item)}</small>
      </div>)}
      <div aria-live="polite">
        {(["current", "target"] as const).map(key => {
          const left = result[key];
          return <div key={key} className="hour-row">
            <div className="today-line">
              <span>{key === "current" ? "当前" : "按目标安排"}</span>
              <strong className={left < 0 ? "over" : ""}>
                {left < 0 ? "超出" : "未分配"} {Math.abs(left)} 小时
              </strong>
            </div>
            <progress aria-label={key === "current" ? "当前时长" : "目标时长"}
              max={168} value={Math.min(168, 168 - left)} />
          </div>;
        })}
        <p>只统计已填时段。{result.skipped ? `另有 ${result.skipped} 项未设置时长。` : ""}
          {result.target < 0 ? "可以先检查时间是否重叠，再缩小一个目标。" :
            "未分配时间也可以留给休息和意外安排。"}</p>
      </div>
      <button className="btn-secondary">保存时间安排</button>
      {saved && <span role="status"> 已保存</span>}
    </form>
  </details>;
}
