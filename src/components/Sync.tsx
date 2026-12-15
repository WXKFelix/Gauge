import { useState } from "react";
import { seal, snapshot, unseal, type Snapshot } from "../backup";

export const enabled = !!document.querySelector('meta[name="bearing-sync"]');

async function request(token: string, method: string, version?: string, body?: Blob) {
  if (!/^[a-f0-9]{64}$/.test(token)) throw new Error("请输入服务端生成的 64 位同步密钥。");
  const headers = new Headers({ Authorization: "Bearer " + token });
  if (version) headers.set("If-Match", version);
  const response = await fetch("/api/snapshot", {
    headers, method, body, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(30000),
  });
  if (response.status === 401) throw new Error("同步密钥不正确。");
  if (response.status === 412) throw new Error("其他设备刚更新了备份，请先检查最新版本。");
  if (!response.ok) throw new Error("服务不可用，请稍后重试。");
  return response;
}

export async function pull(token: string, secret: string): Promise<Snapshot> {
  const response = await request(token, "GET");
  if (response.status === 204) throw new Error("此账号还没有备份。");
  return unseal(new Uint8Array(await response.arrayBuffer()), secret);
}

export function Sync({ space }: { space: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  if (!enabled) return null;
  async function transfer(form: HTMLFormElement, remove: boolean) {
    const values = new FormData(form);
    const token = String(values.get("token")).trim();
    const secret = String(values.get("password"));
    setBusy(true);
    setMessage("");
    try {
      if (!remove && (secret.trim().length < 8 || secret !== values.get("repeatSync"))) {
        throw new Error("请两次输入相同的备份口令，至少 8 位。");
      }
      const status = await request(token, "HEAD");
      const version = status.headers.get("etag");
      if (!version) throw new Error("未取得版本，请稍后重试。");
      if (remove && status.status === 204) throw new Error("服务端没有备份。");
      if (!confirm(remove ? "只删除此同步账号的服务端备份？" :
        status.status === 200 ? "将覆盖服务端的上一份备份，不会自动合并。确认继续？" :
          "将此空间已保存的数据加密并上传到当前站点的服务器？")) return;
      await request(token, remove ? "DELETE" : "PUT", version,
        remove ? undefined : await seal(snapshot(space), secret));
      form.reset();
      setMessage(remove ? "服务端备份已删除。" : "加密备份已上传。另一台设备可在登录页从服务器恢复。");
    } catch (e) {
      setMessage(e instanceof Error && e.name === "Error" ? e.message : "同步失败，请检查连接和本地数据。");
    } finally {
      setBusy(false);
    }
  }
  return <details className="tool-card">
    <summary>跨设备同步 · 手动</summary>
    <p>服务端仅保留一个加密版本，不能合并。同步密钥由管理员签发，持有者可覆盖或删除备份。请另设备份口令。</p>
    <form className="life-form" onSubmit={e => { e.preventDefault(); void transfer(e.currentTarget, false); }}>
      <label>同步密钥<input type="password" autoComplete="off" name="token" required /></label>
      <label>同步备份口令<input type="password" autoComplete="new-password" name="password" required /></label>
      <label>确认同步口令<input type="password" autoComplete="new-password" name="repeatSync" required /></label>
      <button disabled={busy} className="btn-primary">加密上传</button>
      <button disabled={busy} type="button" className="btn-ghost"
        onClick={e => void transfer(e.currentTarget.form!, true)}>删除服务端备份</button>
    </form>
    <span role="status">{message}</span>
  </details>;
}
