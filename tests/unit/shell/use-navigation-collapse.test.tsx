// @vitest-environment jsdom
// T074 (F-010 FR-023, threat T-13): the choice to collapse the left navigation lasts for the session only, is kept as
// `yes` or `no` in sessionStorage and nowhere else, and is gone after sign-out.
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useNavigationCollapse } from "../../../apps/web/src/features/shell/hooks/useNavigationCollapse";
import { clearSessionMarks } from "../../../apps/web/src/shared/shell/browser-marks";

afterEach(() => {
  window.sessionStorage.clear();
  window.localStorage.clear();
});

describe("useNavigationCollapse", () => {
  it("starts expanded when nothing is stored", () => {
    const { result } = renderHook(() => useNavigationCollapse());
    expect(result.current.collapsed).toBe(false);
  });

  it("stores 'yes' when collapsed and 'no' when expanded again, in sessionStorage only", () => {
    const { result } = renderHook(() => useNavigationCollapse());
    act(() => result.current.toggle());
    expect(result.current.collapsed).toBe(true);
    expect(window.sessionStorage.getItem("srih.navigationCollapsed")).toBe("yes");
    act(() => result.current.toggle());
    expect(result.current.collapsed).toBe(false);
    expect(window.sessionStorage.getItem("srih.navigationCollapsed")).toBe("no");
    expect(window.localStorage.length).toBe(0);
  });

  it("keeps the choice across page moves (a new mount reads it back)", () => {
    const first = renderHook(() => useNavigationCollapse());
    act(() => first.result.current.toggle());
    first.unmount();
    const second = renderHook(() => useNavigationCollapse());
    expect(second.result.current.collapsed).toBe(true);
  });

  it("is cleared at sign-out", () => {
    const { result } = renderHook(() => useNavigationCollapse());
    act(() => result.current.toggle());
    clearSessionMarks();
    expect(window.sessionStorage.getItem("srih.navigationCollapsed")).toBeNull();
  });

  it("treats any stored value other than 'yes' as expanded", () => {
    window.sessionStorage.setItem("srih.navigationCollapsed", "<script>");
    const { result } = renderHook(() => useNavigationCollapse());
    expect(result.current.collapsed).toBe(false);
  });
});
