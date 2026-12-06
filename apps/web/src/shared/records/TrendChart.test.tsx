// @vitest-environment jsdom
// F-050 T022 (FR-058; UI-26; TS-08): the trend chart. An inline SVG with role "img" and a label, a visually hidden table of
// the same values (so the chart is not colour alone), colours only from the chart tokens, and no library.
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { styleGuideSample } from "../../../../../tests/support/style-guide-sample";
import { TrendChart } from "./TrendChart";

afterEach(cleanup);

const series = styleGuideSample.series[0];

describe("TrendChart", () => {
  it("fr_058 is an inline svg with role img named by the series label", () => {
    render(<TrendChart label={series.label} points={series.points} />);
    const chart = screen.getByRole("img", { name: series.label });
    expect(chart.tagName.toLowerCase()).toBe("svg");
  });

  it("fr_058 holds a visually hidden table with every period and count of the series", () => {
    render(<TrendChart label={series.label} points={series.points} />);
    const table = screen.getByRole("table", { name: series.label });
    expect(table.closest(".visually-hidden")).not.toBeNull();
    const rows = within(table).getAllByRole("row").slice(1);
    expect(rows.map((row) => row.textContent)).toEqual(series.points.map((point) => `${point.period}${point.count}`));
  });

  it("fr_058 takes its colours from the chart tokens through classes, never a colour literal", () => {
    const { container } = render(<TrendChart label={series.label} points={series.points} />);
    const markup = container.innerHTML;
    expect(markup).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(/i);
    expect(container.querySelector(".trend-line")).not.toBeNull();
  });

  it("fr_058 shows nothing when there is no series", () => {
    const { container } = render(<TrendChart label="Empty" points={[]} />);
    expect(container.innerHTML).toBe("");
  });
});
