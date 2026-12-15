import { useState } from "react";
import { estimate, validScenario, type Decision, type Scenario } from "../planning";

const fields = {
  income: "每月到手收入（元）", expenses: "每月总支出（元）", hours: "每日工作小时",
  commute: "每日往返分钟", days: "每月工作天数", cost: "一次性成本（元）",
};
const names = Object.keys(fields) as (keyof Scenario)[];
const examples: Record<string, [number[], number[]]> = {
  换工作: [[15000, 9000, 8, 30, 22, 0], [20000, 10000, 10, 120, 22, 5000]],
  换城市: [[15000, 10000, 8, 80, 22, 0], [13000, 6500, 8, 30, 22, 12000]],
  离职休整: [[15000, 9000, 8, 60, 22, 0], [0, 8000, 0, 0, 0, 2000]],
};
function scenario(values: number[]) {
  return Object.fromEntries(names.map((k, i) => [k, values[i]])) as unknown as Scenario;
}
function example(title: string) {
  const [a, b] = examples[title];
  return { title, current: scenario(a), next: scenario(b), reserve: 50000, date: "" };
}
const fmt = (value: number) => value.toLocaleString("zh-CN", { maximumFractionDigits: 2 });

function Results({ item }: { item: Decision }) {
  const a = estimate(item.current, item.reserve);
  const b = estimate(item.next, item.reserve);
  const rows = [
    ["月结余（元）", fmt(a.net), fmt(b.net)],
    ["每月工作含通勤（小时）", fmt(a.hours), fmt(b.hours)],
    ["含通勤时薪（元）", ...[a,b].map(v => v.hourly === null ? "—" : fmt(v.hourly))],
    ["首年净结余（元）", fmt(a.year), fmt(b.year)],
    ["储备可支撑（月）", ...[a,b].map(v => v.available < 0 ? "初始不足" : v.runway === null ? "无月缺口" : fmt(v.runway))],
  ];
  return <div className="decision-result" aria-live="polite">
    <h3>首年净结余{b.year === a.year ? "相同" : (b.year > a.year ? "多 " : "少 ") + fmt(Math.abs(b.year - a.year)) + " 元"}</h3>
    <p>方案 B 每月工作与通勤{b.hours === a.hours ? "时间不变" : (b.hours > a.hours ? "多占用 " : "节省 ") + fmt(Math.abs(b.hours-a.hours)) + " 小时"}。</p>
    <table><thead><tr><th>对比</th><th>当前 A</th><th>方案 B</th></tr></thead>
      <tbody>{rows.map(([title,x,y]) => <tr key={title}><th>{title}</th><td>{x}</td><td>{y}</td></tr>)}</tbody>
    </table>
    <p>首年按 12 个月收入减支出，再扣一次性成本。储备先扣一次性成本，再按每月缺口估算。实际收入与支出可能变化，请另行考虑风险和生活偏好。</p>
  </div>;
}

export function Decisions({ today, list, update }: {
  today: string; list: Decision[]; update: (list: Decision[]) => void;
}) {
  const [draft, setDraft] = useState(() => example("换工作"));
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<Decision>();
  const [error, setError] = useState("");
  function load(item: Decision) {
    setDraft(item);
    setRevision(revision + 1);
    setResult(item.date ? item : undefined);
    setError("");
  }
  return <details className="tool-card">
    <summary>人生决策模拟器</summary>
    <p>选一个示例，替换成自己的数字。只有点击存档才会保存。</p>
    {Object.keys(examples).map(title => <button className="btn-ghost" key={title} onClick={() => load(example(title))}>{title}</button>)}
    <form className="life-form" key={revision} onChange={() => setResult(undefined)} onSubmit={e => {
      e.preventDefault();
      const form = new FormData(e.currentTarget);
      const read = (id: string) => scenario(names.map(k => Number(form.get(id+k))));
      const item = { title: String(form.get("title")).trim(), reserve: Number(form.get("reserve")),
        current: read("current"), next: read("next"), date: today };
      if (!item.title || !validScenario(item.current) || !validScenario(item.next)) {
        setError("请填写名称，且每天工作与通勤合计不能超过 24 小时。");
        return;
      }
      setError("");
      setResult(item);
    }}>
      <label>决策名称<input required maxLength={60} name="title" defaultValue={draft.title} /></label>
      <label>可用储备（元）<input required type="number" min="0" max="10000000000" step=".01" name="reserve" defaultValue={draft.reserve} /></label>
      {names.map(k => <div key={k}>{fields[k]}<div className="today-pair">
        {(["current", "next"] as const).map(id => <label key={id}>{id === "current" ? "当前 A" : "方案 B"}
          <input type="number" required name={id+k} aria-label={(id === "current" ? "A " : "B ") + fields[k]}
            min="0" max={k === "days" ? 31 : k === "hours" ? 24 : k === "commute" ? 1440 : 1e10}
            step={k === "days" ? 1 : 0.01} defaultValue={draft[id][k]} /></label>)}
      </div></div>)}
      <button className="btn-primary">比较两个方案</button>
      {error && <p role="alert">{error}</p>}
    </form>
    {result && <><Results item={result} />
      <button className="btn-secondary" disabled={list.includes(result)} onClick={() => update([result, ...list])}>
        {list.includes(result) ? "已加入档案" : "存入决策档案"}</button></>}
    {list.map((item, i) => <div className="today-line" key={i}>
      <button className="btn-ghost" onClick={() => load(item)}>{item.date} · {item.title}</button>
      <button className="btn-ghost" onClick={() => {
        if (confirm("删除此决策档案？")) update(list.filter((_, index) => index !== i));
      }}>删除档案</button>
    </div>)}
  </details>;
}
