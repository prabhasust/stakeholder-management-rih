// @vitest-environment jsdom
// F-026 T014 (TS-23; FR-004, FR-014; CR-F026-01): `PinnedGroups` may leave its number out. The accountability list groups
// rows by owner, and a number beside an owner's group would read as a measure of that person (Q3, P-02). With
// `showCount={false}` a heading holds no digit and a group with no rows is still not drawn; without it, the heading
// shows the count as F-021's commitments list needs (its own tests in tests/unit/shared-records-board.test.tsx stay unchanged).
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PinnedGroups, type PinnedGroup } from "./PinnedGroups";

afterEach(cleanup);

const groups: PinnedGroup[] = [
  { id: "overdue", title: "Overdue", count: 3, children: <p>overdue rows</p> },
  { id: "due-soon", title: "Due soon", count: 0, children: <p>due soon rows</p> },
];

const headings = () => screen.getAllByTestId("pinned-group").map((group) => within(group).getByRole("heading").textContent ?? "");

describe("PinnedGroups showCount (CR-F026-01)", () => {
  it("fr_004 fr_014 with showCount false a heading holds no digit, and a group with count 0 is not drawn", () => {
    render(<PinnedGroups groups={groups} showCount={false} />);
    expect(headings()).toEqual(["Overdue"]);
    for (const heading of headings()) expect(heading).not.toMatch(/\d/);
    expect(screen.queryByText("due soon rows")).toBeNull();
  });

  it("fr_004 by default the heading still shows the count", () => {
    render(<PinnedGroups groups={groups} />);
    expect(headings()).toEqual(["Overdue (3)"]);
  });
});
