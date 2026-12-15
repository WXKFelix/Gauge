import { afterEach, expect, it, vi } from "vitest";
import { restore, snapshot, type Snapshot } from "./backup";
import { defaultPersistedState } from "./storage";
import { journalKey, stateKey } from "./space";

const data: Snapshot = {
  created: new Date().toISOString(),
  state: defaultPersistedState(),
  journal: [{ date: "2026-01-01", note: "元旦" }],
  blueprint: {
    city: "上海", role: "学生", vision: "阅读", goal: "study",
    actual: 2, target: 4, action: "读书", completed: "",
  },
};

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

it("copies a complete space without replacing an existing one", () => {
  restore("one", data);
  const { created, ...saved } = snapshot("one");
  expect(created).toBeTruthy();
  expect(saved).toEqual({ state: data.state, journal: data.journal, blueprint: data.blueprint });
  expect(() => restore("one", data)).toThrow(/已存在/);
  localStorage.setItem(journalKey("two"), "[]");
  expect(() => restore("two", data)).toThrow(/已存在/);
  expect(localStorage.getItem(stateKey("two"))).toBeNull();
});

it("rejects malformed records before writing any keys", () => {
  expect(() => restore("a", { ...data, journal: [...data.journal, ...data.journal] })).toThrow();
  expect(() => restore("a", { ...data, state: { ...data.state, focusAreas: [] } })).toThrow();
  expect(() => restore("a", { ...data, blueprint: { ...data.blueprint!, target: 200 } })).toThrow();
  expect(localStorage.length).toBe(0);
});

it("rolls back partial writes on storage failure", () => {
  const original = Storage.prototype.setItem;
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(function(this: Storage, key, value) {
    if (key === stateKey("a")) throw new DOMException("Quota exceeded");
    original.call(this, key, value);
  });
  expect(() => restore("a", data)).toThrow(/无法写入/);
  expect(localStorage.length).toBe(0);
});
