// @vitest-environment jsdom
// F-050 T025 part A (FR-025, FR-028; UI-43; TS-13): the organisation chart. Nodes expand and collapse, the chart zooms in, out and
// resets, a selected node is marked by outline, bold and aria-current, the breadcrumb is "Path to the top", nodes below level 1
// start collapsed, and the list view holds the same nodes in the same order and works with the arrow keys and Enter.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OrganisationChart, type ChartNode } from "./OrganisationChart";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

// Synthetic names: an agency, two units and a team under the first unit.
const tree: ChartNode = {
  id: "o-1", name: "Westmere Coordination Agency",
  children: [
    { id: "o-2", name: "Westmere Delivery Unit", children: [{ id: "o-4", name: "Westmere Planning Team", children: [] }] },
    { id: "o-3", name: "Westmere Policy Unit", children: [] },
  ],
};
const ancestors = [{ id: "o-0", name: "Halvern Coordination Office" }];

const chart = () => screen.getByTestId("org-chart");
const chartNames = () => within(chart()).getAllByRole("button", { name: /^Westmere|^Halvern/ }).map((node) => node.textContent);

describe("OrganisationChart", () => {
  it("fr_025 shows the root and level 1, and starts every node below level 1 collapsed", () => {
    render(<OrganisationChart tree={tree} ancestors={ancestors} />);
    expect(chartNames()).toEqual(["Westmere Coordination Agency", "Westmere Delivery Unit", "Westmere Policy Unit"]);
    expect(screen.getByRole("button", { name: "Expand Westmere Delivery Unit" }).getAttribute("aria-expanded")).toBe("false");
  });

  it("fr_025 a node expands and collapses, and says so with aria-expanded", () => {
    render(<OrganisationChart tree={tree} ancestors={ancestors} />);
    fireEvent.click(screen.getByRole("button", { name: "Expand Westmere Delivery Unit" }));
    expect(chartNames()).toContain("Westmere Planning Team");
    const collapse = screen.getByRole("button", { name: "Collapse Westmere Delivery Unit" });
    expect(collapse.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(collapse);
    expect(chartNames()).not.toContain("Westmere Planning Team");
  });

  it("fr_025 zooms in, zooms out and resets by a fixed step, within limits", () => {
    render(<OrganisationChart tree={tree} ancestors={ancestors} />);
    const scale = () => Number(chart().getAttribute("data-scale"));
    expect(scale()).toBe(1);
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    expect(scale()).toBeGreaterThan(1);
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(scale()).toBe(1);
    for (let press = 0; press < 20; press += 1) fireEvent.click(screen.getByRole("button", { name: "Zoom out" }));
    expect(scale()).toBeGreaterThan(0);
    expect(scale()).toBeLessThan(1);
    for (let press = 0; press < 40; press += 1) fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    expect(scale()).toBeLessThanOrEqual(3);
  });

  it("fr_025 selecting a node marks it with aria-current and the selected class, and only one at a time", () => {
    render(<OrganisationChart tree={tree} ancestors={ancestors} />);
    fireEvent.click(screen.getByRole("button", { name: "Westmere Policy Unit" }));
    const marked = within(chart()).getAllByRole("button").filter((node) => node.getAttribute("aria-current") === "true");
    expect(marked.map((node) => node.textContent)).toEqual(["Westmere Policy Unit"]);
    expect(marked[0].className).toContain("org-node-selected");
  });

  it("fr_025 the breadcrumb 'Path to the top' lists the ancestors, top first, then the path to the selected node", () => {
    render(<OrganisationChart tree={tree} ancestors={ancestors} />);
    const path = screen.getByRole("navigation", { name: "Path to the top" });
    expect(within(path).getAllByRole("listitem").map((item) => item.textContent)).toEqual(["Halvern Coordination Office", "Westmere Coordination Agency"]);
    fireEvent.click(screen.getByRole("button", { name: "Westmere Policy Unit" }));
    expect(within(path).getAllByRole("listitem").map((item) => item.textContent)).toEqual(["Halvern Coordination Office", "Westmere Coordination Agency", "Westmere Policy Unit"]);
  });
});

describe("OrganisationChart list view", () => {
  function openList() {
    render(<OrganisationChart tree={tree} ancestors={ancestors} />);
    fireEvent.click(screen.getByRole("button", { name: "Show as list" }));
  }

  it("fr_025 'Show as list' gives a tree with the same nodes in the same order as the chart", () => {
    render(<OrganisationChart tree={tree} ancestors={ancestors} />);
    const fromChart = chartNames().filter((name) => name?.startsWith("Westmere"));
    fireEvent.click(screen.getByRole("button", { name: "Show as list" }));
    const items = within(screen.getByRole("tree")).getAllByRole("treeitem").map((item) => item.getAttribute("aria-label"));
    expect(items).toEqual(fromChart);
  });

  it("fr_025 arrow keys move and expand, and Enter selects", () => {
    openList();
    const items = () => within(screen.getByRole("tree")).getAllByRole("treeitem");
    const root = items()[0];
    root.focus();
    fireEvent.keyDown(root, { key: "ArrowDown" });
    expect(document.activeElement).toBe(items()[1]);
    fireEvent.keyDown(items()[1], { key: "ArrowRight" });
    expect(items().map((item) => item.getAttribute("aria-label"))).toContain("Westmere Planning Team");
    fireEvent.keyDown(items()[1], { key: "ArrowLeft" });
    expect(items().map((item) => item.getAttribute("aria-label"))).not.toContain("Westmere Planning Team");
    fireEvent.keyDown(items()[1], { key: "Enter" });
    expect(items()[1].getAttribute("aria-current")).toBe("true");
  });

  it("fr_025 a chart action works from the list: the same breadcrumb follows a selection", () => {
    openList();
    const items = within(screen.getByRole("tree")).getAllByRole("treeitem");
    fireEvent.keyDown(items[2], { key: "Enter" });
    expect(within(screen.getByRole("navigation", { name: "Path to the top" })).getAllByRole("listitem").map((item) => item.textContent).at(-1)).toBe("Westmere Policy Unit");
  });

  it("fr_025 under 768 CSS pixels it opens in the list view", () => {
    vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("max-width"), addEventListener: () => undefined, removeEventListener: () => undefined }));
    render(<OrganisationChart tree={tree} ancestors={ancestors} />);
    expect(screen.getByRole("tree")).toBeTruthy();
    expect(screen.queryByTestId("org-chart")).toBeNull();
  });
});

describe("OrganisationChart hidden levels", () => {
  it("fr_028 draws only the nodes given: a tree with a hidden level removed has no gap and no count", () => {
    render(<OrganisationChart tree={{ id: "u-1", name: "Halvern Delivery Unit", children: [] }} ancestors={[]} />);
    const path = within(screen.getByRole("navigation", { name: "Path to the top" })).getAllByRole("listitem").map((item) => item.textContent);
    expect(path).toEqual(["Halvern Delivery Unit"]);
    expect(document.body.textContent).not.toMatch(/\bhidden\b|\d+ (more|levels)/i);
  });
});
