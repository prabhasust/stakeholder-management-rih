// @vitest-environment jsdom
// FR-009, NFR-SEC-A09, SC-010: an idle time-out, measured from the last click, key press or call to the backend.
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useSessionTimeout } from "../../apps/web/src/features/sign-in/hooks/useSessionTimeout";

const minute = 60_000;
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); });

it("signs the user out after the time-out with no action", () => {
  const onTimeout = vi.fn();
  renderHook(() => useSessionTimeout({ timeoutMinutes: 30, onTimeout }));
  act(() => { vi.advanceTimersByTime(30 * minute); });
  expect(onTimeout).toHaveBeenCalledTimes(1);
});

it("does not sign out a user who clicked just before the time-out; times out a full period after the click", () => {
  const onTimeout = vi.fn();
  renderHook(() => useSessionTimeout({ timeoutMinutes: 30, onTimeout }));
  act(() => { vi.advanceTimersByTime(30 * minute - 1000); });
  act(() => { document.dispatchEvent(new MouseEvent("click")); });
  act(() => { vi.advanceTimersByTime(2000); });
  expect(onTimeout).not.toHaveBeenCalled();
  act(() => { vi.advanceTimersByTime(30 * minute); });
  expect(onTimeout).toHaveBeenCalledTimes(1);
});

it("a key press resets the timer", () => {
  const onTimeout = vi.fn();
  renderHook(() => useSessionTimeout({ timeoutMinutes: 30, onTimeout }));
  act(() => { vi.advanceTimersByTime(29 * minute); });
  act(() => { document.dispatchEvent(new KeyboardEvent("keydown", { key: "a" })); });
  act(() => { vi.advanceTimersByTime(29 * minute); });
  expect(onTimeout).not.toHaveBeenCalled();
});

it("a call to the backend resets the timer", () => {
  const onTimeout = vi.fn();
  const { result } = renderHook(() => useSessionTimeout({ timeoutMinutes: 30, onTimeout }));
  act(() => { vi.advanceTimersByTime(29 * minute); });
  act(() => { result.current.recordBackendCall(); });
  act(() => { vi.advanceTimersByTime(29 * minute); });
  expect(onTimeout).not.toHaveBeenCalled();
});

it("stops watching when the hook is removed", () => {
  const onTimeout = vi.fn();
  const { unmount } = renderHook(() => useSessionTimeout({ timeoutMinutes: 30, onTimeout }));
  unmount();
  act(() => { vi.advanceTimersByTime(60 * minute); });
  expect(onTimeout).not.toHaveBeenCalled();
});
