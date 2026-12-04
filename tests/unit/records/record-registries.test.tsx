// @vitest-environment jsdom
// T028 (TS-21; FR-021, FR-043, FR-044, FR-016): the registries later features fill. Quick create lists only registered
// create actions the user's access allows and is not shown with none; record-page slots are empty until filled and
// empty again after; the palette shows a page's registered entries next to the pages and runs the same function as the
// page's button.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { CommandPalette } from "../../../apps/web/src/features/shell/components/CommandPalette";
import { QuickCreate } from "../../../apps/web/src/shared/records/QuickCreate";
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
