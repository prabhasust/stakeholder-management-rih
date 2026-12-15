// @vitest-environment jsdom
// F-025 T064 (FR-011, FR-020; TS-22), list part: the rows the backend gave, in its order, with position, name and type,
// organisation, status in icon and word, primary owner and date; no score; M-07, M-09, M-10 and M-12 in their states.
// The browser checks against the answer key are tests/e2e/relationship-priority.spec.ts.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PriorityList, type PriorityListView } from "../../apps/web/src/features/relationships/PriorityList";
import type { PriorityRow } from "../../apps/web/src/features/relationships/relationship-client";
import { RELATIONSHIP_WORDS } from "../../apps/web/src/features/relationships/relationship-messages";

afterEach(cleanup);

const ORG = "44444444-4444-4444-8444-444444444444";
const row = (position: number, kind: "person" | "organisation", name: string, relationshipStatus: PriorityRow["relationshipStatus"]): PriorityRow => ({
  position,
  stakeholder: { kind, id: `0000000${position}-0000-4000-8000-000000000000`, name, sensitivity: "general" },
  organisation: kind === "person" ? { id: ORG, name: "Test Department" } : null,
  relationshipStatus,
  primaryOwner: position === 2 ? null : { id: "22222222-2222-4222-8222-222222222222", displayName: "Owner One" },
  latestAssessedOn: "2026-11-27T01:00:00.000Z",
});
const view = (rows: PriorityRow[], extra: Partial<PriorityListView> = {}): PriorityListView =>
  ({ assessmentAccess: true, settingsReady: true, rows, total: rows.length, complete: true, hasMore: false, ...extra });
const three = [row(1, "person", "Test Person One", "at-risk"), row(2, "organisation", "Test Org Two", "steady"), row(3, "person", "Test Person Three", "strong")];

describe("TS-22 the priority list", () => {
  it("fr_011 shows the heading with the total and each row's six facts in the backend's order", () => {
    render(<PriorityList view={view(three, { total: 12 })} />);
    expect(screen.getByRole("heading", { name: "Priority list (12)" })).toBeTruthy();
    const rows = screen.getAllByTestId("priority-row");
    expect(rows.map((one) => within(one).getAllByRole("cell")[0].textContent)).toEqual(["1", "2", "3"]);
    const first = within(rows[0]);
    expect(first.getByRole("link", { name: "Test Person One" })).toBeTruthy();
    expect(first.getByText("Person")).toBeTruthy();
    expect(first.getByRole("link", { name: "Test Department" })).toBeTruthy();
    expect(first.getByTestId("relationship-status-chip").textContent).toBe("At risk");
    expect(first.getByText("Owner One")).toBeTruthy();
    expect(first.getByText("27 Nov 2026")).toBeTruthy();
    expect(within(rows[1]).getByText("Organisation")).toBeTruthy();
    expect(within(rows[1]).getByText("No owner")).toBeTruthy();
  });

  it("fr_011 links each name to the stakeholder's own page", () => {
    render(<PriorityList view={view(three)} />);
    const links = screen.getAllByRole("link").map((link) => link.getAttribute("href"));
    expect(links).toContain("/stakeholders/people/00000001-0000-4000-8000-000000000000");
    expect(links).toContain("/stakeholders/organisations/00000002-0000-4000-8000-000000000000");
  });

  it("nfr_002 shows no score, and no number beside a person but the position and the date", () => {
    const { container } = render(<PriorityList view={view(three)} />);
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/score|rating|scope/i);
    for (const one of screen.getAllByTestId("priority-row")) {
      const numbers = within(one).getAllByRole("cell").map((cell) => cell.textContent ?? "").filter((words) => /\d/.test(words));
      // Position, and the date "27 Nov 2026": nothing else.
      expect(numbers).toHaveLength(2);
    }
  });

  it("fr_011 offers Show more only when the backend has another page", () => {
    const more = vi.fn();
    const { rerender } = render(<PriorityList view={view(three, { hasMore: true })} onShowMore={more} />);
    fireEvent.click(screen.getByRole("button", { name: "Show more" }));
    expect(more).toHaveBeenCalledTimes(1);
    rerender(<PriorityList view={view(three)} onShowMore={more} />);
    expect(screen.queryByRole("button", { name: "Show more" })).toBeNull();
  });
});

describe("TS-22 the list's states", () => {
  it("fr_007 a caller without the profile sees Hidden and M-07 and nothing else", () => {
    const { container } = render(<PriorityList view={view([], { assessmentAccess: false, total: undefined, complete: undefined })} />);
    expect(screen.getByTestId("relationship-status-chip").textContent).toBe("Hidden");
    expect(screen.getByText(RELATIONSHIP_WORDS.M07)).toBeTruthy();
    expect(screen.queryByRole("heading")).toBeNull();
    expect(screen.queryByRole("table")).toBeNull();
    expect(container.textContent).not.toMatch(/\d/);
  });

  it("fr_011 no match shows M-09", () => {
    render(<PriorityList view={view([], { total: 0 })} />);
    expect(screen.getByText(RELATIONSHIP_WORDS.M09)).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("fr_011 a read cut at 1,000 says so (M-10) and still lists what it read", () => {
    render(<PriorityList view={view(three, { complete: false })} />);
    expect(screen.getByText(RELATIONSHIP_WORDS.M10)).toBeTruthy();
    expect(screen.getAllByTestId("priority-row")).toHaveLength(3);
  });

  it("fr_011 a missing setting shows M-12 and no list", () => {
    render(<PriorityList view={view([], { settingsReady: false, total: undefined })} />);
    expect(screen.getByText(RELATIONSHIP_WORDS.M12)).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });
});
