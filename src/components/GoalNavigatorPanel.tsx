import type { NavigatorPlan, NavigatorTask } from "../goal-navigator";
import {
  confidenceLabel,
  planProgressPercent,
  groupTasks,
  toggleNavigatorTask,
} from "../goal-navigator";

export interface GoalNavigatorPanelProps {
  plan: NavigatorPlan | null;
  onPlanChange: (plan: NavigatorPlan | null) => void;
  onOpenNodes?: () => void;
}

function TaskList({
  tasks,
  title,
  onToggle,
}: {
  tasks: NavigatorTask[];
  title: string;
  onToggle: (taskId: string) => void;
}) {
  if (!tasks.length) return null;
  return (
    <div className="navigator-block">
      <h3 className="navigator-block-title">{title}</h3>
      <ul className="navigator-tasks">
        {tasks.map((task) => (
          <li key={task.id}>
            <label className="navigator-task">
              <input
                type="checkbox"
                checked={task.completed}
                onChange={() => onToggle(task.id)}
              />
              <span
                className={
                  task.completed ? "navigator-task-label--done" : undefined
                }
              >
                {task.label}
              </span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function GoalNavigatorPanel({
  plan,
  onPlanChange,
  onOpenNodes,
}: GoalNavigatorPanelProps) {
  if (!plan) {
    return (
      <section className="navigator-panel" aria-labelledby="navigator-heading">
        <h2 id="navigator-heading">目标领航</h2>
        <p className="navigator-lede">
          系统年龄节点为默认人生蓝图。在「节点」页对推荐最优解点「纳入领航」，这里会出现今日与本周行动。
        </p>
        {onOpenNodes ? (
          <button type="button" className="btn-secondary" onClick={onOpenNodes}>
            前往节点
          </button>
        ) : null}
      </section>
    );
  }

  const now = new Date();
  const groups = groupTasks(plan, now);
  const progress = planProgressPercent(plan);

  const toggle = (taskId: string) => {
    onPlanChange(toggleNavigatorTask(plan, taskId));
  };

  return (
    <section className="navigator-panel" aria-labelledby="navigator-heading">
      <h2 id="navigator-heading">目标领航</h2>
      {plan.nodeLabel ? (
        <p className="navigator-node">{plan.nodeLabel}</p>
      ) : null}
      <p className="navigator-plan-title">{plan.title}</p>

      <div className="navigator-progress" aria-label={`执行进度 ${progress}%`}>
        <div className="navigator-progress-bar" role="progressbar" aria-label="执行进度" aria-valuenow={progress}>
          <div
            className="navigator-progress-fill"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="navigator-progress-meta">
          执行进度 <strong>{progress}%</strong> · 节点置信度{" "}
          <strong>{confidenceLabel(progress)}</strong>
        </p>
      </div>

      <p className="navigator-progress-meta" aria-live="polite">
        {now.toLocaleDateString("zh-CN", { month: "long", day: "numeric", weekday: "short" })}
        {" · "}本周完成 {groups.weeklyCount} 步
      </p>
      {progress === 100 ? (
        <p className="navigator-node">本轮已完成！可以回到节点，选择下一步。</p>
      ) : groups.today[0]?.completed ? (
        <p className="navigator-node">今日焦点已完成，明天将自动安排下一步。</p>
      ) : null}
      <TaskList tasks={groups.today} title="今日焦点" onToggle={toggle} />
      <TaskList tasks={groups.week} title="本周步骤" onToggle={toggle} />
      <TaskList tasks={groups.history} title="已完成记录" onToggle={toggle} />

      <button
        type="button"
        className="btn-ghost navigator-clear"
        onClick={() => {
          if (window.confirm("结束本轮领航并清除进度？")) onPlanChange(null);
        }}
      >
        结束本轮领航
      </button>
    </section>
  );
}
