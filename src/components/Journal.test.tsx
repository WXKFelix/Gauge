import { afterEach, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { DEFAULT_QUANTIFIED_LIFE as inputs } from "../quantified-life";
import { lastWeek, readEntries, writeEntry } from "../journal";
import { Journal } from "./Journal";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

const date = "2026-01-02";

it("includes seven local dates across a year boundary", () => {
  expect(lastWeek(date)).toEqual([
    "2025-12-27", "2025-12-28", "2025-12-29", "2025-12-30",
    "2025-12-31", "2026-01-01", date,
  ]);
});

it("distinguishes a note from a score of zero and preserves the snapshot on edits", () => {
  const props = { today: date, inputs: { ...inputs, workload: 0 }, space: "林", focusAreas: ["health" as const] };
  const { rerender } = render(<Journal {...props} />);
  const box = screen.getByPlaceholderText(/恢复/);
  fireEvent.change(box, { target: { value: "散步" } });
  fireEvent.click(screen.getByText("保存今日记录"));
  expect(screen.getAllByText("—")).toHaveLength(7);
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByText("更新今日记录"));
  rerender(<Journal {...props} inputs={inputs} />);
  fireEvent.change(box, { target: { value: "公园散步" } });
  fireEvent.click(screen.getByText("更新今日记录"));
  expect(screen.getByText("0", { selector: ".journal-chart span" })).toBeInTheDocument();
  expect(screen.getByText("全部记录 · 1 天")).toBeInTheDocument();
});

it("keeps other dates and names intact when deleting", () => {
  const entry = { date, note: "一天" };
  writeEntry("a", date, entry);
  writeEntry("b", date, entry);
  writeEntry("a", "2026-01-01", { ...entry, date: "2026-01-01" });
  expect(writeEntry("a", date).map(e => e.date)).toEqual(["2026-01-01"]);
  expect(readEntries("b")).toEqual([entry]);
});

it("does not overwrite a damaged journal", () => {
  localStorage.setItem("a", "[null]");
  expect(() => writeEntry("a", date)).toThrow();
  expect(localStorage.getItem("a")).toBe("[null]");
});

it("reports failed saves without discarding the draft", () => {
  render(<Journal today={date} inputs={inputs} space="林" focusAreas={[]} />);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error(); });
  fireEvent.change(screen.getByRole("textbox"), { target: { value: "散步" } });
  fireEvent.click(screen.getByText("保存今日记录"));
  expect(screen.getByRole("status")).toHaveTextContent("保存失败");
  expect(screen.getByRole("textbox")).toHaveValue("散步");
});

it("carries forward weights without copying scores or rewriting past entries", () => {
  const key = "bearing:journal:林";
  const past = { date: "2026-01-01", note: "", ratings: { body: { score: 4, weight: 3 } } };
  writeEntry(key, past.date, past);
  render(<Journal today={date} inputs={inputs} space="林" focusAreas={[]} />);
  expect(screen.getByText("保存今日记录")).toBeDisabled();
  fireEvent.click(screen.getByRole("button", { name: "0" }));
  expect(screen.getByLabelText("身体健康权重")).toHaveValue("3");
  fireEvent.change(screen.getByLabelText("身体健康权重"), { target: { value: "2" } });
  fireEvent.click(screen.getByText("保存今日记录"));
  expect(readEntries(key)).toEqual([
    { date, note: "", ratings: { body: { score: 0, weight: 2 } } }, past
  ]);
  expect(screen.getByText(/身体健康从 4 到 0/)).toBeInTheDocument();
});
