import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { Today } from "./Today";
import { readBlueprint } from "../blueprint";
import { blueprintKey } from "../space";

const props = { space: "test", plan: null, openPlan: () => {}, openJournal: () => {} };
afterEach(() => localStorage.clear());

it("starts with one tap, counts days without streak pressure and welcomes a return", () => {
  const { rerender } = render(<Today {...props} today="2026-01-01" />);
  fireEvent.click(screen.getByText(/散步 5 分钟/));
  expect(readBlueprint(blueprintKey("test"))?.unplanned).toBe(true);
  fireEvent.click(screen.getByText("标记完成"));
  expect(screen.getByText("近 7 天行动了 1 天")).toBeInTheDocument();
  rerender(<Today {...props} today="2026-01-03" />);
  expect(screen.getByText("今日已完成 0 / 1")).toBeInTheDocument();
  fireEvent.click(screen.getByText("标记完成"));
  expect(screen.getByText("近 7 天行动了 2 天")).toBeInTheDocument();
  rerender(<Today {...props} today="2026-01-10" />);
  expect(screen.getByText(/不用补打卡/)).toBeInTheDocument();
});

it("prevents saving a partial weekly estimate", () => {
  render(<Today {...props} today="2026-01-01" />);
  fireEvent.click(screen.getByText("创建蓝图"));
  fireEvent.change(screen.getByLabelText("当前小时 / 周"), { target: { value: "4" } });
  fireEvent.click(screen.getByText("保存蓝图"));
  expect(screen.getByRole("alert")).toHaveTextContent("同时填写");
  expect(readBlueprint(blueprintKey("test"))).toBeNull();
});
