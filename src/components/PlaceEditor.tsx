import { useState } from "react";
import type { LifePoint } from "../life-journey";

export function PlaceEditor({ point, save, remove, close }: {
  point: LifePoint;
  save: (p: LifePoint) => void;
  remove: () => void;
  close: () => void;
}) {
  const [lat, setLat] = useState(point.lat?.toString() ?? "");
  const [lng, setLng] = useState(point.lng?.toString() ?? "");
  const [error, setError] = useState("");
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const text = (key: string) => String(data.get(key) ?? "").trim();
    const yearStart = Number(text("from")) || undefined;
    const yearEnd = Number(text("to")) || undefined;
    if (!text("label")) return setError("请填写地点名称。");
    if (yearStart && yearEnd && yearEnd < yearStart) return setError("结束年份不能早于开始年份。");
    if (!!lat !== !!lng) return setError("经纬度需要一起填写，也可以都留空。");
    save({ ...point, label: text("label"), yearStart, yearEnd,
      kind: point.kind === "birth" ? "birth" : text("kind") === "planned" ? "planned" : "visited",
      lat: lat ? Number(lat) : undefined, lng: lng ? Number(lng) : undefined,
      memorySnippet: text("memory") });
  }
  return <form className="life-form journey-detail" onSubmit={submit} aria-label="坐标详情">
    <label>地点名称<input name="label" required maxLength={100} defaultValue={point.label} /></label>
    {point.kind !== "birth" && <label>经历类型<select name="kind" defaultValue={point.kind}>
      <option value="visited">已到访</option><option value="planned">计划中</option>
    </select></label>}
    <div className="today-pair">
      <label>开始年份<input name="from" type="number" min="1" max="9999" defaultValue={point.yearStart} /></label>
      <label>结束年份<input name="to" type="number" min="1" max="9999" defaultValue={point.yearEnd} /></label>
    </div>
    <label>回忆或计划<textarea name="memory" rows={3} maxLength={500} defaultValue={point.memorySnippet} /></label>
    <p>点地图粗略定位，或手填经纬度。位置可以留空，不会请求设备定位。</p>
    <div className="earth pick" onClick={e => {
      const rect = e.currentTarget.getBoundingClientRect();
      setLng(((e.clientX - rect.left) / rect.width * 360 - 180).toFixed(2));
      setLat((90 - (e.clientY - rect.top) / rect.height * 180).toFixed(2));
    }}>
      {lat && lng && <i style={placeStyle(Number(lat), Number(lng))} />}
    </div>
    <div className="today-pair">
      <label>纬度<input type="number" min="-90" max="90" step="any" value={lat} onChange={e => setLat(e.target.value)} /></label>
      <label>经度<input type="number" min="-180" max="180" step="any" value={lng} onChange={e => setLng(e.target.value)} /></label>
    </div>
    {error && <p role="alert">{error}</p>}
    <button className="btn-primary">保存坐标</button>
    <button className="btn-ghost" type="button" onClick={close}>取消</button>
    {point.kind !== "birth" && <button className="btn-ghost" type="button" onClick={() => {
      if (window.confirm("删除这个地点及其回忆？")) remove();
    }}>删除坐标</button>}
  </form>;
}

export function placeStyle(lat: number, lng: number) {
  return { left: (lng + 180) / 3.6 + "%", top: (90 - lat) / 1.8 + "%" };
}
