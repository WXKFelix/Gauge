import { useState } from "react";
import { factors, standard, type Weights, type Objective } from "../planning";

export function Quarter({ today, quarters, update, weights, apply }: {
  today: string; quarters: Record<string, Objective[]>; update: (next: Record<string, Objective[]>) => void;
  weights: Weights; apply: (next: Weights) => void;
}) {
  const current = today.slice(0,4) + "-Q" + Math.ceil(Number(today.slice(5,7)) / 3);
  const [selected, setSelected] = useState("");
  const period = selected || current;
  const items = quarters[period] ?? [];
  const [error, setError] = useState("");
  const suggested: Weights = [0,0,0];
  for (const item of items) suggested[item.factor] += item.weight;
  const sum = suggested.reduce((a,b) => a+b,0);
  const proposed = suggested.map(v => sum ? Math.round(100 * v / sum) : 0) as Weights;
  const save = (list: Objective[]) => update({ ...quarters, [period]: list });
  return <details className="tool-card">
    <summary>季度目标 · {current} · {quarters[current]?.length ?? 0} 项</summary>
    <label>查看季度 <select value={period} onChange={e => setSelected(e.target.value)}>
      {[...new Set([current, ...Object.keys(quarters)])].sort().reverse().map(key => <option key={key}>{key}</option>)}
    </select></label>
    <p>每季最多三项。进度由你更新。优先级用于建议意义分的权重，只有主动应用后才会改变仪表。</p>
    {items.map((item,i) => <div className="objective" key={i}>
      <strong>{item.title}</strong>
      <p>{factors[item.factor]} · 优先级 {item.weight} · 已完成 {item.progress}%</p>
      <input type="range" aria-label={item.title + "进度"} min="0" max="100" value={item.progress}
        onChange={e => save(items.map((v,j) => i === j ? { ...v, progress: Number(e.target.value) } : v))} />
      <button className="btn-ghost" onClick={() => {
        if (confirm("删除这项季度目标？")) save(items.filter((_,j) => i !== j));
      }}>删除目标</button>
    </div>)}
    {period === current && items.length < 3 && <form className="life-form" onSubmit={e => {
      e.preventDefault();
      const form = new FormData(e.currentTarget);
      const title = String(form.get("title")).trim();
      if (!title || items.some(o => o.title === title)) return setError("请填写不同的目标名称。");
      save([...items, { title, factor: Number(form.get("factor")), weight: Number(form.get("priority")), progress: 0 }]);
      setError("");
      e.currentTarget.reset();
    }}>
      <label>本季想达成什么？<input required name="title" maxLength={80} placeholder="例如，读完三本书" /></label>
      <div className="today-pair">
        <label>关联指标<select name="factor">{factors.map((v,i) => <option key={v} value={i}>{v}</option>)}</select></label>
        <label>优先级<select name="priority">{[1,2,3].map(v => <option key={v}>{v}</option>)}</select></label>
      </div>
      <button className="btn-primary">添加季度目标</button>
      {error && <p role="alert">{error}</p>}
    </form>}
    {sum > 0 && period === current && <>
      <p>建议比例 · {proposed.join(" ∶ ")}（{factors.join(" / ")}）</p>
      <button className="btn-secondary" onClick={() => apply(proposed)}>应用目标权重</button>
    </>}
    <p>当前意义分权重 · {weights.join(" ∶ ")}，可在「指标」单独调节。</p>
  </details>;
}

export function WeightEditor({ value, change }: { value: Weights; change: (v: Weights) => void }) {
  const total = value.reduce((a,b) => a+b,0);
  return <details className="tool-card">
    <summary>调整意义分权重</summary>
    <p>按三项权重总和归一化，至少保留一项。体验指数由资产与工作量估算，不测量生理指标。只影响当前仪表与之后保存的记录。</p>
    {factors.map((title,i) => <label key={title}>{title} · {Math.round(value[i]*100/total)}%
      <input aria-label={title + "权重"} type="range" min={total === value[i] ? 1 : 0} max="100" value={value[i]}
        onChange={e => {
          const next: Weights = [...value];
          next[i] = Number(e.target.value);
          change(next);
        }} /></label>)}
    <button className="btn-ghost" onClick={() => change(standard)}>恢复默认权重</button>
  </details>;
}
