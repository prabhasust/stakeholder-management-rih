// @vitest-environment jsdom
// F-030 T030 (T-SR-01 for the shared parts; FR-009, FR-010, FR-013, NFR-UX-03, NFR-UX-04, NFR-UX-09): the three shared document parts
// render from their props. Written after the components (T032), so it was not seen failing first; the component's own props are the test.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AiDraftRow } from "../../../../apps/web/src/shared/theme-components/AiDraftRow";
import { CitationLink } from "../../../../apps/web/src/shared/theme-components/CitationLink";
import { DocSectionNav } from "../../../../apps/web/src/shared/theme-components/DocSectionNav";

afterEach(cleanup);

describe("DocSectionNav", () => {
  it("fr_009 lists each section as a link with its count, and a click moves focus to the heading", () => {
    render(<div><DocSectionNav label="In this brief" sections={[{ id: "s-one", title: "Key contacts", count: 3 }, { id: "s-two", title: "Risks", count: 0 }]} /><h2 id="s-two" tabIndex={-1}>Risks</h2></div>);
    const nav = screen.getByRole("navigation", { name: "In this brief" });
    expect(within(nav).getAllByRole("link").map((link) => link.textContent)).toEqual(["Key contacts", "Risks"]);
    expect(nav.textContent).toContain("(3)");
    fireEvent.click(within(nav).getByRole("link", { name: "Risks" }));
    expect(document.activeElement?.id).toBe("s-two");
  });
});

describe("CitationLink", () => {
  const citation = { number: 2, table: "position-version", title: "Version 3", noPageYet: true } as const;

  it("fr_010 the number is a button named for its source, and a choice reports the citation", () => {
    const onSelect = vi.fn();
    render(<CitationLink citation={citation} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("button", { name: "Source 2: Version 3" }));
    expect(onSelect).toHaveBeenCalledWith(citation);
  });

  it("fr_010 a source with no page says 'No page yet' and has no link; one with a page has Open source", () => {
    const { rerender } = render(<CitationLink citation={citation} showSource />);
    expect(screen.getByText("No page yet")).toBeTruthy();
    expect(screen.queryAllByRole("link")).toHaveLength(0);
    rerender(<CitationLink citation={{ number: 1, table: "person", title: "A person", link: "/stakeholders/people/abc", noPageYet: false }} showSource />);
    expect(screen.getByRole("link", { name: "Open source: A person" }).getAttribute("href")).toBe("/stakeholders/people/abc");
    expect(screen.queryByText("No page yet")).toBeNull();
  });
});

describe("AiDraftRow", () => {
  it("fr_013 a draft says AI in words and offers Confirm, Edit and Remove", () => {
    const [confirm, edit, remove] = [vi.fn(), vi.fn(), vi.fn()];
    render(<ul><AiDraftRow text="A statement." state="ai-draft" onConfirm={confirm} onEdit={edit} onRemove={remove} /></ul>);
    expect(screen.getByText("AI")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Confirm AI statement" }));
    fireEvent.click(screen.getByRole("button", { name: "Edit AI statement" }));
    fireEvent.click(screen.getByRole("button", { name: "Remove AI statement" }));
    expect([confirm, edit, remove].map((one) => one.mock.calls.length)).toEqual([1, 1, 1]);
  });

  it("nfr_ux_04 a confirmed statement says 'AI, confirmed' and has no action", () => {
    render(<ul><AiDraftRow text="A statement." state="ai-confirmed" /></ul>);
    expect(screen.getByText("AI, confirmed")).toBeTruthy();
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
