import { useState } from "react";
import type { NodeAdviceBundle, NodeAdviceOption } from "../life-advice-types";
import type { AdvisorFeedback } from "../life-journey";
import { KeyNodeTimeline } from "./KeyNodeTimeline";

const EFFECT_LABEL: Record<string, string> = {
  up: "↑",
  down: "↓",
  neutral: "→",
};

const METRIC_LABEL: Record<string, string> = {
  workload: "工作量",
  dopamineIndex: "体验指数",
  assets: "资产",
  wardrobeUtilization: "生活利用",
  outfitSatisfaction: "穿搭满意",
};

function AdviceBlock({
  bundle,
  onFeedback,
  onActivatePlan,
  heading,
}: {
  bundle: NodeAdviceBundle;
  onFeedback: (feedback: Omit<AdvisorFeedback, "at">) => void;
  onActivatePlan?: (option: NodeAdviceOption) => void;
  heading?: string;
}) {
  return (
    <div className="advice-block">
      {heading ? <h3 className="advice-block-title">{heading}</h3> : null}
      {bundle.nodeLabel ? (
        <p className="advisor-node-label">{bundle.nodeLabel}</p>
      ) : null}
      <p className="advisor-reason">{bundle.reason}</p>
      <ul className="advisor-options">
        {bundle.options.map((opt) => (
          <li
            key={opt.id}
            className={`advisor-card${
              opt.tier === "optimal" ? " advisor-card--optimal" : ""
            }`}
          >
            {opt.tier === "optimal" ? (
              <span className="advisor-optimal-badge">推荐最优解</span>
            ) : null}
            <h4 className="advisor-card-title">{opt.title}</h4>
            <ol>
              {opt.steps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ol>
            <dl className="advisor-effects">
              {Object.entries(opt.effects).map(([key, effect]) => (
                <div key={key}>
                  <dt>{METRIC_LABEL[key] ?? key}</dt>
                  <dd aria-label={`${METRIC_LABEL[key] ?? key} ${effect}`}>
                    {EFFECT_LABEL[effect ?? "neutral"]}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="advisor-risk">{opt.riskNote}</p>
            <div className="advisor-card-actions">
              {onActivatePlan ? (
                <button
                  type="button"
                  className="btn-primary advisor-activate"
                  onClick={() => onActivatePlan(opt)}
                >
                  纳入领航
                </button>
              ) : null}
              <button
                type="button"
                className="btn-secondary"
                onClick={() =>
                  onFeedback({
                    bundleId: bundle.id,
                    optionId: opt.id,
                    helpful: true,
                  })
                }
              >
                有帮助
              </button>
              <button
                type="button"
                className="btn-ghost"
                onClick={() =>
                  onFeedback({
                    bundleId: bundle.id,
                    optionId: opt.id,
                    helpful: false,
                  })
                }
              >
                暂不采纳
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export interface NodeAdvicePanelProps {
  primary: NodeAdviceBundle | null;
  milestone: NodeAdviceBundle | null;
  urgent: NodeAdviceBundle | null;
  onFeedback: (feedback: Omit<AdvisorFeedback, "at">) => void;
  onActivatePlan?: (bundle: NodeAdviceBundle, option: NodeAdviceOption) => void;
  age: number;
}

export function NodeAdvicePanel({
  primary,
  milestone,
  urgent,
  onFeedback,
  onActivatePlan,
  age,
}: NodeAdvicePanelProps) {
  const [topic, setTopic] = useState("");
  const handleActivate = onActivatePlan
    ? (option: NodeAdviceOption) => {
        if (primary) onActivatePlan(primary, option);
      }
    : undefined;
  const showMilestoneAlso =
    urgent != null &&
    milestone != null &&
    urgent.id !== milestone.id;

  return (
    <section className="advisor-panel" aria-labelledby="advisor-heading">
      <h2 id="advisor-heading">关键节点 · 最优解</h2>
      <details className="tool-card">
        <summary>自主选择 · 关系与身心</summary>
        {topics.map(item => <button key={item.id} className="btn-ghost" aria-pressed={topic === item.id}
          onClick={() => setTopic(topic === item.id ? "" : item.id)}>{item.nodeLabel}</button>)}
        {topics.filter(item => item.id === topic).map(item =>
          <AdviceBlock key={item.id} bundle={item} onFeedback={onFeedback}
            onActivatePlan={onActivatePlan ? option => onActivatePlan(item, option) : undefined} />)}
      </details>
      <KeyNodeTimeline age={age} />
      {!primary ? (
        <p className="advisor-empty" role="status">
          当前暂无方案。请在「指标」调节年龄或自评滑块；换城类节点需添加计划坐标。
        </p>
      ) : (
        <>
          <AdviceBlock
            bundle={primary}
            onFeedback={onFeedback}
            onActivatePlan={handleActivate}
            heading={urgent ? "优先 · 状态预警最优解" : "当前窗口 · 人生节点最优解"}
          />
          {showMilestoneAlso && milestone ? (
            <AdviceBlock
              bundle={milestone}
              onFeedback={onFeedback}
              onActivatePlan={
                onActivatePlan
                  ? (option) => onActivatePlan(milestone, option)
                  : undefined
              }
              heading="并行参考 · 年龄关键节点"
            />
          ) : null}
          <p className="advisor-disclaimer">
            「最优解」为当前数据下的推荐路径，非唯一标准答案；不替代专业心理、医疗或财务建议。
          </p>
        </>
      )}
    </section>
  );
}

const topics: NodeAdviceBundle[] = [
  {
    id: "relationship", nodeLabel: "重要关系", stageId: "work", triggeredAt: "",
    reason: "面对相处或生活安排的变化，可以先了解彼此最在意的事。",
    options: [
      { id: "relation-talk", title: "约一次不被打断的对话", tier: "optimal",
        steps: ["先确认对方愿意交谈", "各自说出一件需要和一条边界", "约定一项可撤回的小调整"],
        riskNote: "如果感到不安全，先暂停对话，联系可信赖的人。", effects: {} },
      { id: "relation-reflect", title: "先独立梳理", tier: "alternative",
        steps: ["写下自己的需要", "列出能接受与不能接受的选择"],
        riskNote: "给自己留出思考时间，不用立刻决定。", effects: {} },
    ],
  },
  {
    id: "recovery", nodeLabel: "身心负荷", stageId: "work", triggeredAt: "",
    reason: "如果近期感到疲惫，可先减少一项负担，或准备寻求专业支持。",
    options: [
      { id: "recovery-rest", title: "给休息留出空间", tier: "optimal",
        steps: ["找出一件可推迟的非必要事务", "安排一段休息时间", "回顾精力变化"],
        riskNote: "持续不适请咨询专业人员。", effects: { workload: "down" } },
      { id: "recovery-help", title: "寻求支持", tier: "alternative",
        steps: ["记录困扰和持续时间", "联系合适的专业人员或可信赖的人"],
        riskNote: "如有紧急危险，请立即联系当地急救服务。", effects: {} },
    ],
  },
];
