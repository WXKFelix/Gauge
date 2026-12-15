import { validPlanning } from "./planning";
import { validIntentions } from "./weekly";
import { blueprintKey, journalKey, stateKey } from "./space";
import { parseBlueprint, type Blueprint } from "./blueprint";
import { validEntry, type Entry } from "./journal";
import { isPlan, type PersistedAppState } from "./storage";
import { FOCUS_AREAS } from "./user-focus";

export interface Snapshot {
  created: string;
  state: PersistedAppState;
  journal: Entry[];
  blueprint: Blueprint | null;
}

function validate(data: Snapshot) {
  const { state, journal, blueprint, created } = data;
  const { inputs, journey, navigatorPlan, focusAreas, advisorFeedback } = state;
  if ((state.planning !== undefined && !validPlanning(state.planning)) ||
      (state.intentions !== undefined && !validIntentions(state.intentions)) ||
      state.version !== 1 || typeof created !== "string" || !Number.isFinite(Date.parse(created)) ||
      !inputs || !validEntry({ date: "2000-01-01", note: "", inputs }) ||
      typeof journey.mostlyAtBirth !== "boolean" || !Array.isArray(journey.points) ||
      !journey.points.some(p => p.kind === "birth") ||
      !journey.points.every(p => typeof p.id === "string" && typeof p.label === "string" &&
        ["birth", "visited", "planned"].includes(p.kind) && typeof p.createdAt === "string" &&
        [p.lat, p.lng, p.yearStart, p.yearEnd].every(n => n === undefined || Number.isFinite(n)) &&
        (p.memorySnippet === undefined || typeof p.memorySnippet === "string")) ||
      !Array.isArray(focusAreas) || !focusAreas.length ||
      !focusAreas.every(id => FOCUS_AREAS.some(a => a.id === id)) ||
      !Array.isArray(advisorFeedback) || !advisorFeedback.every(f =>
        typeof f.helpful === "boolean" && [f.bundleId, f.optionId, f.at].every(v => typeof v === "string")) ||
      (navigatorPlan !== null && !isPlan(navigatorPlan)) ||
      !Array.isArray(journal) || !journal.every(validEntry) ||
      new Set(journal.map(e => e.date)).size !== journal.length) {
    throw new Error("空间数据不完整或格式不正确。");
  }
  if (blueprint !== null) parseBlueprint(JSON.stringify(blueprint));
  return data;
}

export function snapshot(id: string): Snapshot {
  return validate({
    created: new Date().toISOString(),
    state: JSON.parse(localStorage.getItem(stateKey(id)) ?? "null"),
    journal: JSON.parse(localStorage.getItem(journalKey(id)) ?? "[]"),
    blueprint: JSON.parse(localStorage.getItem(blueprintKey(id)) ?? "null"),
  });
}

// Write the login marker last. Never replace an existing workspace.
export function restore(id: string, data: Snapshot) {
  validate(data);
  const rows: [string, unknown][] = [
    [journalKey(id), data.journal],
    [blueprintKey(id), data.blueprint],
    [stateKey(id), data.state],
  ];
  if (rows.some(([key]) => localStorage.getItem(key) !== null)) {
    throw new Error("该空间已存在，请换一个昵称或空间口令。原空间未改动。");
  }
  const written: string[] = [];
  try {
    for (const [key, value] of rows) {
      if (value === null) continue;
      localStorage.setItem(key, JSON.stringify(value));
      written.push(key);
    }
  } catch {
    for (const key of written) localStorage.removeItem(key);
    throw new Error("无法写入，请检查浏览器存储权限和可用空间。");
  }
}

export const limit = 32 * 1024 * 1024;
const header = new TextEncoder().encode("BEARING1");

async function derive(password: string, salt: Uint8Array<ArrayBuffer>) {
  const raw = new TextEncoder().encode(password);
  const key = await crypto.subtle.importKey("raw", raw, "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt, iterations: 600000, hash: "SHA-256" },
    key, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]
  );
}

export async function seal(data: Snapshot, password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = new TextEncoder().encode(JSON.stringify(validate(data)));
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv, additionalData: header },
    await derive(password, salt), plain);
  const file = new Blob([header, salt, iv, encrypted], { type: "application/octet-stream" });
  if (file.size > limit) throw new Error("备份超出大小限制。");
  return file;
}

export async function unseal(bytes: Uint8Array<ArrayBuffer>, password: string): Promise<Snapshot> {
  if (bytes.length < 52 || bytes.length > limit || !header.every((b, i) => bytes[i] === b)) {
    throw new Error("请选择 BEARING 加密备份文件（最大 32 MB）。");
  }
  try {
    const key = await derive(password, bytes.slice(8, 24));
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytes.slice(24, 36), additionalData: header }, key, bytes.slice(36)
    );
    return validate(JSON.parse(new TextDecoder().decode(plain)));
  } catch {
    throw new Error("备份口令不正确或文件已损坏。没有写入数据。");
  }
}
