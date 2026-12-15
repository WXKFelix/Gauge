import { readEntries } from "./journal";
import { STORAGE_KEY, defaultPersistedState, parsePersistedState } from "./storage";

export const stateKey = (id: string) => "bearing:state:" + id;
export const journalKey = (id: string) => "bearing:journal:" + id;
export const blueprintKey = (id: string) => "bearing:blueprint:" + id;

// The derived identifier separates local workspaces. Stored content is not encrypted.
export async function spaceId(name: string, password: string) {
  const encoder = new TextEncoder();
  const material = await crypto.subtle.importKey("raw", encoder.encode(password),
    "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({
    name: "PBKDF2", hash: "SHA-256", iterations: 600000,
    salt: encoder.encode("bearing:v1:" + name),
  }, material, 256);
  return Array.from(new Uint8Array(bits), n => n.toString(16).padStart(2, "0")).join("");
}

export function openSpace(id: string, name: string, create: boolean, migrate: boolean) {
  const key = stateKey(id);
  const existing = localStorage.getItem(key);
  if (!create) {
    if (!existing) throw new Error("本机未找到该空间，请核对昵称和口令。");
    if (JSON.parse(existing)?.version !== 1) throw new Error("数据版本无法读取，原件已保留。");
    return;
  }
  if (existing !== null || localStorage.getItem(journalKey(id)) !== null ||
      localStorage.getItem(blueprintKey(id)) !== null) {
    throw new Error("此空间已存在，请选择进入已有空间。");
  }
  const state = defaultPersistedState();
  state.journey.points = [{
    kind: "birth", id: "birth-a", label: "A · 我的起点", createdAt: new Date().toISOString(),
  }];
  const legacy = migrate ? localStorage.getItem(STORAGE_KEY) : null;
  const notes = migrate ? readEntries("quantified-life:journal:v1:" + name) : [];
  if (legacy && JSON.parse(legacy)?.version !== 1) throw new Error("旧数据无法识别，原件已保留。");
  const initial = legacy ? parsePersistedState(legacy) : state;
  localStorage.setItem(key, JSON.stringify(initial));
  try {
    if (notes.length) localStorage.setItem(journalKey(id), JSON.stringify(notes));
  } catch (error) {
    localStorage.removeItem(key);
    throw error;
  }
}
