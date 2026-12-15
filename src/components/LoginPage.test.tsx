import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { LoginPage } from "./LoginPage";
import * as space from "../space";
import { loadSession } from "../auth";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

it("requires a passphrase before opening a workspace", () => {
  const login = vi.fn();
  render(<LoginPage onLogin={login} />);
  fireEvent.click(screen.getByText("进入 BEARING"));
  expect(screen.getByRole("alert")).toHaveTextContent("口令");
  expect(login).not.toHaveBeenCalled();
});

it("never creates a workspace on a failed login and can explicitly create one", async () => {
  vi.spyOn(space, "spaceId").mockResolvedValue("a".repeat(64));
  const login = vi.fn();
  render(<LoginPage onLogin={login} />);
  fireEvent.change(screen.getByLabelText("昵称或姓名"), { target: { value: "林" } });
  fireEvent.change(screen.getByLabelText("空间口令"), { target: { value: "test-only-pass" } });
  fireEvent.click(screen.getByText("进入 BEARING"));
  expect(await screen.findByRole("alert")).toHaveTextContent("未找到");
  expect(localStorage.length).toBe(0);
  fireEvent.click(screen.getByText(/首次使用/));
  fireEvent.click(screen.getByText("创建并进入"));
  await waitFor(() => expect(login).toHaveBeenCalledOnce());
  expect(loadSession()?.displayName).toBe("林");
  expect(JSON.stringify(localStorage)).not.toContain("test-only-pass");
});
