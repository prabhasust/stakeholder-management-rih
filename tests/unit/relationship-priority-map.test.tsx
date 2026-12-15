// @vitest-environment jsdom
// F-025 T064 (FR-012, FR-020; TS-24 map part), map part: every point is a button with the accessible name of UI-02, sized by
// `urgencyStep`; arrow keys move between points in priority order; one person opens their page, a shared place opens a panel
// of its people; the table twin holds the same stakeholders and sorts by each column; under 768 px the table is first.
// The browser checks against the answer key are tests/e2e/relationship-priority.spec.ts.
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PriorityMap, pointName } from "../../apps/web/src/features/relationships/PriorityMap";
import { sortedRows, tableRowsOf } from "../../apps/web/src/features/relationships/PriorityMapTable";
import type { MapPoint, PriorityMapView } from "../../apps/web/src/features/relationships/relationship-client";
import { RELATIONSHIP_WORDS } from "../../apps/web/src/features/relationships/relationship-messages";
import { installDialogStandIn } from "../helpers/dialog-stand-in";

function narrowScreen(narrow: boolean) {
  window.matchMedia = ((query: string) => ({ matches: narrow, media: query, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;
}
beforeEach(() => { narrowScreen(false); installDialogStandIn(); });
afterEach(cleanup);

const ref = (n: number, name: string) => ({ kind: "person", id: `0000000${n}-0000-4000-8000-000000000000`, name, sensitivity: "general" }) as const;
const member = (n: number, name: string, relationshipStatus: MapPoint["members"][number]["relationshipStatus"], urgency: number) => ({ stakeholder: ref(n, name), relationshipStatus, urgency, position: n });
const single = (power: number, interest: number, urgencyStep: number, one: MapPoint["members"][number]): MapPoint => ({ power, interest, urgencyStep, count: 1, members: [one] });
const shared = (power: number, interest: number, members: MapPoint["members"]): MapPoint => ({ power, interest, urgencyStep: 3, count: members.length, members });

const points: MapPoint[] = [
  single(4, 5, 3, member(1, "Test Person One", "cooling", 3)),
  shared(2, 2, [member(2, "Test Person Two", "steady", 2), member(3, "Test Person Three", "strong", 4), member(4, "Test Person Four", "at-risk", 1)]),
  single(5, 1, 5, member(5, "Test Person Five", "at-risk", 5)),
];
const view = (extra: Partial<PriorityMapView> = {}): PriorityMapView => ({ assessmentAccess: true, settingsReady: true, points, total: 5, complete: true, ...extra });

describe("TS-24 the priority map", () => {
  it("fr_012 names a single point and a shared point as UI-02 says", () => {
    expect(pointName(points[0])).toBe("Test Person One, power 4, interest 5, urgency 3, Relationship status Cooling");
    expect(pointName(points[1])).toBe("3 stakeholders at power 2, interest 2");
  });

  it("fr_012 draws one button per point, sized by urgencyStep, under the heading with the total", () => {
    render(<PriorityMap view={view()} onOpenSingle={() => {}} />);
    expect(screen.getByRole("heading", { name: "Priority map (5)" })).toBeTruthy();
    const buttons = screen.getAllByTestId("priority-map-point");
    expect(buttons).toHaveLength(3);
    expect(buttons.map((button) => button.getAttribute("data-step"))).toEqual(["3", "3", "5"]);
    expect(screen.getByRole("button", { name: "3 stakeholders at power 2, interest 2" }).textContent).toBe("3");
  });

  it("fr_012 says each point's status in icon and word, and 'and N more' for a shared place", () => {
    render(<PriorityMap view={view()} onOpenSingle={() => {}} />);
    const spots = document.querySelectorAll(".priority-map-spot");
    expect(Array.from(spots).map((spot) => spot.querySelector(".priority-map-marker")?.textContent)).toEqual(["Cooling", "Steady and 2 more", "At risk"]);
  });

  it("fr_012 has a legend in words, Urgency 1 to Urgency 5, and the axes in words", () => {
    render(<PriorityMap view={view()} onOpenSingle={() => {}} />);
    expect(within(screen.getByTestId("priority-map-legend")).getAllByRole("listitem").map((item) => item.textContent?.trim())).toEqual(["Urgency 1", "Urgency 2", "Urgency 3", "Urgency 4", "Urgency 5"]);
    expect(screen.getByTestId("priority-map-axis").textContent).toContain("Interest: 1 (low)");
  });

  it("nfr_ux_05 moves between points with the arrow keys in priority order, one tab stop at a time", () => {
    render(<PriorityMap view={view()} onOpenSingle={() => {}} />);
    const buttons = screen.getAllByTestId("priority-map-point");
    expect(buttons.map((button) => button.getAttribute("tabindex"))).toEqual(["0", "-1", "-1"]);
    buttons[0].focus();
    fireEvent.keyDown(buttons[0], { key: "ArrowRight" });
    expect(document.activeElement).toBe(buttons[1]);
    fireEvent.keyDown(buttons[1], { key: "ArrowDown" });
    expect(document.activeElement).toBe(buttons[2]);
    fireEvent.keyDown(buttons[2], { key: "ArrowRight" });
    expect(document.activeElement).toBe(buttons[2]);
    fireEvent.keyDown(buttons[2], { key: "ArrowLeft" });
    expect(document.activeElement).toBe(buttons[1]);
    expect(buttons.map((button) => button.getAttribute("tabindex"))).toEqual(["-1", "0", "-1"]);
  });

  it("fr_012 a single point opens that person's page", () => {
    const open = vi.fn();
    render(<PriorityMap view={view()} onOpenSingle={open} />);
    fireEvent.click(screen.getByRole("button", { name: /^Test Person One,/ }));
    expect(open).toHaveBeenCalledWith("/stakeholders/people/00000001-0000-4000-8000-000000000000");
  });

  it("fr_012 a shared point opens a panel listing its people as links", () => {
    render(<PriorityMap view={view()} onOpenSingle={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "3 stakeholders at power 2, interest 2" }));
    const panel = within(screen.getByTestId("priority-map-panel"));
    expect(panel.getAllByRole("link").map((link) => link.textContent)).toEqual(["Test Person Two", "Test Person Three", "Test Person Four"]);
  });

  // Owner, 16 Dec 2026: on a wide screen the panel was drawn under the map, below the fold, so a click seemed to do nothing.
  // It now opens over the page at every width, and closing it puts focus back on the point it came from.
  it("fr_012 a shared point opens its panel over the page on a wide screen, and closing it returns focus to the point", () => {
    render(<PriorityMap view={view()} onOpenSingle={() => {}} />);
    const point = screen.getByRole("button", { name: "3 stakeholders at power 2, interest 2" });
    point.focus();
    fireEvent.click(point);
    const dialog = screen.getByRole("dialog", { name: "Stakeholders at power 2, interest 2" });
    expect(dialog.hasAttribute("open")).toBe(true);
    fireEvent.click(within(dialog).getByTestId("detail-close"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "3 stakeholders at power 2, interest 2" }));
  });

  it("fr_012 a place with more than 20 people lists 20 and links to the list filtered by that power and interest", () => {
    const crowd = Array.from({ length: 23 }, (_, index) => member(index + 1, `Test Person ${index + 1}`, "steady", 2));
    render(<PriorityMap view={view({ points: [shared(3, 3, crowd)] })} onOpenSingle={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "23 stakeholders at power 3, interest 3" }));
    expect(within(screen.getByTestId("priority-map-panel")).getAllByRole("link")).toHaveLength(20);
    expect(screen.getByRole("link", { name: "See all 23 in the list" }).getAttribute("href")).toBe("/priority-map?power=3&interest=3");
  });
});

describe("TS-24 the map's table twin", () => {
  it("fr_012 holds every stakeholder of every point, in priority order, and the map returns with the toggle", () => {
    render(<PriorityMap view={view()} onOpenSingle={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Show as a table" }));
    const rows = screen.getAllByTestId("priority-map-table-row");
    expect(rows.map((row) => within(row).getByRole("rowheader").textContent)).toEqual(
      ["Test Person OnePerson", "Test Person TwoPerson", "Test Person ThreePerson", "Test Person FourPerson", "Test Person FivePerson"]);
    expect(screen.queryByTestId("priority-map")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Show as a map" }));
    expect(screen.getByTestId("priority-map")).toBeTruthy();
  });

  it("fr_012 sorts by each column, and a second press reverses it", () => {
    const rows = tableRowsOf(points);
    const names = (key: Parameters<typeof sortedRows>[1], descending = false) => sortedRows(rows, key, descending).map((row) => row.stakeholder.name.replace("Test Person ", ""));
    expect(names("name")).toEqual(["Five", "Four", "One", "Three", "Two"]);
    expect(names("power")).toEqual(["Two", "Three", "Four", "One", "Five"]);
    expect(names("interest")).toEqual(["Five", "Two", "Three", "Four", "One"]);
    expect(names("urgency")).toEqual(["Four", "Two", "One", "Three", "Five"]);
    expect(names("status")).toEqual(["Three", "Two", "One", "Four", "Five"]);
    expect(names("power", true)).toEqual(["Five", "One", "Two", "Three", "Four"]);
  });

  it("fr_012 a press on a column head sorts the table on the page", () => {
    render(<PriorityMap view={view()} onOpenSingle={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Show as a table" }));
    fireEvent.click(screen.getByRole("button", { name: "Power" }));
    expect(screen.getByRole("columnheader", { name: "Power" }).getAttribute("aria-sort")).toBe("ascending");
    expect(within(screen.getAllByTestId("priority-map-table-row")[0]).getByRole("rowheader").textContent).toContain("Test Person Two");
    fireEvent.click(screen.getByRole("button", { name: "Power" }));
    expect(screen.getByRole("columnheader", { name: "Power" }).getAttribute("aria-sort")).toBe("descending");
  });

  it("nfr_ux_05 under 768 px the table is shown first", () => {
    narrowScreen(true);
    render(<PriorityMap view={view()} onOpenSingle={() => {}} />);
    expect(screen.getByTestId("priority-map-table")).toBeTruthy();
    expect(screen.queryByTestId("priority-map")).toBeNull();
    act(() => { fireEvent.click(screen.getByRole("button", { name: "Show as a map" })); });
    expect(screen.getByTestId("priority-map")).toBeTruthy();
  });
});

describe("TS-22 the map's states", () => {
  it("fr_007 no access shows M-07 and no map", () => {
    render(<PriorityMap view={view({ assessmentAccess: false, points: [], total: undefined })} onOpenSingle={() => {}} />);
    expect(screen.getByText(RELATIONSHIP_WORDS.M07)).toBeTruthy();
    expect(screen.queryByTestId("priority-map")).toBeNull();
  });
  it("fr_012 a missing setting shows M-12, no match M-09, a cut read M-10", () => {
    render(<PriorityMap view={view({ settingsReady: false, points: [] })} onOpenSingle={() => {}} />);
    expect(screen.getByText(RELATIONSHIP_WORDS.M12)).toBeTruthy();
    cleanup();
    render(<PriorityMap view={view({ points: [], total: 0 })} onOpenSingle={() => {}} />);
    expect(screen.getByText(RELATIONSHIP_WORDS.M09)).toBeTruthy();
    cleanup();
    render(<PriorityMap view={view({ complete: false })} onOpenSingle={() => {}} />);
    expect(screen.getByText(RELATIONSHIP_WORDS.M10)).toBeTruthy();
  });
});
