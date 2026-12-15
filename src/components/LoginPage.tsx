import { ImportBackup } from "./Backup";
import { openSpace, spaceId } from "../space";
import { useState } from "react";
import { createSession, saveSession, type UserSession } from "../auth";
import { Logo } from "./Logo";

export interface LoginPageProps {
  onLogin: (session: UserSession) => void;
}

export function LoginPage({ onLogin }: LoginPageProps) {
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);

  const [password, setPassword] = useState("");
  const [create, setCreate] = useState(false);
  const [migrate, setMigrate] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    const nickname = name.trim();
    if (!nickname || password.trim().length < 8) {
      setError("请输入昵称和至少 8 位的口令。");
      return;
    }
    setLoading(true);
    try {
      if (!crypto.subtle) throw new Error("请通过 HTTPS 或 localhost 打开。");
      const id = await spaceId(nickname, password);
      openSpace(id, nickname, create, migrate);
      const session = createSession(nickname, id);
      saveSession(session);
      onLogin(session);
    } catch (err) {
      setError(err instanceof Error && err.name === "Error" ? err.message :
        "无法打开本机数据，请检查存储权限、空间或旧数据格式。");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-screen">
      <div className="login-orb login-orb--a" aria-hidden />
      <div className="login-orb login-orb--b" aria-hidden />
      <div className="login-grid" aria-hidden />

      <main className="login-card">
        <Logo size={96} showWordmark className="logo-brand--center login-hero-logo" />

        <form className="login-form" onSubmit={submit}>
          <input
            className="login-input"
            type="text"
            placeholder="昵称或姓名"
            aria-label="昵称或姓名"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="nickname"
            maxLength={24}
          />
          <input type="password" className="login-input" aria-label="空间口令"
            placeholder="空间口令（至少 8 位）" value={password}
            autoComplete={create ? "new-password" : "current-password"}
            onChange={e => setPassword(e.target.value)} />
          {create && <label className="space-info">
            <input type="checkbox" checked={migrate} onChange={e => setMigrate(e.target.checked)} />
            我确认旧版共享数据和同名日记属于我，复制到新空间
          </label>}
          <span className="space-info">仅保存在此浏览器，数据未加密。请使用独立口令，遗忘后无法在应用内找回。</span>
          {error && <span role="alert">{error}</span>}
          <button type="submit" className="login-submit" disabled={loading}>
            {loading ? "正在进入…" : create ? "创建并进入" : "进入 BEARING"}
          </button>
          <button type="button" className="btn-ghost" disabled={loading}
            onClick={() => { setCreate(!create); setError(""); setMigrate(false); }}>
            {create ? "进入已有空间" : "首次使用或升级 · 创建本地空间"}
          </button>
        </form>
        <ImportBackup onLogin={onLogin} />
      </main>
    </div>
  );
}
