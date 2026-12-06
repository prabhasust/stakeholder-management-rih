// @vitest-environment jsdom
// F-050 T022 (FR-062; UI-29; TS-11): the dashboard style. Headline counts above a chart, and a table below whose status cells are
// pills with colour, icon and word. The look is for the style guide only; it fetches nothing.
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { styleGuideSample } from "../../../../../tests/support/style-guide-sample";
import { DashboardLook } from "./DashboardLook";

afterEach(cleanup);

const series = styleGuideSample.series[0];
const tiles = styleGuideSample.tiles.map((tile) => ({ label: tile.label, number: tile.number }));
const rows = [
  { name: "Design-system case: overdue", status: "overdue", word: "Overdue" },
  { name: "Design-system case: done", status: "done", word: "Done" },
];

describe("DashboardLook", () => {
  it("fr_062 puts the headline counts above the chart and the chart above the table", () => {
    render(<DashboardLook tiles={tiles} series={series} rows={rows} />);
    const tileList = screen.getAllByTestId("count-tile")[0];
    const chart = screen.getByRole("img", { name: series.label });
    const table = screen.getByTestId("dashboard-table");
    expect(tileList.compareDocumentPosition(chart) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(chart.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("fr_062 shows each status cell as a pill with an icon and the status word", () => {
    render(<DashboardLook tiles={tiles} series={series} rows={rows} />);
    const table = screen.getByTestId("dashboard-table");
    const overdue = within(table).getByText("Overdue").closest(".chip")!;
    expect(overdue.querySelector('[data-icon="overdue"]')).not.toBeNull();
    expect(overdue.className).toContain("status-pill-overdue");
    expect(within(table).getByText("Done").closest(".chip")!.querySelector("[data-icon]")).not.toBeNull();
  });
});
