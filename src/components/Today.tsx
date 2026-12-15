import { useState } from "react";
import { gap, goals, readBlueprint, type Blueprint, type Goal } from "../blueprint";
import { blueprintKey } from "../space";
import { groupTasks, type NavigatorPlan } from "../goal-navigator";

interface Props {
  space: string;
  today: string;
  plan: NavigatorPlan | null;
  openPlan: () => void;
  openJournal: () => void;
}

export function Today({ space, today, plan, openPlan, openJournal }: Props) {
  const key = blueprintKey(space);
  const [profile, setProfile] = useState(() => {
    try { return readBlueprint(key); } catch { return undefined; }
  });
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState("");
  const [goal, setGoal] = useState<Goal>(profile?.goal ?? "free");
  const task = plan && groupTasks(plan, new Date()).today[0];
  const done = profile?.completed === today;

  function save(next: Blueprint) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      setProfile(next);
      setEditing(false);
      setError("");
    } catch {
      setError("未能保存蓝图，请检查本机存储空间。");
    }
  }

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const text = (name: string) => String(data.get(name) ?? "").trim();
    const action = text("action") || goals[goal].step;
    save({
      city: text("city"), role: text("role"), vision: text("vision"), goal,
      actual: Number(text("actual")), target: Number(text("target")), action,
      completed: profile?.goal === goal && profile.action === action ? profile.completed : "",
    });
  }

  return (
    <section className="today-card" aria-label="今日与蓝图">
      <div className="today-line">
        <small>BEARING　/　{today.split("-").join(".")}</small>
        {profile !== undefined && !editing &&
          <button className="btn-ghost" onClick={() => {
            setGoal(profile?.goal ?? "free");
            setEditing(true);
          }}>{profile ? "编辑画像与蓝图" : "创建蓝图"}</button>}
      </div>
      {profile === undefined && <p role="alert">蓝图无法读取，已保留原数据。</p>}
      {editing ? (
        <form onSubmit={submit}>
          <h1>你想怎样度过一周？</h1>
          <p>从一件想改变的事开始。城市、身份与愿景可以留空。</p>
          <div className="today-pair">
            <label>所在城市<input name="city" defaultValue={profile?.city} maxLength={32} /></label>
            <label>当前身份<input name="role" placeholder="如 自由职业" defaultValue={profile?.role} maxLength={32} /></label>
          </div>
          <label>我希望的生活<input name="vision" defaultValue={profile?.vision}
            placeholder="如 每周有两个晚上留给家人" maxLength={100} /></label>
          <label>本阶段最想改善的方向
            <select value={goal} onChange={e => setGoal(e.target.value as Goal)}>
              {Object.entries(goals).map(([id, item]) => <option key={id} value={id}>{item.title}</option>)}
            </select>
          </label>
          <div key={goal}>
            <div className="today-pair">
              <label>当前小时 / 周<input name="actual" required type="number" min="0" max="168" step="0.1"
                defaultValue={profile?.goal === goal ? profile.actual : ""} /></label>
              <label>目标小时 / 周<input name="target" required type="number" min="0" max="168" step="0.1"
                defaultValue={profile?.goal === goal ? profile.target : ""} /></label>
            </div>
            <label>每日小行动<input name="action" maxLength={90}
              defaultValue={profile?.goal === goal ? profile.action : goals[goal].step} /></label>
            <p>可改写为适合自己的行动。每天重新开始，完成后不会自动修改每周时长。</p>
          </div>
          <button className="btn-primary">保存蓝图</button>{" "}
          <button type="button" className="btn-ghost" onClick={() => setEditing(false)}>取消</button>
        </form>
      ) : profile ? (
        <>
          <p>{[profile.city, profile.role].filter(Boolean).join(" · ")}</p>
          <h1>{profile.vision || goals[profile.goal].title}</h1>
          <div className="today-pair today-hours">
            <div>当前 · {goals[profile.goal].title}<strong>{profile.actual} h</strong></div>
            <div>每周目标<strong>{profile.target} h</strong></div>
          </div>
          <p>{gap(profile)} · 按填写的时长计算</p>
          <div className="today-step">
            <small>今日行动</small>
            <h2>{profile.action}</h2>
            <button className="btn-primary" aria-pressed={done}
              onClick={() => save({ ...profile, completed: done ? "" : today })}>
              {done ? "已完成 · 撤销" : "标记完成"}
            </button>{" "}
            <button className="btn-ghost" onClick={openJournal}>记下感受</button>
          </div>
        </>
      ) : (
        <>
          <h1>把时间留给重要的事</h1>
          <p>选一个方向，比较现在和理想的一周，再为今天留一个小行动。</p>
          <button className="btn-primary" onClick={openJournal}>先记下今天</button>
        </>
      )}
      {error && <p role="alert">{error}</p>}
      {plan && <button className="today-plan" onClick={openPlan}>
        领航　{task ? (task.completed ? "今日焦点已完成" : task.label) : "本轮已完成"}　›
      </button>}
    </section>
  );
}
