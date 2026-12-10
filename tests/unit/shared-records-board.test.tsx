// @vitest-environment jsdom
// F-021 T063 (FR-017, FR-019, FR-021, FR-030, NFR-UX-01, NFR-UX-03): the shared parts of the commitments list, board and page,
// built from F-050's primitives. They are shared because the next work records (an issue, a risk) draw the same.
// - `Board` shows its columns in the order given, each with its heading, its total and each card; an empty column says "None";
//   a column with more than it shows offers "Show all <n> in the table".
// - `PinnedGroups` shows the "Overdue" group before "Due soon", each with its count; a group with none is not drawn.
// - `WorkRecordHighlights` shows exactly four header facts and "Hidden" for a hidden one.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Board } from "../../apps/web/src/shared/records/Board";
import { PinnedGroups } from "../../apps/web/src/shared/records/PinnedGroups";
import { WorkRecordHighlights } from "../../apps/web/src/shared/records/WorkRecordHighlights";

afterEach(cleanup);

interface Card { id: string; title: string }
const card = (id: string): Card => ({ id, title: `Card ${id}` });

describe("Board (FR-019, FR-021)", () => {
  const columns = [
    { id: "open", title: "Open", total: 3, cards: [card("a"), card("b")] },
    { id: "in-progress", title: "In progress", total: 0, cards: [] },
    { id: "overdue", title: "Overdue", total: 1, cards: [card("c")] },
    { id: "done", title: "Done", total: 0, cards: [] },
  ];
  const board = (extra: Partial<Parameters<typeof Board<Card>>[0]> = {}) => (
    <Board columns={columns} cardId={(each) => each.id} renderCard={(each) => <span>{each.title}</span>} {...extra} />
  );

  it("fr_019 shows its columns in the order given, each with its heading and total", () => {
    render(board());
    const shown = screen.getAllByTestId("board-column");
    expect(shown.map((column) => within(column).getByRole("heading").textContent)).toEqual(["Open (3)", "In progress (0)", "Overdue (1)", "Done (0)"]);
  });

  it("fr_021 a dragged card dropped on another column is reported; a drop on its own column and a card that may not be dragged are not", () => {
    const onDropCard = vi.fn();
    render(board({ onDropCard, canDrag: (each) => each.id !== "b" }));
    const cards = screen.getAllByTestId("board-card");
    expect(cards.map((each) => each.getAttribute("draggable"))).toEqual(["true", "false", "true"]);
    const store = new Map<string, string>();
    const dataTransfer = { setData: (type: string, value: string) => store.set(type, value), getData: (type: string) => store.get(type) ?? "" };
    const [open, inProgress] = screen.getAllByTestId("board-column");
    fireEvent.dragStart(cards[0], { dataTransfer });
    fireEvent.drop(open, { dataTransfer });
    expect(onDropCard).not.toHaveBeenCalled();
    fireEvent.drop(inProgress, { dataTransfer });
    expect(onDropCard).toHaveBeenCalledWith("a", "open", "in-progress");
  });

  it("nfr_ux_03 the arrow keys move focus between cards: down within a column, right to the next column that has one", () => {
    render(board());
    const [a, b, c] = screen.getAllByTestId("board-card");
    a.focus();
    fireEvent.keyDown(a, { key: "ArrowDown" });
    expect(document.activeElement).toBe(b);
    fireEvent.keyDown(b, { key: "ArrowRight" });
    expect(document.activeElement).toBe(c);
    // Left from the first card of the Overdue column lands on the same place in the Open column.
    fireEvent.keyDown(c, { key: "ArrowLeft" });
    expect(document.activeElement).toBe(a);
  });

  it("fr_019 shows each card in its column, in order", () => {
    render(board());
    const [open, , overdue] = screen.getAllByTestId("board-column");
    expect(within(open).getAllByTestId("board-card").map((each) => each.textContent)).toEqual(["Card a", "Card b"]);
    expect(within(overdue).getAllByTestId("board-card").map((each) => each.textContent)).toEqual(["Card c"]);
  });

  it("fr_019 says None in a column with no card, and shows no count of what it may not hold", () => {
    render(board());
    const empty = screen.getAllByTestId("board-column")[1];
    expect(within(empty).getByText("None")).toBeTruthy();
    expect(within(empty).queryAllByTestId("board-card")).toHaveLength(0);
  });

  it("fr_021 offers Show all <n> in the table only for a column with more than it shows, and says which column", () => {
    const asked = vi.fn();
    render(board({ onShowAll: asked }));
    const [open, inProgress] = screen.getAllByTestId("board-column");
    fireEvent.click(within(open).getByRole("button", { name: "Show all 3 in the table" }));
    expect(asked).toHaveBeenCalledWith("open");
    expect(within(inProgress).queryByRole("button", { name: /Show all/ })).toBeNull();
    expect(screen.getAllByRole("button", { name: /Show all/ })).toHaveLength(1);
  });

  it("fr_019 draws what the caller gives for each card's own controls", () => {
    render(board({ cardControls: (each) => <button type="button">Move {each.id}</button> }));
    expect(screen.getByRole("button", { name: "Move a" })).toBeTruthy();
    expect(screen.getAllByRole("button", { name: /^Move / })).toHaveLength(3);
  });
});

describe("PinnedGroups (FR-017)", () => {
  it("fr_017 shows the Overdue group before Due soon, each with its count", () => {
    render(<PinnedGroups groups={[
      { id: "overdue", title: "Overdue", count: 2, children: <p>late rows</p> },
      { id: "due-soon", title: "Due soon", count: 5, children: <p>soon rows</p> },
    ]} />);
    const groups = screen.getAllByTestId("pinned-group");
    expect(groups.map((group) => within(group).getByRole("heading").textContent)).toEqual(["Overdue (2)", "Due soon (5)"]);
    expect(groups[0].getAttribute("data-group")).toBe("overdue");
    expect(within(groups[1]).getByText("soon rows")).toBeTruthy();
  });

  it("fr_017 puts Overdue first whatever order they are given, and leaves out a group with none", () => {
    render(<PinnedGroups groups={[
      { id: "due-soon", title: "Due soon", count: 5, children: <p>soon rows</p> },
      { id: "overdue", title: "Overdue", count: 0, children: <p>late rows</p> },
    ]} />);
    expect(screen.getAllByTestId("pinned-group").map((group) => group.getAttribute("data-group"))).toEqual(["due-soon"]);
    cleanup();
    render(<PinnedGroups groups={[
      { id: "due-soon", title: "Due soon", count: 1, children: <p>soon rows</p> },
      { id: "overdue", title: "Overdue", count: 1, children: <p>late rows</p> },
    ]} />);
    expect(screen.getAllByTestId("pinned-group").map((group) => group.getAttribute("data-group"))).toEqual(["overdue", "due-soon"]);
  });

  it("nfr_ux_03 shows each group with an icon and its word, so colour is never the only signal", () => {
    render(<PinnedGroups groups={[{ id: "overdue", title: "Overdue", count: 1, children: null }]} />);
    const heading = within(screen.getByTestId("pinned-group")).getByRole("heading");
    expect(heading.querySelector("[data-icon]")).not.toBeNull();
    expect(heading.textContent).toContain("Overdue");
  });
});

describe("WorkRecordHighlights (FR-030, NFR-UX-01)", () => {
  const facts = [
    { label: "Made by", content: "Client" },
    { label: "Made to", hidden: true },
    { label: "Owner", content: "A. Owner" },
    { label: "Due", content: "27 Nov 2026" },
  ] as const;

  it("fr_030 shows exactly four header facts, each with its label", () => {
    render(<WorkRecordHighlights title="Send the draft" kind="commitment" facts={facts} actions={null} />);
    const shown = screen.getAllByTestId("highlight-fact");
    expect(shown).toHaveLength(4);
    expect(shown.map((fact) => fact.querySelector("dt")?.textContent)).toEqual(["Made by", "Made to", "Owner", "Due"]);
  });

  it("fr_030 shows Hidden with a lock for a hidden fact, and never a value for it", () => {
    render(<WorkRecordHighlights title="Send the draft" kind="commitment" facts={facts} actions={null} />);
    const hidden = screen.getAllByTestId("highlight-fact")[1];
    expect(within(hidden).getByText("Hidden")).toBeTruthy();
    expect(hidden.querySelector('[data-icon="lock"]')).not.toBeNull();
    expect(within(hidden).queryByText("Client")).toBeNull();
  });

  it("nfr_ux_01 shows the record's name and kind, the sensitivity mark only above general, and the actions it is given", () => {
    render(<WorkRecordHighlights title="Send the draft" kind="commitment" sensitivity="restricted" facts={facts} actions={<button type="button">Edit</button>} />);
    expect(screen.getByText("Send the draft")).toBeTruthy();
    expect(screen.getByText("Commitment")).toBeTruthy();
    expect(screen.getByText("Ministerial – restricted")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Edit" })).toBeTruthy();
    cleanup();
    render(<WorkRecordHighlights title="Send the draft" kind="commitment" sensitivity="general" facts={facts} actions={null} />);
    expect(screen.queryByText("General")).toBeNull();
  });
});
