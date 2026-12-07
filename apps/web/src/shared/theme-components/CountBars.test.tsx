// @vitest-environment jsdom
// F-051 T014 (TS-09; FR-064): counts by group as bar rows. Every number is in words; groups past 8 are summed.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { CountBars } from "./CountBars";

afterEach(cleanup);

it("draws at most 8 groups and sums the rest as Other types", () => {
  const groups = Array.from({ length: 11 }, (_, index) => ({ name: `Type ${index + 1}`, count: 1 }));
  render(<CountBars groups={groups} total={11} />);
  const rows = screen.getAllByTestId("status-row");
  expect(rows).toHaveLength(9);
  expect(rows[8].textContent).toBe("Other types3 (27%)");
});
