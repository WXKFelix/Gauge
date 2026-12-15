import { Sync } from "./components/Sync";
import { DataTools } from "./components/DataTools";
import { Review } from "./components/Review";
import { Decisions } from "./components/Decisions";
import { Quarter, WeightEditor } from "./components/Quarter";
import { emptyPlanning, standard, type Weights } from "./planning";
import { DailySummary } from "./components/Dimensions";
import { Weekly } from "./components/Weekly";
import { reportActions, type Blueprint } from "./blueprint";
import { monday } from "./weekly";
import { ExportBackup } from "./components/Backup";
import { Journal } from "./components/Journal";
import { localDate, type Entry } from "./journal";
import { useLocalDay } from "./useLocalDay";
import { useEffect, useMemo, useState } from "react";
import type { UserSession } from "./auth";
import { AppTabBar, type AppTabId } from "./components/AppTabBar";
import { GoalNavigatorPanel } from "./components/GoalNavigatorPanel";
import { FocusPicker } from "./components/FocusPicker";
import { Gauge } from "./components/Gauge";
import { HeroMeaningCard } from "./components/HeroMeaningCard";
import { HomeNodeTeaser } from "./components/HomeNodeTeaser";
import { Today } from "./components/Today";
import { stateKey } from "./space";
import { JourneyStrip } from "./components/JourneyStrip";
import { Logo } from "./components/Logo";
import { MetricSliders } from "./components/MetricSliders";
import { NodeAdvicePanel } from "./components/NodeAdvicePanel";
import { QuickMetricRow } from "./components/QuickMetricRow";
import { useGaugeSize } from "./hooks/useGaugeSize";
import { METRIC_HELP } from "./metric-copy";
import {
  resolveAllNodeAdvice,
} from "./life-journey";
import {
  buildQuantifiedLifeSnapshot,
} from "./quantified-life";
import {
  createPlanFromOption,
  planProgressPercent,
  groupTasks,
} from "./goal-navigator";
import type { NodeAdviceBundle, NodeAdviceOption } from "./life-advice-types";
import {
  loadPersistedState,
  savePersistedState,
} from "./storage";

export interface MainAppProps {
  session: UserSession;
  onLogout: () => void;
}

export function MainApp({ session, onLogout }: MainAppProps) {
  const [tab, setTab] = useState<AppTabId>("home");
  const key = stateKey(session.space);
  useEffect(() => { window.scrollTo(0, 0); }, [tab]);
  const [initial] = useState(() => loadPersistedState(key));
  const [inputs, setInputs] = useState(initial.inputs);
  const [journey, setJourney] = useState(initial.journey);
  const [advisorFeedback, setAdvisorFeedback] = useState(initial.advisorFeedback);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);
  const [focusAreas, setFocusAreas] = useState(initial.focusAreas);
  const [navigatorPlan, setNavigatorPlan] = useState(initial.navigatorPlan);

  const gaugeSize = useGaugeSize("default");
  const heroGaugeSize = useGaugeSize("hero");

  const snapshot = useMemo(
    () => buildQuantifiedLifeSnapshot(inputs),
    [inputs]
  );

  const nodeAdvice = useMemo(
    () => resolveAllNodeAdvice({ snapshot, journey }),
    [snapshot, journey]
  );

  const [planning, setPlanning] = useState(initial.planning ?? emptyPlanning);
  const weights = inputs.weights ?? standard;
  function apply(weights: Weights) {
    setInputs(old => ({ ...old, weights }));
    setFeedbackToast("已更新意义分权重");
  }
  const [intentions, setIntentions] = useState(initial.intentions ?? {});
  const [saved, setSaved] = useState(true);
  useEffect(() => {
    setSaved(savePersistedState({
      version: 1,
      inputs,
      journey,
      advisorFeedback,
      focusAreas,
      navigatorPlan,
      intentions,
      planning,
    }, key));
  }, [key, planning, intentions, inputs, journey, advisorFeedback, focusAreas, navigatorPlan]);

  const activateNavigatorPlan = (
    bundle: NodeAdviceBundle,
    option: NodeAdviceOption
  ) => {
    if (navigatorPlan?.sourceOptionId === option.id) {
      setTab("navigator");
      return;
    }
    if (navigatorPlan && !window.confirm("替换当前领航计划？原计划的进度将被清除。")) return;
    const plan = createPlanFromOption(bundle.id, bundle.nodeLabel, option);
    setNavigatorPlan(plan);
    setTab("navigator");
    setFeedbackToast("已纳入领航 · 今日焦点已就绪");
  };

  useLocalDay();
  const navigatorPendingToday =
    navigatorPlan != null &&
    groupTasks(navigatorPlan, new Date()).today.some((t) => !t.completed);

  const [entries, setEntries] = useState<Entry[] | null>([]);
  const [profile, setProfile] = useState<Blueprint | null>();
  const today = localDate(new Date());
  function openJournal() {
    setTab("metrics");
    requestAnimationFrame(() => {
      document.getElementById("daily-review")?.scrollIntoView({ block: "start" });
    });
  }

  useEffect(() => {
    if (!feedbackToast) return;
    const t = setTimeout(() => setFeedbackToast(null), 2400);
    return () => clearTimeout(t);
  }, [feedbackToast]);

  const gauges = [
    {
      key: "assets",
      label: "资产指数",
      value: snapshot.assets,
      min: 0,
      max: 100,
      unit: "分",
      warn: false,
    },
    {
      key: "workload",
      label: "工作量",
      value: snapshot.workload,
      min: 0,
      max: 100,
      unit: "分",
      warn: snapshot.workload >= 70,
    },
    {
      key: "dopamine",
      label: "体验指数",
      value: snapshot.dopamineIndex,
      min: 0,
      max: 100,
      unit: "分",
      warn: snapshot.dopamineIndex < 40,
    },
    {
      key: "wardrobeUtilization",
      label: "生活利用率",
      value: snapshot.wardrobeUtilization,
      min: 0,
      max: 100,
      unit: "%",
      warn: false,
    },
    {
      key: "outfitSatisfaction",
      label: "穿搭满意度",
      value: snapshot.outfitSatisfaction,
      min: 0,
      max: 100,
      unit: "分",
      warn: false,
    },
    {
      key: "meaning",
      label: "人生意义分",
      value: snapshot.meaningScore,
      min: 0,
      max: 100,
      unit: "分",
      warn: false,
    },
  ] as const;

  const hidden = planning.hidden ?? [];
  const quickMetrics = [
    {
      key: "assets",
      label: "资产",
      value: snapshot.assets,
      unit: "分",
    },
    {
      key: "workload",
      label: "工作量",
      value: snapshot.workload,
      unit: "分",
      warn: snapshot.workload >= 70,
    },
    {
      key: "dopamine",
      label: "体验指数",
      value: snapshot.dopamineIndex,
      unit: "分",
      warn: snapshot.dopamineIndex < 40,
    },
  ];

  return (
    <div className="app-shell">
      <header className="app-topbar">
        <div className="app-topbar-brand">
          <Logo size={40} />
          <div>
            <p className="app-topbar-title">BEARING</p>
            <p className="app-topbar-sub">{session.displayName}</p>
          </div>
        </div>
        <div className="app-topbar-actions">
          <button
            className="toggle toggle--compact"
            type="button"
            onClick={openJournal}
          >
            记今天
          </button>
          <button
            type="button"
            className="btn-ghost btn-logout"
            onClick={onLogout}
          >
            退出
          </button>
        </div>
      </header>

      <main className="app-main">
        {!saved && <p role="alert">无法保存到此设备。刷新前请检查浏览器存储权限或可用空间。</p>}
        <div
          id="panel-home"
          role="tabpanel"
          aria-labelledby="tab-home"
          hidden={tab !== "home"}
          className="tab-panel tab-panel--home"
        >
          <Today onProfile={setProfile} space={session.space} today={today} plan={navigatorPlan}
            openPlan={() => setTab("navigator")} openJournal={openJournal} />
          {profile !== undefined && <Weekly key={monday(today)} today={today}
            entries={entries} items={profile ? reportActions(profile) : []} saved={saved}
            intentions={intentions} onChange={setIntentions} />}
          <DailySummary ratings={entries?.find(e => e.date === today)?.ratings} open={() => {
            setTab("metrics");
            requestAnimationFrame(() => document.getElementById("dimensions")?.scrollIntoView());
          }} />
          {entries && <Review entries={entries} items={profile ? reportActions(profile) : []} today={today} />}
          <FocusPicker selected={focusAreas} onChange={setFocusAreas} />
          <details className="today-more">
            <summary>仪表与节点建议</summary>
            <p>初始年龄和分数是示例。请在「指标」按实际情况调整，分数仅供自我观察。</p>
          {!hidden.includes("meaning") && <HeroMeaningCard
            meaningScore={snapshot.meaningScore}
            stageLabel={snapshot.currentStage.label}
            stageProgress={snapshot.stageProgress}
            age={snapshot.age}
            gaugeSize={heroGaugeSize}
          />}
          <QuickMetricRow items={quickMetrics.filter(item => !hidden.includes(item.key))} />
          <HomeNodeTeaser
            bundle={nodeAdvice.primary}
            navigatorProgress={
              navigatorPlan ? planProgressPercent(navigatorPlan) : null
            }
            onOpenNodes={() => setTab("nodes")}
            onOpenNavigator={() => setTab("navigator")}
          />
          </details>
          <ExportBackup space={session.space} saved={saved} />
          {saved && <Sync space={session.space} />}
          <DataTools space={session.space} logout={onLogout} />
        </div>

        <div
          id="panel-navigator"
          role="tabpanel"
          aria-labelledby="tab-navigator"
          hidden={tab !== "navigator"}
          className="tab-panel"
        >
          <Quarter today={today} quarters={planning.quarters} weights={weights} apply={apply}
            update={quarters => setPlanning({ ...planning, quarters })} />
          <GoalNavigatorPanel
            plan={navigatorPlan}
            onPlanChange={setNavigatorPlan}
            onOpenNodes={() => setTab("nodes")}
          />
        </div>

        <div
          id="panel-journey"
          role="tabpanel"
          aria-labelledby="tab-journey"
          hidden={tab !== "journey"}
          className="tab-panel"
        >
          <JourneyStrip journey={journey} onJourneyChange={setJourney} />
        </div>

        <div
          id="panel-nodes"
          role="tabpanel"
          aria-labelledby="tab-nodes"
          hidden={tab !== "nodes"}
          className="tab-panel"
        >
          <Decisions today={today} list={planning.decisions}
            update={decisions => setPlanning({ ...planning, decisions })} />
          <NodeAdvicePanel
            age={snapshot.age}
            primary={nodeAdvice.primary}
            urgent={nodeAdvice.urgent}
            milestone={nodeAdvice.milestone}
            onActivatePlan={activateNavigatorPlan}
            onFeedback={(fb) => {
              setAdvisorFeedback((prev) => [
                ...prev,
                { ...fb, at: new Date().toISOString() },
              ]);
              setFeedbackToast(
                fb.helpful ? "已记录：这条建议有帮助" : "已记录：暂不采纳"
              );
            }}
          />
        </div>

        <div
          id="panel-metrics"
          role="tabpanel"
          aria-labelledby="tab-metrics"
          hidden={tab !== "metrics"}
          className="tab-panel"
        >
          <section className="concept-panel" aria-labelledby="concept-heading">
            <h2 id="concept-heading">阶段与指标</h2>
            <p>
              意义分按体验指数、生活利用率和穿搭满意度加权计算，当前比例为 {weights.join(" ∶ ")}，仅供自我观察。
            </p>
            <details className="tool-card">
              <summary>选择显示的仪表</summary>
              <p>隐藏仪表不改变计算或历史记录。</p>
              {gauges.map(item => <label key={item.key}>
                <input type="checkbox" checked={!hidden.includes(item.key)} onChange={e =>
                  setPlanning({ ...planning, hidden: e.target.checked ?
                    hidden.filter(key => key !== item.key) : [...hidden, item.key] })} /> {item.label}
              </label>)}
            </details>
            <WeightEditor value={weights} change={apply} />
            <dl className="stage-meta">
              <div>
                <dt>当前阶段</dt>
                <dd>{snapshot.currentStage.label}</dd>
              </div>
              <div>
                <dt>年龄</dt>
                <dd>
                  <label className="age-input">
                    <span className="sr-only">年龄</span>
                    <input
                      type="number"
                      aria-label="年龄"
                      min={0}
                      max={100}
                      inputMode="numeric"
                      value={inputs.age}
                      onChange={(e) =>
                        setInputs((prev) => ({
                          ...prev,
                          age: Math.min(100, Math.max(0, Number(e.target.value) || 0)),
                        }))
                      }
                    />
                    岁
                  </label>
                </dd>
              </div>
              <div>
                <dt>阶段进度</dt>
                <dd>{snapshot.stageProgress.toFixed(0)}%</dd>
              </div>
            </dl>
          </section>

          <div id="daily-review">
            <MetricSliders inputs={inputs} onChange={setInputs} />
            <Journal onEntries={setEntries} focusAreas={focusAreas} key={today} today={today} inputs={inputs} space={session.space} />
          </div>

          <section className="gauge-grid gauge-grid--metrics" aria-label="人生指标">
            {gauges.filter(m => !hidden.includes(m.key)).map((m) => (
              <div key={m.key} className="gauge-card-wrap">
                <Gauge
                  label={m.label}
                  value={m.value}
                  min={m.min}
                  max={m.max}
                  unit={m.unit}
                  warn={m.warn}
                  size={gaugeSize}
                />
                <p className="metric-help">{METRIC_HELP[m.key] ?? ""}</p>
              </div>
            ))}
          </section>
        </div>
      </main>

      {feedbackToast ? (
        <div className="toast" role="status">
          {feedbackToast}
        </div>
      ) : null}

      <AppTabBar
        active={tab}
        onChange={setTab}
        nodeBadge={nodeAdvice.primary != null}
        navigatorBadge={navigatorPendingToday}
      />
    </div>
  );
}
