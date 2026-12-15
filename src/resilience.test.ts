import { act, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useLocalDay } from "./useLocalDay";
import { loadSession, saveSession, createSession, clearSession } from "./auth";
import { loadPersistedState, savePersistedState } from "./storage";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it("refreshes an open page at midnight and releases the timer", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 0, 4, 23, 59, 59));
  const hook = renderHook(useLocalDay);
  act(() => vi.advanceTimersByTime(1000));
  expect(hook.result.current).toBe(new Date(2026, 0, 5).toDateString());
  hook.unmount();
  expect(vi.getTimerCount()).toBe(0);
});

it("allows a temporary session when storage access throws", () => {
  vi.spyOn(window, "localStorage", "get").mockImplementation(() => {
    throw new DOMException("Blocked", "SecurityError");
  });
  expect(loadSession()).toBeNull();
  saveSession(createSession("旅人", "temporary"));
  expect(savePersistedState(loadPersistedState())).toBe(false);
  clearSession();
});
