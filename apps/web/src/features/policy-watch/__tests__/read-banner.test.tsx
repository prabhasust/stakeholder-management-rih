// @vitest-environment jsdom
// F-045 T081 (FR-012, US4-1, NFR-UX-04), screen W1 banner UI-F045-10: when the latest read of the public sources did not finish, the list says when the
// sources were last read and that the latest read did not finish, with an icon and a word. Nothing shows when the latest read finished. The words never
// carry a failure code.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PolicyWatchClient, WatchListPage } from "../policy-watch-client";
import { WatchList } from "../WatchListPage";

afterEach(cleanup);

const clientOf = (reply: WatchListPage): PolicyWatchClient => ({
  listItems: vi.fn(async () => reply), getItem: vi.fn(), decideSuggestion: vi.fn(), linkItem: vi.fn(), removeLink: vi.fn(), recordReceipt: vi.fn(), listLinked: vi.fn(),
});
const reply = (sourceHealth: WatchListPage["sourceHealth"]): WatchListPage => ({ items: [], sourceHealth, organisations: [] });

describe("T081 W1 the latest-read-failed banner (UI-F045-10)", () => {
  it("us4_1 says when the sources were last read and that the latest read did not finish, with an icon and a word", async () => {
    render(<WatchList client={clientOf(reply({ lastSuccessAt: "2026-12-18T02:00:00Z", latestReadFailed: true }))} />);
    const banner = await screen.findByTestId("watch-read-banner");
    expect(banner.textContent).toContain("The public sources were last read on 18 Dec 2026");
    expect(banner.textContent).toContain("The latest read did not finish.");
    expect(banner.querySelector("[data-icon]")).not.toBeNull();
    expect(banner.getAttribute("role")).toBe("status");
  });

  it("us4_1 when no read has ever finished, it says so without a date", async () => {
    render(<WatchList client={clientOf(reply({ latestReadFailed: true }))} />);
    const banner = await screen.findByTestId("watch-read-banner");
    expect(banner.textContent).toContain("The latest read did not finish.");
    expect(banner.textContent).not.toContain("undefined");
    expect(banner.textContent).not.toContain("last read on");
  });

  it("us4_1 shows no banner when the latest read finished", async () => {
    render(<WatchList client={clientOf(reply({ lastSuccessAt: "2026-12-18T02:00:00Z", latestReadFailed: false }))} />);
    await screen.findByTestId("policy-watch-list");
    await screen.findByText(/No policy items or consultations yet/);
    expect(screen.queryByTestId("watch-read-banner")).toBeNull();
  });
});
