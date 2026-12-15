// @vitest-environment jsdom
// F-026 T045 (FR-009, FR-013, FR-014): the board's table for one column, which "Show all <n> in the table" opens. It is
// headed by the column's name and its number in words, and lists the column's rows, each opening its page.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { rowOfCase } from "../../../../../tests/support/accountability-rows";
import type { AccountabilityListPage } from "./accountability-client";
import { AccountabilityBoardTable } from "./AccountabilityBoardTable";

afterEach(cleanup);

const page = (total: number): AccountabilityListPage => ({
  rows: [rowOfCase("ACV-COM-OPEN"), rowOfCase("ACV-RSK-OPEN")], pageSize: 25, total, complete: true, droppedFilters: 0,
  appliedFilters: { status: "all-open", column: "open" }, arrange: "column",
});

describe("the board table (FR-009)", () => {
  it("fr_009 is headed by the column and its number in words, and lists its rows as links", () => {
    render(<AccountabilityBoardTable page={page(2)} column="open" />);
    expect(screen.getByRole("heading", { name: "Open, 2 items" })).toBeTruthy();
    expect(screen.getAllByTestId("accountability-row")).toHaveLength(2);
    expect(screen.getByRole("link", { name: rowOfCase("ACV-RSK-OPEN").title }).getAttribute("href")).toBe(`/risks/${rowOfCase("ACV-RSK-OPEN").id}`);
  });
});
