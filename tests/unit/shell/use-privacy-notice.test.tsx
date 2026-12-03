// @vitest-environment jsdom
// T083 (F-010 FR-022, NFR-PRV-06, threats P-02, P-03, P-05): the privacy notice shows on the first sign-in on a browser.
// Only "I understand" records that it was read, as `srih.privacyNoticeSeen=yes` in localStorage and nothing else.
// Escape records nothing. If storage is blocked the notice shows at every sign-in (it fails toward showing).
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { usePrivacyNotice } from "../../../apps/web/src/features/shell/hooks/usePrivacyNotice";

afterEach(() => {
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe("usePrivacyNotice", () => {
  it("opens the notice when srih.privacyNoticeSeen is absent, and the hub waits for it", () => {
    const { result } = renderHook(() => usePrivacyNotice());
    expect(result.current.open).toBe(true);
    expect(result.current.accepted).toBe(false);
  });

  it("does not open it when the mark is 'yes'", () => {
    window.localStorage.setItem("srih.privacyNoticeSeen", "yes");
    const { result } = renderHook(() => usePrivacyNotice());
    expect(result.current.open).toBe(false);
    expect(result.current.accepted).toBe(true);
  });

  it("treats any other stored value as not read", () => {
    window.localStorage.setItem("srih.privacyNoticeSeen", "no");
    const { result } = renderHook(() => usePrivacyNotice());
    expect(result.current.accepted).toBe(false);
  });

  it("'I understand' writes exactly 'yes' under srih.privacyNoticeSeen and nothing else", () => {
    const { result } = renderHook(() => usePrivacyNotice());
    act(() => result.current.accept());
    expect(result.current.accepted).toBe(true);
    expect(result.current.open).toBe(false);
    expect(Object.keys(window.localStorage)).toEqual(["srih.privacyNoticeSeen"]);
    expect(window.localStorage.getItem("srih.privacyNoticeSeen")).toBe("yes");
  });

  it("closing without accepting (Escape) records nothing and the hub keeps waiting", () => {
    const { result } = renderHook(() => usePrivacyNotice());
    act(() => result.current.dismiss());
    expect(result.current.open).toBe(false);
    expect(result.current.accepted).toBe(false);
    expect(window.localStorage.length).toBe(0);
  });

  it("can be opened again at any time (the footer's Privacy notice)", () => {
    window.localStorage.setItem("srih.privacyNoticeSeen", "yes");
    const { result } = renderHook(() => usePrivacyNotice());
    act(() => result.current.show());
    expect(result.current.open).toBe(true);
  });

  it("with localStorage blocked, shows the notice at every sign-in but lets this one go on once accepted", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("blocked"); });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("blocked"); });
    const first = renderHook(() => usePrivacyNotice());
    expect(first.result.current.open).toBe(true);
    act(() => first.result.current.accept());
    expect(first.result.current.accepted).toBe(true);
    first.unmount();
    const next = renderHook(() => usePrivacyNotice());
    expect(next.result.current.open).toBe(true);
  });
});
