import { afterEach, expect, it } from "vitest";
import { journalKey, openSpace, stateKey } from "./space";
import { readEntries } from "./journal";
import { defaultPersistedState, loadPersistedState, savePersistedState, STORAGE_KEY } from "./storage";
import { gap, readBlueprint, type Blueprint } from "./blueprint";

afterEach(() => localStorage.clear());

it("copies legacy data only when asked, without changing the original", () => {
  const old = defaultPersistedState();
  old.inputs.age = 41;
  savePersistedState(old);
  const note = { date: "2026-02-01", note: "日记" };
  localStorage.setItem("quantified-life:journal:v1:林", JSON.stringify([note]));
  openSpace("first", "林", true, false);
  openSpace("second", "林", true, true);
  expect(loadPersistedState(stateKey("first")).journey.points).toHaveLength(1);
  expect(readEntries(journalKey("first"))).toEqual([]);
  expect(loadPersistedState(stateKey("second")).inputs.age).toBe(41);
  expect(readEntries(journalKey("second"))).toEqual([note]);
  expect(localStorage.getItem(STORAGE_KEY)).toEqual(JSON.stringify(old));
  expect(() => openSpace("second", "林", true, false)).toThrow();
  expect(loadPersistedState(stateKey("second")).inputs.age).toBe(41);
});

it("does not silently ignore broken old journals during migration", () => {
  localStorage.setItem("quantified-life:journal:v1:林", "[null]");
  expect(() => openSpace("bad", "林", true, true)).toThrow();
  expect(localStorage.getItem(stateKey("bad"))).toBeNull();
});

it("uses an upper limit for work and a lower bound for personal time", () => {
  const plan: Blueprint = {
    city: "", role: "", vision: "", actual: 40.5, target: 35,
    goal: "work", action: "下班", completed: "",
  };
  expect(gap(plan)).toContain("减少 5.5");
  expect(gap({ ...plan, goal: "free" })).toBe("已达到目标");
  expect(gap({ ...plan, goal: "family", actual: 0 })).toContain("增加 35");
  localStorage.setItem("plan", JSON.stringify({ ...plan, target: 169 }));
  expect(() => readBlueprint("plan")).toThrow();
});
