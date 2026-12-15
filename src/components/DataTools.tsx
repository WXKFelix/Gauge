import { useState } from "react";
import { snapshot } from "../backup";
import { blueprintKey, journalKey, stateKey } from "../space";
import { dimensions, keys } from "../dimensions";

function cell(text: string) {
  const safe = /^[\s]*[=+@-]/.test(text) ? "'" + text : text;
  return '"' + safe.split('"').join('""') + '"';
}

export function DataTools({ space, logout }: { space: string; logout: () => void }) {
  const [message, setMessage] = useState("");
  function download(csv: boolean) {
    if (!confirm("文件未加密，含私人记录。确认下载到此设备？")) return;
    try {
      const data = snapshot(space);
      const rows = [["日期", "日记", ...keys.map(key => dimensions[key][0])],
        ...data.journal.map(e => [e.date, e.note, ...keys.map(key => String(e.ratings?.[key]?.score ?? ""))])];
      const content = csv ? "\ufeff" + rows.map(row => row.map(cell).join(",")).join("\r\n") :
        JSON.stringify(data, null, 2);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([content], { type: csv ? "text/csv" : "application/json" }));
      a.download = "BEARING-" + data.created.slice(0,10) + (csv ? ".csv" : ".json");
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      setMessage("已发起下载，请妥善保管。");
    } catch {
      setMessage("读取失败，未导出。");
    }
  }
  function erase() {
    if (prompt("将永久清除当前本地空间，包括日记与蓝图。其他空间、旧版数据和备份不受影响。请输入「删除当前空间」确认。") !== "删除当前空间") return;
    try {
      [journalKey, blueprintKey, stateKey].forEach(key => localStorage.removeItem(key(space)));
      logout();
    } catch {
      setMessage("清除未完成，请检查浏览器权限。");
    }
  }
  return <details className="tool-card">
    <summary>隐私与数据管理</summary>
    <p>明文文件适合自行分析。换设备请使用上方加密备份。请勿在共用设备上保存敏感内容。</p>
    <button className="btn-secondary" onClick={() => download(false)}>导出完整 JSON</button>
    <button className="btn-secondary" onClick={() => download(true)}>导出日记 CSV</button>
    <button className="btn-ghost" onClick={erase}>清除当前空间</button>
    <p role="status">{message}</p>
  </details>;
}
