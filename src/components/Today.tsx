import { useEffect, useState } from "react";
import { actions, goals, gap, history, readBlueprint, replaceActions, toggleDay,
  type Blueprint, type Goal, type Action } from "../blueprint";
import { blueprintKey } from "../space";
import { groupTasks, type NavigatorPlan } from "../goal-navigator";
import { lastWeek } from "../journal";
import { WeekBudget } from "./WeekBudget";

interface Props {
  space: string;
  onProfile?: (profile: Blueprint | null | undefined) => void;
  today: string;
  plan: NavigatorPlan | null;
  openPlan: () => void;
  openJournal: () => void;
}

const choices = Object.keys(goals) as Goal[];
const starters = [
  ["exercise", "散步 5 分钟", "晚饭后"],
  ["study", "读两页书", "睡前"],
  ["family", "和家人聊一会儿", "放下手机后"],
] as const;

export function Today({ space, onProfile, today, plan, openPlan, openJournal }: Props) {
  const key = blueprintKey(space);
  const [profile, setProfile] = useState(() => {
    try { return readBlueprint(key); } catch { return undefined; }
  });
  useEffect(() => { onProfile?.(profile); }, [profile, onProfile]);
  const [editing, setEditing] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [goal, setGoal] = useState<Goal>(profile?.goal ?? "free");
  const task = plan && groupTasks(plan, new Date()).today[0];
  const items = profile ? actions(profile) : [];
  const selected = editing === null ? undefined : items[editing];
  const sameGoal = selected?.goal === goal ? selected : undefined;
  const available = choices.filter(id => !items.some(item => item.goal === id));
  const week = lastWeek(today);
  const dates = new Set(items.flatMap(history));
  const count = week.filter(day => dates.has(day)).length;
  const completed = items.filter(item => history(item).includes(today)).length;

  function save(next: Blueprint) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setProfile(next);
      setEditing(null);
      setError("");
      return true;
    } catch {
      setError("未能保存蓝图，请检查本机存储空间。");
      return false;
    }
  }

  function edit(index: number) {
    setGoal(items[index]?.goal ?? available[0]);
    setEditing(index);
    setError("");
    requestAnimationFrame(() => document.getElementById("goal-form")?.scrollIntoView());
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (editing === null) return;
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? "").trim();
    if (!!text("actual") !== !!text("target")) {
      setError("请同时填写当前与目标时长，或将两项都留空。");
      return;
    }
    if (selected && !sameGoal && history(selected).length &&
        !window.confirm("更换方向后，原行动将归档到回顾中。继续吗？")) return;
    const next: Action = {
      goal, action: text("action") || goals[goal].step, cue: text("cue"),
      actual: Number(text("actual")), target: Number(text("target")),
      unplanned: !text("actual"), completed: sameGoal?.completed ?? "", days: sameGoal ? history(sameGoal) : [],
    };
    items[editing] = next;
    const base = profile ?? { ...next, city: "", role: "", vision: "" };
    save(replaceActions({ ...base, city: text("city"), role: text("role"), vision: text("vision") }, items));
  }

  return (
    <section className="today-card" aria-label="今日与蓝图">
      <div className="today-line">
        <small>BEARING　/　{today.split("-").join(".")}</small>
        {profile !== undefined && editing === null &&
          <button className="btn-ghost" onClick={() => edit(0)}>
            {profile ? "编辑画像与蓝图" : "创建蓝图"}
          </button>}
      </div>
      {profile === undefined ? <p role="alert">蓝图无法读取，已保留原数据。</p> : editing !== null ? (
        <form id="goal-form" onSubmit={submit}>
          <h1>{selected ? "调整目标" : "从一个小行动开始"}</h1>
          <label>目标方向
            <select value={goal} onChange={e => setGoal(e.target.value as Goal)}>
              {(selected ? [selected.goal, ...available] : available).map(id =>
                <option key={id} value={id}>{goals[id].title}</option>)}
            </select>
          </label>
          <label>什么时候做？（选填）<input key={"cue-" + goal} name="cue" defaultValue={sameGoal?.cue}
            placeholder="如 晚饭后、通勤时" maxLength={30} /></label>
          <label>每日小行动<input key={goal} name="action" maxLength={90}
            defaultValue={sameGoal?.action ?? goals[goal].step} /></label>
          <p>时长可以稍后填写。勾选行动只记录完成日期，不会改变每周时长。</p>
          <div className="today-pair" key={goal}>
            <label>当前小时 / 周<input name="actual" type="number" min="0" max="168" step="0.1"
              defaultValue={sameGoal?.unplanned ? "" : sameGoal?.actual} /></label>
            <label>目标小时 / 周<input name="target" type="number" min="0" max="168" step="0.1"
              defaultValue={sameGoal?.unplanned ? "" : sameGoal?.target} /></label>
          </div>
          <div className="today-pair">
            <label>所在城市<input name="city" defaultValue={profile?.city} maxLength={32} /></label>
            <label>当前身份<input name="role" placeholder="如 自由职业" defaultValue={profile?.role} maxLength={32} /></label>
          </div>
          <label>我希望的生活<input name="vision" defaultValue={profile?.vision}
            placeholder="如 每周有两个晚上留给家人" maxLength={100} /></label>
          <button className="btn-primary">保存蓝图</button>{" "}
          <button type="button" className="btn-ghost" onClick={() => { setEditing(null); setError(""); }}>取消</button>
          {profile && selected && items.length > 1 && <button type="button" className="btn-ghost"
            onClick={() => {
              if (window.confirm("从今日移除此目标？过去的完成记录将保留在回顾中。")) {
                save(replaceActions(profile, items.filter((_, i) => i !== editing)));
              }
            }}>移除目标</button>}
        </form>
      ) : profile ? (
        <>
          <p>{[profile.city, profile.role].filter(Boolean).join(" · ")}</p>
          <h1>{profile.vision || "今天的小行动"}</h1>
          <div className="today-line" aria-live="polite">
            <strong>今日已完成 {completed} / {items.length}</strong>
            <small>近 7 天行动了 {count} 天</small>
          </div>
          <div className="week-dots">
            {week.map(date => <span key={date} aria-label={date + (dates.has(date) ? " 有行动" : " 未记录")}
              className={dates.has(date) ? "did" : ""}>{date === today ? "今" : Number(date.slice(-2))}</span>)}
          </div>
          {completed === items.length ? <p>今天的行动都完成了，给自己留点空闲吧。</p> :
            count === 0 && dates.size > 0 ? <p>欢迎回来。从今天挑一件就好，不用补打卡。</p> : null}
          {items.map((item, index) => {
            const completedDates = new Set(history(item));
            const done = completedDates.has(today);
            const activeDays = week.filter(day => completedDates.has(day)).length;
            return <div className="today-step" key={item.goal}>
              <div className="today-line">
                <small>{goals[item.goal].title}{item.cue && " · " + item.cue}</small>
                <button className="btn-ghost" aria-label={"编辑" + goals[item.goal].title}
                  onClick={() => edit(index)}>编辑</button>
              </div>
              <h2>{item.action}</h2>
              {items.length > 1 && <small>这项行动近 7 天做了 {activeDays} 天</small>}
              {!item.unplanned && <p>{item.actual} → {item.target} 小时 / 周 · {gap(item)}</p>}
              <button className={done ? "btn-secondary" : "btn-primary"} aria-pressed={done}
                onClick={() => save(replaceActions(profile, items.map((a, i) =>
                  i === index ? toggleDay(a, today) : a)))}>
                {done ? "已完成 · 撤销" : "标记完成"}
              </button>
            </div>;
          })}
          <div className="today-line action-links">
            {available.length > 0 && <button className="btn-ghost" onClick={() => edit(items.length)}>＋ 添加目标</button>}
            <button className="btn-ghost" onClick={openJournal}>记下感受</button>
          </div>
          <WeekBudget items={items} fixed={profile.fixed} save={fixed => save({ ...profile, fixed })} />
        </>
      ) : (
        <>
          <h1>今天想给自己留几分钟？</h1>
          <p>选一件小事加入今天，随时可以调整。</p>
          {starters.map(([id, action, cue]) =>
            <button className="starter" key={id} onClick={() => save({
              city: "", role: "", vision: "", goal: id, action, cue,
              actual: 0, target: 0, unplanned: true, completed: "",
            })}><small>{cue}</small> {action}<span aria-hidden>＋</span></button>)}
          <button className="btn-ghost" onClick={openJournal}>先记下今天</button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {plan && <button className="today-plan" onClick={openPlan}>
        领航　{task ? (task.completed ? "今日焦点已完成" : task.label) : "本轮已完成"}　›
      </button>}
    </section>
  );
}
