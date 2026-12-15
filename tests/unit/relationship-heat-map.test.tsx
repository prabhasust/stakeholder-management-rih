// @vitest-environment jsdom
// F-025 T073 (FR-013, NFR-UX-03, NFR-UX-04, NFR-UX-05; TS-24 heat map part): every cell, an empty one too, is a button reached by
// the arrow keys; counts read "1 person", "3 people", "No people" with the column word in the name; a cell opens its people as
// links; the table twin holds the same counts; a count of 1 or more takes its column's tone and every "Not assessed" cell and
// empty cell stays neutral. Contrast and the browser run are tests/e2e/relationship-heat-map.spec.ts.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeatMapBody } from "../../apps/web/src/features/relationships/HeatMapPage";
import { HeatMapGrid } from "../../apps/web/src/features/relationships/HeatMapGrid";
import { peopleWords } from "../../apps/web/src/features/relationships/heat-map-words";
import type { HeatMapView, PeoplePage } from "../../apps/web/src/features/relationships/relationship-client";
import { RELATIONSHIP_WORDS } from "../../apps/web/src/features/relationships/relationship-messages";
import { installDialogStandIn } from "../helpers/dialog-stand-in";

beforeEach(() => {
  installDialogStandIn();
  window.matchMedia = ((query: string) => ({ matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;
});
afterEach(cleanup);

const org = (n: number, name: string) => ({ kind: "organisation", id: `1000000${n}-0000-4000-8000-000000000000`, name, sensitivity: "general" }) as const;
const cells = (strong: number, steady: number, cooling: number, atRisk: number, notAssessed: number) => [
  { column: "strong", count: strong }, { column: "steady", count: steady }, { column: "cooling", count: cooling },
  { column: "at-risk", count: atRisk }, { column: "not-assessed", count: notAssessed },
] as const;
const view = (extra: Partial<HeatMapView> = {}): HeatMapView => ({
  assessmentAccess: true, complete: true,
  rows: [{ organisation: org(1, "Test Department One"), cells: [...cells(1, 0, 3, 0, 2)] }, { organisation: org(2, "Test Agency Two"), cells: [...cells(0, 0, 0, 0, 0)] }],
  ...extra,
});

describe("TS-24 counts in words", () => {
  it("fr_013 says none, one and many", () => {
    expect([0, 1, 3].map(peopleWords)).toEqual(["No people", "1 person", "3 people"]);
  });
});

describe("TS-24 the heat grid", () => {
  it("fr_013 draws five buttons for each organisation, empty cells too, each named by organisation, column and count", () => {
    render(<HeatMapGrid rows={view().rows} onChoose={() => {}} />);
    expect(screen.getAllByTestId("heat-cell")).toHaveLength(10);
    expect(screen.getByRole("button", { name: "Test Department One, Strong: 1 person" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Test Department One, Cooling: 3 people" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Test Agency Two, At risk: No people" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Test Department One, Not assessed: 2 people" })).toBeTruthy();
  });

  it("nfr_ux_04 colours a cell with people by its column's tone; an empty cell and Not assessed stay the card colour", () => {
    render(<HeatMapGrid rows={view().rows} onChoose={() => {}} />);
    const byName = (name: string) => screen.getByRole("button", { name });
    expect(byName("Test Department One, Strong: 1 person").className).toContain("status-pill-good");
    expect(byName("Test Department One, Cooling: 3 people").className).toContain("status-pill-cooling");
    expect(byName("Test Department One, Steady: No people").className).not.toContain("status-pill");
    expect(byName("Test Department One, Not assessed: 2 people").className).not.toContain("status-pill");
  });

  it("nfr_ux_05 reaches every cell with the arrow keys, one tab stop at a time", () => {
    render(<HeatMapGrid rows={view().rows} onChoose={() => {}} />);
    const all = screen.getAllByTestId("heat-cell");
    expect(all.filter((cell) => cell.getAttribute("tabindex") === "0")).toHaveLength(1);
    all[0].focus();
    fireEvent.keyDown(all[0], { key: "ArrowRight" });
    expect(document.activeElement).toBe(all[1]);
    fireEvent.keyDown(all[1], { key: "ArrowDown" });
    expect(document.activeElement).toBe(all[6]);
    fireEvent.keyDown(all[6], { key: "ArrowLeft" });
    expect(document.activeElement).toBe(all[5]);
    fireEvent.keyDown(all[5], { key: "ArrowUp" });
    expect(document.activeElement).toBe(all[0]);
    // The edge stays where it is.
    fireEvent.keyDown(all[0], { key: "ArrowLeft" });
    expect(document.activeElement).toBe(all[0]);
    expect(all.filter((cell) => cell.getAttribute("tabindex") === "0")).toEqual([all[0]]);
  });
});

describe("TS-24 the cell's people and the table twin", () => {
  const people: PeoplePage = {
    assessmentAccess: true, pageSize: 50, total: 3, complete: true,
    people: [{ kind: "person", id: "00000001-0000-4000-8000-000000000000", name: "Test Person One", sensitivity: "general" }, { kind: "person", id: "00000002-0000-4000-8000-000000000000", name: "Test Person Two", sensitivity: "general" }],
  };

  it("fr_013 choosing a cell lists its people as links", async () => {
    const loadPeople = vi.fn().mockResolvedValue(people);
    render(<HeatMapBody view={view()} loadPeople={loadPeople} />);
    fireEvent.click(screen.getByRole("button", { name: "Test Department One, Cooling: 3 people" }));
    const list = await waitFor(() => screen.getByTestId("heat-cell-people"));
    expect(within(list).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      "/stakeholders/people/00000001-0000-4000-8000-000000000000", "/stakeholders/people/00000002-0000-4000-8000-000000000000",
    ]);
    expect(loadPeople).toHaveBeenCalledWith(expect.objectContaining({ column: "cooling", count: 3 }));
  });

  // Owner, 16 Dec 2026: on a wide screen the panel was drawn under the grid, below the fold, so a click seemed to do nothing.
  it("fr_013 a chosen cell opens its people over the page on a wide screen, and closing it returns focus to the cell", async () => {
    render(<HeatMapBody view={view()} loadPeople={vi.fn().mockResolvedValue(people)} />);
    const cell = screen.getByRole("button", { name: "Test Department One, Cooling: 3 people" });
    cell.focus();
    fireEvent.click(cell);
    const dialog = screen.getByRole("dialog", { name: "Test Department One, Cooling: 3 people" });
    expect(dialog.hasAttribute("open")).toBe(true);
    await waitFor(() => screen.getByTestId("heat-cell-people"));
    fireEvent.click(within(dialog).getByTestId("detail-close"));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Test Department One, Cooling: 3 people" }));
  });

  it("fr_013 the table holds the same organisations and the same words", () => {
    render(<HeatMapBody view={view()} loadPeople={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Show as a table" }));
    const rows = screen.getAllByTestId("heat-table-row");
    expect(within(rows[0]).getAllByRole("cell").map((cell) => cell.textContent)).toEqual(["1 person", "No people", "3 people", "No people", "2 people"]);
    expect(within(rows[1]).getAllByRole("cell").map((cell) => cell.textContent)).toEqual(Array(5).fill("No people"));
    expect(screen.queryByTestId("heat-grid")).toBeNull();
  });

  it("nfr_ux_05 under 768 px the table is first", () => {
    window.matchMedia = ((query: string) => ({ matches: true, media: query, addEventListener: () => {}, removeEventListener: () => {} })) as unknown as typeof window.matchMedia;
    render(<HeatMapBody view={view()} loadPeople={vi.fn()} />);
    expect(screen.getByTestId("heat-table")).toBeTruthy();
    expect(screen.queryByTestId("heat-grid")).toBeNull();
  });

  it("fr_007 no access shows M-07 and no grid; a cut read shows M-10; no organisations shows M-09", () => {
    render(<HeatMapBody view={view({ assessmentAccess: false, rows: [], complete: undefined })} loadPeople={vi.fn()} />);
    expect(screen.getByText(RELATIONSHIP_WORDS.M07)).toBeTruthy();
    expect(screen.queryByTestId("heat-grid")).toBeNull();
    cleanup();
    render(<HeatMapBody view={view({ complete: false })} loadPeople={vi.fn()} />);
    expect(screen.getByText(RELATIONSHIP_WORDS.M10)).toBeTruthy();
    cleanup();
    render(<HeatMapBody view={view({ rows: [] })} loadPeople={vi.fn()} />);
    expect(screen.getByText(RELATIONSHIP_WORDS.M09)).toBeTruthy();
  });
});
