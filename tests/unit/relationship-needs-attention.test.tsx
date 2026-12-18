// @vitest-environment jsdom
// F-025 T079 (FR-015, FR-016; TS-23), full-list part: each row's name with type, reasons in words and the "You own this" marker,
// the door's order kept; M-11 when empty; M-12 when a setting is missing. The Home row is relationship-home-row.test.ts.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NeedsAttentionList, type NeedsAttentionView } from "../../apps/web/src/features/relationships/NeedsAttentionPage";
import { RELATIONSHIP_WORDS } from "../../apps/web/src/features/relationships/relationship-messages";

afterEach(cleanup);

const view = (extra: Partial<NeedsAttentionView> = {}): NeedsAttentionView => ({
  settingsReady: true, hasMore: false, total: 3,
  items: [
    { stakeholder: { kind: "person", id: "00000001-0000-4000-8000-000000000000", name: "Test Person One", sensitivity: "general" }, owned: true,
      reasons: [{ kind: "status", relationshipStatus: "at-risk" }, { kind: "no-contact", days: 74 }] },
    { stakeholder: { kind: "organisation", id: "10000002-0000-4000-8000-000000000000", name: "Test Org Two", sensitivity: "general" }, owned: false,
      reasons: [{ kind: "no-contact", days: 61 }] },
  ],
  ...extra,
});

describe("TS-23 the needs-attention list", () => {
  it("fr_015 shows the heading with the total, each name with its type, reasons in words and the owner marker", () => {
    render(<NeedsAttentionList view={view()} />);
    expect(screen.getByRole("heading", { name: "Needs attention (3)" })).toBeTruthy();
    const rows = screen.getAllByTestId("needs-attention-row");
    expect(rows).toHaveLength(2);
    const first = within(rows[0]);
    expect(first.getByRole("link", { name: "Test Person One" })).toBeTruthy();
    expect(first.getByText("Person")).toBeTruthy();
    expect(first.getByText("Relationship status At risk")).toBeTruthy();
    expect(first.getByText("No interaction for 74 days")).toBeTruthy();
    expect(first.getByText("You own this")).toBeTruthy();
    expect(within(rows[1]).getByText("Organisation")).toBeTruthy();
    expect(within(rows[1]).queryByText("You own this")).toBeNull();
  });

  it("fr_015 a list of no-contact reasons only (a caller without the profile) shows no status word", () => {
    const only = view({ items: view().items.slice(1) });
    const { container } = render(<NeedsAttentionList view={only} />);
    expect(container.textContent).not.toMatch(/Relationship status/);
    expect(container.textContent).toContain("No interaction for 61 days");
  });

  it("fr_015 empty shows M-11, and a missing setting shows M-12 and no list", () => {
    render(<NeedsAttentionList view={view({ items: [], total: 0 })} />);
    expect(screen.getByText(RELATIONSHIP_WORDS.M11)).toBeTruthy();
    cleanup();
    render(<NeedsAttentionList view={view({ settingsReady: false, items: [], total: undefined })} />);
    expect(screen.getByText(RELATIONSHIP_WORDS.M12)).toBeTruthy();
    expect(screen.queryByTestId("needs-attention")).toBeNull();
  });

  it("fr_015 offers Show more only when the backend has another page", () => {
    const more = vi.fn();
    render(<NeedsAttentionList view={view({ hasMore: true })} onShowMore={more} />);
    fireEvent.click(screen.getByRole("button", { name: "Show more" }));
    expect(more).toHaveBeenCalledTimes(1);
  });
});
