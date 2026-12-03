// @vitest-environment jsdom
// F-010 FR-001, FR-007, FR-013: moving between pages uses the History API, and Back and Forward change the page.
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { currentPath, navigate } from "../../../apps/web/src/shared/shell/routing";
import { useCurrentPath } from "../../../apps/web/src/features/shell/hooks/useCurrentPath";

afterEach(() => {
  window.history.replaceState({}, "", "/");
  vi.restoreAllMocks();
});

describe("routing", () => {
  it("navigate calls history.pushState with the path and changes the current path", () => {
    const push = vi.spyOn(window.history, "pushState");
    navigate("/stakeholders");
    expect(push).toHaveBeenCalledTimes(1);
    expect(push.mock.calls[0][2]).toBe("/stakeholders");
    expect(currentPath()).toBe("/stakeholders");
  });

  it("makes no network call", () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    navigate("/risks");
    expect(fetchSpy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe("useCurrentPath", () => {
  it("follows navigate", () => {
    const { result } = renderHook(() => useCurrentPath());
    expect(result.current).toBe("/");
    act(() => navigate("/issues"));
    expect(result.current).toBe("/issues");
  });

  it("follows a popstate event, as Back does", () => {
    const { result } = renderHook(() => useCurrentPath());
    act(() => navigate("/issues"));
    act(() => {
      window.history.replaceState({}, "", "/positions");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(result.current).toBe("/positions");
  });
});
