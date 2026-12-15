import { useState } from "react";
import { dimensions, keys, summarize, type Dimension, type Ratings } from "../dimensions";

export function Dimensions({ value, previous, onChange }: {
  value: Ratings;
  previous?: Ratings;
  onChange: (next: Ratings) => void;
}) {
  const { average, rated } = summarize(value);
  const [active, setActive] = useState<Dimension>(rated[0] ?? summarize(previous).rated[0] ?? "body");
  const item = value[active];
  const [title, question] = dimensions[active];
  const weight = item?.weight ?? previous?.[active]?.weight ?? 1;

  return <div className="dimensions" id="dimensions">
    <h3>八维生活自评 <small>选填</small></h3>
    <p>只选想记录的方面。0 表示很不满意，10 表示非常满意，未选分数的维度不参与计算。</p>
    <div className="dim-options">
      {keys.map(key => <button key={key} type="button" aria-pressed={active === key}
        aria-label={dimensions[key][0]} onClick={() => setActive(key)}>
        {dimensions[key][0]} <b>{value[key]?.score ?? "·"}</b>
      </button>)}
    </div>
    <p>{question}</p>
    <div className="dim-scale" role="group" aria-label={title + "评分"}>
      {Array.from({ length: 11 }, (_, score) =>
        <button type="button" key={score} aria-pressed={item?.score === score}
          onClick={() => onChange({ ...value, [active]: { score, weight } })}>{score}</button>)}
    </div>
    {item && <div className="dim-weight">
      <label>重要程度 <select aria-label={title + "权重"} value={weight}
        onChange={e => onChange({ ...value, [active]: { ...item, weight: Number(e.target.value) } })}>
        <option value={1}>一般 ×1</option>
        <option value={2}>重要 ×2</option>
        <option value={3}>优先 ×3</option>
      </select></label>
      <button type="button" className="btn-ghost" onClick={() => {
        const next = { ...value };
        delete next[active];
        onChange(next);
      }}>清除此项</button>
    </div>}
    {average !== null && <p aria-live="polite">已选 {rated.length} 项 · 加权均分 {average} / 10</p>}
    <details><summary>分数怎么算？</summary>
      <p>每项评分乘以权重，相加后除以总权重。沿用上一次记录该项时的权重，分数每天重新填写。修改权重不影响以前的记录。</p>
    </details>
  </div>;
}

export function DailySummary({ ratings, open }: { ratings?: Ratings; open: () => void }) {
  const { average, rated, priority } = summarize(ratings);
  return <section className="metric-sliders dimensions" aria-label="今日生活自评">
    <h2>今天过得怎么样？</h2>
    {average === null ? <p>从一个方面开始，给今天的感受留个记录。</p> : <>
      <p>已记录 {rated.length} 项 · 加权均分 {average} / 10</p>
      {rated.map(key => <div key={key} className="dim-bar">
        <span>{dimensions[key][0]}</span>
        <meter min={0} max={10} value={ratings![key]!.score} aria-label={dimensions[key][0]} />
        <b>{ratings![key]!.score}</b>
      </div>)}
      {priority && <p>试试从「{dimensions[priority][0]}」开始：{dimensions[priority][2]}</p>}
      {priority && <small>从低于 6 分的项目中，优先提示距满分的差值乘以权重最大的一项。</small>}
    </>}
    <button className="btn-secondary" type="button" onClick={open}>
      {average === null ? "选择自评维度" : "调整今日自评"}
    </button>
  </section>;
}
