import { PlaceEditor, placeStyle } from "./PlaceEditor";
import { useMemo, useState } from "react";
import {
  addVisitedPoint,
  sortJourneyPoints,
  type LifeJourneyState,
  type LifePoint,
} from "../life-journey";

export interface JourneyStripProps {
  journey: LifeJourneyState;
  onJourneyChange: (next: LifeJourneyState) => void;
}

function pointKindLabel(kind: LifePoint["kind"]): string {
  switch (kind) {
    case "birth":
      return "A · 出生";
    case "visited":
      return "已到访";
    case "planned":
      return "计划中";
  }
}

export function JourneyStrip({ journey, onJourneyChange }: JourneyStripProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draftLabel, setDraftLabel] = useState("");

  const ordered = useMemo(
    () => sortJourneyPoints(journey.points),
    [journey.points]
  );

  const selected = ordered.find((p) => p.id === selectedId) ?? null;

  const handleAdd = () => {
    if (!draftLabel.trim()) return;
    const next = addVisitedPoint(journey, draftLabel);
    onJourneyChange(next);
    setSelectedId(next.points[next.points.length - 1].id);
    setDraftLabel("");
  };

  const toggleMostlyAtBirth = () => {
    onJourneyChange({
      ...journey,
      mostlyAtBirth: !journey.mostlyAtBirth,
    });
  };

  return (
    <section className="journey-panel" aria-labelledby="journey-heading">
      <h2 id="journey-heading">人生坐标</h2>
      <p className="journey-lede">
        地图记录<strong>对你有意义</strong>的地方：A 是起点，B、C、D 是你在意的经历与选择。
        一生只在 A 附近同样值得被看见。
      </p>

      {journey.mostlyAtBirth && ordered.length <= 1 ? (
        <div className="journey-empty" role="status">
          <span className="journey-empty-icon" aria-hidden>
            🌍
          </span>
          <p>一生在 A，也是完整轨迹。下方可标记「主要在 A」或添加 B 点。</p>
        </div>
      ) : null}

      <div className="earth" aria-label="人生地图">
        {ordered.map((p, i) => p.lat != null && p.lng != null &&
          <button type="button" key={p.id} aria-label={"定位 " + p.label}
            aria-pressed={p.id === selectedId} style={placeStyle(p.lat, p.lng)}
            onClick={() => setSelectedId(p.id)}>{i + 1}</button>)}
      </div>
      <p className="journey-lede">选择下方地点编辑回忆和年份。设置位置后，编号会出现在地图上。</p>
      <div
        className="journey-strip journey-strip--scroll"
        role="list"
        aria-label="人生坐标轨迹"
      >
        {ordered.map((point, index) => (
          <div className="journey-strip-item" role="listitem" key={point.id}>
            {index > 0 ? (
              <span
                className={`journey-connector${
                  point.kind === "planned" ? " journey-connector--dashed" : ""
                }`}
                aria-hidden
              />
            ) : null}
            <button
              type="button"
              className={`journey-pin journey-pin--${point.kind}${
                selectedId === point.id ? " journey-pin--selected" : ""
              }`}
              onClick={() =>
                setSelectedId((id) => (id === point.id ? null : point.id))
              }
              aria-pressed={selectedId === point.id}
            >
              <span className="journey-pin-dot" aria-hidden />
              <span className="journey-pin-label"><span aria-hidden>{index + 1} · </span><span>{point.label}</span></span>
              <span className="journey-pin-meta">
                {pointKindLabel(point.kind)}
                {point.yearStart ? ` · ${point.yearStart}` : ""}{point.yearEnd ? ` 至 ${point.yearEnd}` : ""}
              </span>
            </button>
          </div>
        ))}
      </div>

      <div className="journey-actions">
        <label className="journey-add">
          <span className="sr-only">新坐标名称</span>
          <input
            type="text"
            maxLength={100} placeholder="添加 B/D 点名称…"
            value={draftLabel}
            onChange={(e) => setDraftLabel(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") handleAdd();
            }}
          />
          <button type="button" className="btn-secondary" disabled={!draftLabel.trim()} onClick={handleAdd}>
            添加坐标
          </button>
        </label>
        <button
          type="button"
          className="btn-ghost"
          onClick={toggleMostlyAtBirth}
          aria-pressed={journey.mostlyAtBirth}
        >
          {journey.mostlyAtBirth ? "取消「主要在 A」" : "标记一生主要在 A"}
        </button>
      </div>

      {selected ? (
        <PlaceEditor point={selected} key={selected.id} close={() => setSelectedId(null)}
          save={updated => {
            onJourneyChange({ ...journey, points: journey.points.map(p => p.id === updated.id ? updated : p) });
            setSelectedId(null);
          }}
          remove={() => {
            onJourneyChange({ ...journey, points: journey.points.filter(p => p.id !== selected.id) });
            setSelectedId(null);
          }} />
      ) : null}
    </section>
  );
}
