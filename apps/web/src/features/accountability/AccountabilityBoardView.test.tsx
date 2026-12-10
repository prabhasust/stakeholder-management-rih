// @vitest-environment jsdom
// F-026 T045 (TS-13, TS-22; FR-007, FR-008, FR-013, FR-014, F-021 FR-021, F-050 FR-030, FS-ACV-02): the board.
// - A card shows the type strip (icon and word), the title, the owner's initials and name, the due date or "No due date",
//   and the status pill; a commitment card opens its page.
// - Each column heading states its number in words; a column over 25 offers "Show all <n> in the table".
// - Under the default status the Closed column says "Closed items are not included." with "Include closed items".
// - No card can be dragged and there is no "Move to" menu: the view only shows.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { rowOfCase } from "../../../../../tests/support/accountability-rows";
import type { AccountabilityBoardReply } from "./accountability-client";
import { AccountabilityBoardView } from "./AccountabilityBoardView";

afterEach(cleanup);

function boardOf(open: number): AccountabilityBoardReply {
  const openRows = [rowOfCase("ACV-COM-OPEN"), rowOfCase("ACV-ISS-OPEN")];
  return {
    columns: [
      { column: "open", rows: openRows, total: open },
      { column: "in-progress", rows: [rowOfCase("ACV-COM-INPROG")], total: 1 },
      { column: "overdue", rows: [rowOfCase("ACV-COM-OVD")], total: 1 },
      { column: "closed", rows: [], total: 0 },
    ],
    complete: true, droppedFilters: 0, appliedFilters: { status: "all-open" },
  };
}

function show(open = 2, status: "all-open" | "all" = "all-open") {
  const onShowAll = vi.fn();
  const onIncludeClosed = vi.fn();
  render(<AccountabilityBoardView board={boardOf(open)} status={status} onShowAll={onShowAll} onIncludeClosed={onIncludeClosed} />);
  return { onShowAll, onIncludeClosed };
}

const cardOf = (caseId: string) => screen.getAllByTestId("board-card").find((card) => card.getAttribute("data-card-id") === rowOfCase(caseId).id)!;

describe("the board (FR-007, FR-013)", () => {
  it("fr_007 a card shows the type strip, title, owner, due date and status pill", () => {
    show();
    const card = cardOf("ACV-COM-OPEN");
    expect(within(card).getByText("Commitment")).toBeTruthy();
    expect(card.querySelector("svg")).not.toBeNull();
    expect(within(card).getByText(rowOfCase("ACV-COM-OPEN").title)).toBeTruthy();
    expect(within(card).getAllByText(rowOfCase("ACV-COM-OPEN").owner!.displayName).length).toBeGreaterThan(0);
    expect(within(card).getByText(/^\d{1,2} [A-Z][a-z]{2} \d{4}$/)).toBeTruthy();
    expect(within(card).getByTestId("status-pill")).toBeTruthy();
    expect(within(cardOf("ACV-ISS-OPEN")).getByText("No due date")).toBeTruthy();
  });

  it("fr_008 a commitment card opens its page", () => {
    show();
    expect(within(cardOf("ACV-COM-OPEN")).getByRole("link").getAttribute("href")).toBe(`/my-commitments/${rowOfCase("ACV-COM-OPEN").id}`);
  });

  it("fr_014 each column heading states its number in words", () => {
    show();
    expect(screen.getByRole("heading", { name: "Open, 2 items" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "In progress, 1 item" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Closed, 0 items" })).toBeTruthy();
  });

  it("fr_009 a column over 25 offers Show all in the table", () => {
    const { onShowAll } = show(30);
    fireEvent.click(screen.getByRole("button", { name: "Show all 30 in the table" }));
    expect(onShowAll).toHaveBeenCalledWith("open");
  });

  it("fr_009 under the default the Closed column says closed items are not included, with a way to include them", () => {
    const { onIncludeClosed } = show();
    const closed = screen.getAllByTestId("board-column").find((column) => column.getAttribute("data-column") === "closed")!;
    expect(within(closed).getByText("Closed items are not included.")).toBeTruthy();
    fireEvent.click(within(closed).getByRole("button", { name: "Include closed items" }));
    expect(onIncludeClosed).toHaveBeenCalled();
    cleanup();
    show(2, "all");
    expect(screen.queryByText("Closed items are not included.")).toBeNull();
  });

  it("fr_007 no card can be dragged and there is no Move to menu", () => {
    show();
    for (const card of screen.getAllByTestId("board-card")) expect(card.getAttribute("draggable")).not.toBe("true");
    expect(screen.queryByText(/Move to/)).toBeNull();
  });
});
