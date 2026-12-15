import { enabled, pull } from "./Sync";
import { useState } from "react";
import { limit, restore, seal, snapshot, unseal, type Snapshot } from "../backup";
import { createSession, saveSession, type UserSession } from "../auth";
import { spaceId } from "../space";

function password(form: FormData) {
  const value = String(form.get("secret"));
  if (value.trim().length < 8 || value !== form.get("repeat")) {
    throw new Error("请两次输入相同的口令，至少 8 位。");
  }
  return value;
}

function Secret({ label }: { label: string }) {
  return <>
    <label>{label}<input name="secret" type="password" autoComplete="new-password"
      placeholder="至少 8 位" minLength={8} required /></label>
    <label>再次输入{label}<input name="repeat" type="password" autoComplete="new-password" required /></label>
  </>;
}

export function ExportBackup({ space, saved }: { space: string; saved: boolean }) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function download(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setBusy(true);
    setMessage("");
    try {
      const secret = password(new FormData(form));
      const data = snapshot(space);
      const file = await seal(data, secret);
      const link = document.createElement("a");
      link.href = URL.createObjectURL(file);
      link.download = "BEARING-" + data.created.replace(/[:.]/g, "-") + ".bearing";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 60000);
      form.reset();
      setMessage("已发起下载，请检查下载目录。换设备时在登录页选择「从备份恢复」。");
    } catch (error) {
      setMessage(error instanceof Error && error.name === "Error" ? error.message :
        "备份失败，请检查已保存的数据和浏览器权限。");
    } finally {
      setBusy(false);
    }
  }
  return <details className="backup today-more">
    <summary>下载加密备份</summary>
    <p>包含此空间已保存的画像、蓝图、日记、坐标、指标、关注方向、节点反馈和领航计划。未保存的草稿不会导出。</p>
    <p>使用独立的备份口令，遗忘后无法恢复。只有下载文件经过加密，本机存储仍为明文。</p>
    <form onSubmit={download}>
      <fieldset disabled={busy || !saved}>
        <Secret label="备份口令" />
        <button className="btn-primary">{busy ? "加密中…" : "下载备份文件"}</button>
      </fieldset>
    </form>
    <p role="status">{message}</p>
  </details>;
}

export function ImportBackup({ onLogin }: { onLogin: (user: UserSession) => void }) {
  const [remote, setRemote] = useState(false);
  const [data, setData] = useState<Snapshot>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setMessage("");
    try {
      if (!data && remote) {
        setData(await pull(String(form.get("token")).trim(), String(form.get("unlock"))));
      } else if (!data) {
        const file = form.get("file");
        if (!(file instanceof File) || !file.size || file.size > limit) {
          throw new Error("请选择不超过 32 MB 的备份文件。");
        }
        setData(await unseal(new Uint8Array(await file.arrayBuffer()), String(form.get("unlock"))));
      } else {
        const name = String(form.get("nickname")).trim();
        if (!name) throw new Error("请输入新空间昵称。");
        const id = await spaceId(name, password(form));
        restore(id, data);
        const session = createSession(name, id);
        saveSession(session);
        onLogin(session);
      }
    } catch (err) {
      setMessage(err instanceof Error && err.name === "Error" ? err.message :
        "无法恢复，请检查文件和存储权限。");
    } finally {
      setBusy(false);
    }
  }

  return <details className="backup today-more" onToggle={e => {
    if (!e.currentTarget.open && !busy) {
      setData(undefined);
      setMessage("");
      e.currentTarget.querySelector("form")?.reset();
    }
  }}>
    <summary>从备份恢复</summary>
    <form key={data ? "restore" : "unlock"} onSubmit={submit}>
      <fieldset disabled={busy}>
        {data ? <>
          <p>备份时间 {new Date(data.created).toLocaleString("zh-CN")}<br />
            日记 {data.journal.length} 天 · 坐标 {data.state.journey.points.length} 个 ·
            {data.blueprint ? "含蓝图" : "无蓝图"}</p>
          <p>只写入新空间，不覆盖已有数据。恢复后的本机数据为明文。</p>
          <label>新空间昵称<input name="nickname" maxLength={24} required /></label>
          <Secret label="新空间口令" />
          <button className="btn-primary">确认恢复并进入</button>
          <button type="button" className="btn-ghost" onClick={() => {
            setData(undefined);
            setMessage("");
          }}>重选文件</button>
        </> : <>
          {enabled && <label><input type="checkbox" style={{width:"auto"}} checked={remote}
            onChange={e => setRemote(e.target.checked)} />从服务器恢复</label>}
          {remote ? <label>同步密钥<input name="token" type="password" autoComplete="off" required /></label> :
            <label>备份文件<input type="file" name="file" accept=".bearing" required /></label>}
          <label>解锁备份口令<input type="password" name="unlock" autoComplete="off" required /></label>
          <button className="btn-primary">验证并预览</button>
        </>}
      </fieldset>
      {busy && <p role="status">正在处理…</p>}
      {message && <p role="alert">{message}</p>}
    </form>
  </details>;
}
