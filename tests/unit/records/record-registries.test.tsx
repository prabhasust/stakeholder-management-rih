// @vitest-environment jsdom
// T028 (TS-21; FR-021, FR-043, FR-044, FR-016): the registries later features fill. Quick create lists only registered
// create actions the user's access allows and is not shown with none; record-page slots are empty until filled and
// empty again after; the palette shows a page's registered entries next to the pages and runs the same function as the
// page's button.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { CommandPalette } from "../../../apps/web/src/features/shell/components/CommandPalette";
import { QuickCreate } from "../../../apps/web/src/shared/records/QuickCreate";
import { RecordList } from "../../../apps/web/src/shared/records/RecordList";
import type { RecordsClient, RecordView } from "../../../apps/web/src/shared/records/records-client";
import { RecordsSessionProvider } from "../../../apps/web/src/shared/records/records-context";
import { useRegisterPaletteEntries, type PaletteEntry } from "../../../apps/web/src/shared/records/palette-hook";
import { allowedQuickCreates, registerQuickCreate, type QuickCreateEntry } from "../../../apps/web/src/shared/records/quick-create-registry";
import { recordPageSlotsOf, registerRecordPageSlots } from "../../../apps/web/src/shared/records/record-page-slots";
import { installDialogStandIn } from "../../helpers/dialog-stand-in";

beforeAll(installDialogStandIn);
afterEach(cleanup);

const entry = (label: string, kindClass: QuickCreateEntry["kindClass"]): QuickCreateEntry => ({ label, kindClass, run: vi.fn() });

describe("quick create registry", () => {
  it("fr_021 lists only the registered entries whose class holds create", () => {
    const issue = entry("New issue", "business");
    const report = entry("New report", "report");
    expect(allowedQuickCreates([issue, report], { business: ["view", "create"], report: ["view"] })).toEqual([issue]);
    expect(allowedQuickCreates([issue, report], {})).toEqual([]);
  });

  it("fr_021 the header's (+) is not shown when nothing is registered, and asks for nothing", () => {
    const getMyAccess = vi.fn();
    render(<QuickCreate getMyAccess={getMyAccess} />);
    expect(screen.queryByTestId("quick-create")).toBeNull();
    expect(getMyAccess).not.toHaveBeenCalled();
  });

  it("fr_021 the header's (+) lists the allowed entries and is hidden when the user may create none", async () => {
    const issue = entry("New issue", "business");
    const unregister = registerQuickCreate(issue);
    try {
      render(<QuickCreate getMyAccess={async () => ({ actions: { business: ["view", "create"] } })} />);
      fireEvent.click(await screen.findByRole("button", { name: "Create" }));
      fireEvent.click(screen.getByRole("menuitem", { name: "New issue" }));
      expect(issue.run).toHaveBeenCalledTimes(1);
      cleanup();
      render(<QuickCreate getMyAccess={async () => ({ actions: { business: ["view"] } })} />);
      await act(async () => { await Promise.resolve(); });
      expect(screen.queryByTestId("quick-create")).toBeNull();
    } finally {
      unregister();
    }
  });
});

describe("record page slots", () => {
  it("fr_043 a slot is empty until a feature fills it, and empty again after", () => {
    expect(recordPageSlotsOf("issue").whyCanISeeThis).toBeUndefined();
    const why = () => "Because it is in your scope.";
    const unregister = registerRecordPageSlots("issue", { whyCanISeeThis: why });
    expect(recordPageSlotsOf("issue").whyCanISeeThis).toBe(why);
    expect(recordPageSlotsOf("organisation").whyCanISeeThis).toBeUndefined();
    unregister();
    expect(recordPageSlotsOf("issue").whyCanISeeThis).toBeUndefined();
  });
});

describe("T039 the list page's palette entries (FR-044, Story 3 scenario 10)", () => {
  /** Two records as the list door returns them; the second has its name masked. */
  function recordOf(id: string, title: string | null): RecordView {
    return {
      id, table: "issue", version: "1", displayName: title, state: "active", sensitivity: "general",
      fields: { title }, maskedFields: title === null ? ["title"] : [], allowedActions: ["view"],
      // CR-F050-02: every record view now carries the trust facts.
      trust: { whoCanSee: "Only people with access to these records can see this.", source: "hub", sourceLink: null, checked: "entered", unverified: false, aiSuggestedFields: [] },
    };
  }
  const shownPage = [recordOf("11111111-1111-4111-8111-111111111111", "An issue on the page"), recordOf("22222222-2222-4222-8222-222222222222", null)];

  function listWith(records: RecordView[]) {
    const client = {
      listRecords: vi.fn(async () => ({ page: { records, count: records.length, pageSize: 25 }, startedAgain: false })),
    } as unknown as RecordsClient;
    return (
      <RecordsSessionProvider session={{ client, userId: "user-1" }}>
        <RecordList
          listId="test-issues" table="issue" heading="Issues" columns={[{ field: "title", label: "Title" }]}
          defaultSort={{ field: "title", order: "asc" }} views="table" emptyState={{ sentence: "Nothing." }}
          recordPath={(id) => `/framework/records/issue/${id}`} searchLabel="Search issues"
        />
        <CommandPalette allowedKeys={[]} />
      </RecordsSessionProvider>
    );
  }

  it("fr_044 Ctrl+K on a list page lists Go to record for each record on the shown page", async () => {
    render(listWith(shownPage));
    await screen.findByText("An issue on the page");
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    const names = screen.getAllByTestId("command-palette-option").map((option) => option.textContent);
    expect(names).toEqual(expect.arrayContaining(["Go to record: An issue on the page", "Go to record: Hidden"]));
    expect(names.filter((name) => name?.startsWith("Go to record"))).toHaveLength(2);
  });

  it("fr_019 W3: a masked name column shows Hidden with the lock, inside the row's link", async () => {
    render(listWith(shownPage));
    await screen.findByText("An issue on the page");
    const row = document.querySelector(`[data-record-id='${shownPage[1].id}']`) as HTMLElement;
    const link = row.querySelector("a") as HTMLAnchorElement;
    expect(link.getAttribute("href")).toBe(`/framework/records/issue/${shownPage[1].id}`);
    const masked = link.querySelector("[data-testid='masked-value']") as HTMLElement;
    expect(masked.textContent).toContain("Hidden");
    expect(masked.querySelectorAll("[data-icon='lock']")).toHaveLength(1);
    expect(link.textContent).not.toContain("Open record");
  });

  it("fr_044 a Go to record entry opens the same address as the row's link", async () => {
    window.history.replaceState({}, "", "/framework/lists/issue");
    render(listWith(shownPage));
    const link = await screen.findByRole("link", { name: "An issue on the page" });
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    fireEvent.click(screen.getByText("Go to record: An issue on the page", { selector: "[data-testid='command-palette-option']" }));
    expect(window.location.pathname).toBe(link.getAttribute("href"));
  });

  it("fr_044 the entries go when the list page closes", async () => {
    const { unmount } = render(listWith(shownPage));
    await screen.findByText("An issue on the page");
    unmount();
    render(<CommandPalette allowedKeys={[]} />);
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(screen.queryAllByTestId("command-palette-option")).toEqual([]);
  });
});

describe("palette hook", () => {
  function Page({ entries }: { entries: PaletteEntry[] }) {
    useRegisterPaletteEntries(entries.map((candidate) => candidate.id).join(","), entries);
    return <button type="button" onClick={entries[0].run}>{entries[0].label}</button>;
  }

  it("fr_044 the palette shows a page's entries while it is shown and runs the same function as its button", () => {
    const refresh = vi.fn();
    const entries = [{ id: "go", label: "Go to record: An issue", run: vi.fn() }, { id: "refresh", label: "Refresh", run: refresh }];
    const { unmount } = render(<><Page entries={[entries[1], entries[0]]} /><CommandPalette allowedKeys={[]} /></>);
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    const names = screen.getAllByTestId("command-palette-option").map((option) => option.textContent);
    expect(names).toEqual(expect.arrayContaining(["Go to record: An issue", "Refresh"]));
    fireEvent.click(screen.getByText("Refresh", { selector: "[data-testid='command-palette-option']" }));
    fireEvent.click(screen.getByRole("button", { name: "Refresh", hidden: true }));
    expect(refresh).toHaveBeenCalledTimes(2);
    unmount();
    render(<CommandPalette allowedKeys={[]} />);
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(screen.queryAllByTestId("command-palette-option")).toEqual([]);
  });
});
