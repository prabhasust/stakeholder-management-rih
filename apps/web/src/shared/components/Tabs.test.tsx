// @vitest-environment jsdom
// F-050 T017 part A (FR-014, FR-059, NFR-UX-01): tabs move with the arrow keys, Home and End; a tab whose feature is not
// registered is absent, not disabled (a disabled tab would hint at a thing the user cannot reach).
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Tabs } from "./Tabs";

afterEach(cleanup);

const tabs = [
  { id: "summary", label: "Summary", panel: <p>Summary panel</p> },
  { id: "details", label: "Details", panel: <p>Details panel</p> },
  { id: "timeline", label: "Timeline", panel: <p>Timeline panel</p>, requires: "F-035" },
  { id: "documents", label: "Documents", panel: <p>Documents panel</p> },
];

describe("Tabs", () => {
  it("fr_059 a tab whose feature is not registered is absent, and is not shown disabled", () => {
    render(<Tabs label="Record" tabs={tabs} registered={new Set()} />);
    expect(screen.queryByRole("tab", { name: "Timeline" })).toBeNull();
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Summary", "Details", "Documents"]);
    expect(screen.getAllByRole("tab").every((tab) => tab.getAttribute("aria-disabled") === null)).toBe(true);
  });

  it("fr_059 the tab is present once its feature is registered", () => {
    render(<Tabs label="Record" tabs={tabs} registered={new Set(["F-035"])} />);
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Summary", "Details", "Timeline", "Documents"]);
  });

  it("nfr_ux_01 the first tab is selected and its panel shown; the others are hidden", () => {
    render(<Tabs label="Record" tabs={tabs} registered={new Set()} />);
    expect(screen.getByRole("tab", { name: "Summary" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("tabpanel").textContent).toBe("Summary panel");
  });

  it("nfr_ux_01 Right and Left arrows move to the next and previous tab, wrapping at the ends", () => {
    render(<Tabs label="Record" tabs={tabs} registered={new Set()} />);
    const first = screen.getByRole("tab", { name: "Summary" });
    fireEvent.keyDown(first, { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: "Details" }).getAttribute("aria-selected")).toBe("true");
    fireEvent.keyDown(screen.getByRole("tab", { name: "Details" }), { key: "ArrowLeft" });
    expect(screen.getByRole("tab", { name: "Summary" }).getAttribute("aria-selected")).toBe("true");
    fireEvent.keyDown(screen.getByRole("tab", { name: "Summary" }), { key: "ArrowLeft" });
    expect(screen.getByRole("tab", { name: "Documents" }).getAttribute("aria-selected")).toBe("true");
  });

  it("nfr_ux_01 Home goes to the first tab and End to the last", () => {
    render(<Tabs label="Record" tabs={tabs} registered={new Set()} />);
    fireEvent.keyDown(screen.getByRole("tab", { name: "Summary" }), { key: "End" });
    expect(screen.getByRole("tab", { name: "Documents" }).getAttribute("aria-selected")).toBe("true");
    fireEvent.keyDown(screen.getByRole("tab", { name: "Documents" }), { key: "Home" });
    expect(screen.getByRole("tab", { name: "Summary" }).getAttribute("aria-selected")).toBe("true");
  });

  it("f034 the tab named by initialTabId is selected first; an unknown or hidden one falls back to the first", () => {
    const { unmount } = render(<Tabs label="Record" tabs={tabs} registered={new Set()} initialTabId="documents" />);
    expect(screen.getByRole("tab", { name: "Documents" }).getAttribute("aria-selected")).toBe("true");
    unmount();
    render(<Tabs label="Record" tabs={tabs} registered={new Set()} initialTabId="timeline" />);
    expect(screen.getByRole("tab", { name: "Summary" }).getAttribute("aria-selected")).toBe("true");
  });

  it("f034 testIdPrefix puts a test id on each tab, and without it there is none", () => {
    const { unmount } = render(<Tabs label="Record" tabs={tabs} registered={new Set()} testIdPrefix="record-tab-" />);
    expect(screen.getByTestId("record-tab-details").textContent).toBe("Details");
    unmount();
    render(<Tabs label="Record" tabs={tabs} registered={new Set()} />);
    expect(screen.getAllByRole("tab").every((tab) => tab.getAttribute("data-testid") === null)).toBe(true);
  });

  it("fr_014 only the selected tab is in the tab order", () => {
    render(<Tabs label="Record" tabs={tabs} registered={new Set()} />);
    expect(screen.getAllByRole("tab").map((tab) => tab.getAttribute("tabindex"))).toEqual(["0", "-1", "-1"]);
  });
});
