// @vitest-environment jsdom
// F-027 T053 and T057 (T-PV-04 words, T-PV-05; FR-021 to FR-023; contracts/dashboards-ui.md section 5): the Views menu,
// its dialogs and the chart, against a stand-in client. The same screen is checked against the started system in
// tests/e2e/dashboards-personal-views.spec.ts.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RecordsProblem } from "../records-client";
import type { ChartRow } from "./chart-counts";
import { PersonalViewChart } from "./PersonalViewChart";
import { PersonalViewsMenu } from "./PersonalViewsMenu";
import type { PersonalView, PersonalViewsClient } from "./personal-views-client";
import { usePersonalViews, type PersonalViewsSetup } from "./usePersonalViews";

afterEach(cleanup);

// jsdom has no modal dialogs: opening and closing one is only the `open` attribute here. The browser's own behaviour
// (focus held inside) is checked in the browser spec.
HTMLDialogElement.prototype.showModal = function showModal() { this.open = true; };
HTMLDialogElement.prototype.close = function close() { this.open = false; };

const view = (over: Partial<PersonalView> = {}): PersonalView => ({
  id: "v1", version: "1", listId: "a-list", name: "Active people", filters: [{ name: "status", value: "active" }], chartColumn: "status", ...over,
});

function standIn(views: PersonalView[], over: Partial<PersonalViewsClient> = {}): PersonalViewsClient {
  return {
    list: vi.fn(async () => views),
    get: vi.fn(async (id: string) => ({ view: views.find((candidate) => candidate.id === id)!, someValuesUnavailable: false })),
    create: vi.fn(async () => views[0]),
    update: vi.fn(async () => views[0]),
    remove: vi.fn(async () => undefined),
    ...over,
  };
}

function Screen({ setup, rows = [] }: { setup: PersonalViewsSetup; rows?: ChartRow[] }) {
  const views = usePersonalViews(setup)!;
  return (
    <>
      <PersonalViewsMenu views={views} />
      <PersonalViewChart views={views} rowsKey="all" readRows={async () => ({ rows })} />
    </>
  );
}

function show(client: PersonalViewsClient, over: Partial<PersonalViewsSetup> = {}, rows?: ChartRow[]) {
  const setup: PersonalViewsSetup = {
    client, listId: "a-list", currentFilters: [], applyFilters: vi.fn(), chartColumns: [{ field: "status", label: "Status" }], ...over,
  };
  render(<Screen setup={setup} rows={rows} />);
  return setup;
}

const openMenu = async () => fireEvent.click(await screen.findByRole("button", { name: "Views" }));
const choose = async (name: string) => {
  await openMenu();
  fireEvent.click(screen.getByRole("menuitemradio", { name }));
};

describe("T-PV-05 a view of a list whose page was removed", () => {
  it("fr_021 stays in the menu, says so, can be deleted and cannot be opened", async () => {
    const client = standIn([view()]);
    const setup = show(client, { listAvailable: false });

    await choose("Active people");

    expect(await screen.findByText("This list is no longer available")).toBeTruthy();
    expect(client.get).not.toHaveBeenCalled();
    expect(setup.applyFilters).not.toHaveBeenCalled();
    await openMenu();
    expect(screen.queryByRole("menuitem", { name: "Save current filters…" })).toBeNull();
    expect(screen.queryByRole("menuitem", { name: "Rename…" })).toBeNull();
    fireEvent.click(screen.getByRole("menuitem", { name: "Delete" }));
    fireEvent.click(within(screen.getByRole("dialog", { name: "Delete the view 'Active people'?" })).getByRole("button", { name: "Delete" }));
    await vi.waitFor(() => expect(client.remove).toHaveBeenCalledWith("v1", "1", expect.any(String)));
  });
});

describe("T-PV-01 and T-PV-04 the words of the menu, the dialog and the chart", () => {
  it("fr_021 shows no menu to a role that may not keep views", async () => {
    const client = standIn([], { list: vi.fn(async () => { throw new RecordsProblem("not_allowed"); }) });
    show(client);
    await vi.waitFor(() => expect(client.list).toHaveBeenCalled());
    expect(screen.queryByRole("button", { name: "Views" })).toBeNull();
  });

  it("fr_021 asks for a name, and says when the name is taken", async () => {
    const client = standIn([view()], { create: vi.fn(async () => { throw new RecordsProblem("conflict", "name"); }) });
    show(client);
    await openMenu();
    fireEvent.click(screen.getByRole("menuitem", { name: "Save current filters…" }));
    const dialog = screen.getByRole("dialog", { name: "Save current filters" });

    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(within(dialog).getByText("Enter a name.")).toBeTruthy();
    expect(client.create).not.toHaveBeenCalled();

    fireEvent.change(within(dialog).getByLabelText(/^Name/), { target: { value: "Active people" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(await within(dialog).findByText("You already have a view with this name on this list.")).toBeTruthy();
  });

  it("fr_022 charts the opened view's column with the row count, a bar a value and a table", async () => {
    const rows = [{ id: "1", value: "Active" }, { id: "2", value: "Active" }, { id: "3", value: "Left" }];
    show(standIn([view()]), {}, rows);
    await choose("Active people");

    const chart = await screen.findByRole("region", { name: "Status — 3 rows" });
    expect(within(chart).getAllByTestId("status-row").map((row) => row.textContent)).toEqual(["Active2", "Left1"]);
    fireEvent.click(within(chart).getByRole("button", { name: "Show as table" }));
    expect(within(chart).getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual(["Value", "Rows"]);
    expect(within(chart).getAllByRole("row")).toHaveLength(3);
  });

  it("fr_022 shows no bars above 1,000 rows", async () => {
    const rows = Array.from({ length: 1001 }, (_unused, index) => ({ id: String(index), value: "Active" }));
    show(standIn([view()]), {}, rows);
    await choose("Active people");

    expect(await screen.findByText("Too many rows to chart. Narrow the filters.")).toBeTruthy();
    expect(screen.queryAllByTestId("status-row")).toHaveLength(0);
  });

  it("fr_023 applies the saved filters and says when some could not be kept", async () => {
    const client = standIn([view({ chartColumn: null })], {
      get: vi.fn(async () => ({ view: view({ filters: [], chartColumn: null }), someValuesUnavailable: true })),
    });
    const setup = show(client);
    await choose("Active people");

    expect(await screen.findByText("Some saved filter values are no longer available")).toBeTruthy();
    expect(setup.applyFilters).toHaveBeenCalledWith([]);
  });
});
