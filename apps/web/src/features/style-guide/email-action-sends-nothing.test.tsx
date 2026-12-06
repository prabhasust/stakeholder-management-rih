// @vitest-environment jsdom
// F-050 T044 (BRU-12, FS-SOC-06; G3 condition 6a): the "Email" quick action never sends anything for the hub. The hub sends
// no content outside by itself; "Email" may only open a draft in the user's own mail program for the person to review.
// Two checks: (1) choosing Email in the style guide's profile card, with F-024 merged, makes no request of any kind and
// opens no window; (2) the files that make up the action hold no way to send (no network call, no mail address link).
// This test sits in the style-guide folder because it reads the build state, which only that folder may do (FR-045).
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CommonPatternsSection, type BuildState } from "./sections/CommonPatternsSection";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const F024_MERGED: BuildState = { "F-021": "not-merged", "F-024": "merged", "F-030": "not-merged", "F-035": "not-merged" };

describe("BRU-12 the Email quick action sends nothing", () => {
  it("bru_12 choosing Email makes no fetch, no XHR, no beacon, no socket and opens no window", () => {
    const fetchSpy = vi.fn();
    const xhrOpen = vi.spyOn(XMLHttpRequest.prototype, "open");
    const beacon = vi.fn();
    const socket = vi.fn();
    const openWindow = vi.spyOn(window, "open").mockReturnValue(null);
    vi.stubGlobal("fetch", fetchSpy);
    vi.stubGlobal("WebSocket", socket);
    Object.defineProperty(navigator, "sendBeacon", { value: beacon, configurable: true });

    render(<CommonPatternsSection buildState={F024_MERGED} />);
    fireEvent.click(screen.getAllByRole("button", { name: "Email" })[0]);

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(xhrOpen).not.toHaveBeenCalled();
    expect(beacon).not.toHaveBeenCalled();
    expect(socket).not.toHaveBeenCalled();
    expect(openWindow).not.toHaveBeenCalled();
  });

  it("bru_12 the action's own files hold no call that could send (and the scan finds one planted)", () => {
    const sendsSomething = /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|sendMail|nodemailer|\bsmtp\b|graph\.microsoft\.com/i;
    const files = [
      "apps/web/src/shared/components/quick-actions.ts",
      "apps/web/src/shared/components/ProfileCard.tsx",
      "apps/web/src/features/style-guide/sections/CommonPatternsSection.tsx",
    ];
    for (const file of files) expect(readFileSync(file, "utf8"), `${file} could send`).not.toMatch(sendsSomething);
    // The scan is seen to fail: it finds a planted send.
    expect('await fetch("https://example.test/send", { method: "POST" })').toMatch(sendsSomething);
  });
});
