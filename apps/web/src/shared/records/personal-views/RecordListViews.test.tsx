// @vitest-environment jsdom
// F-027 T075 (FR-023, US5 scenario 5): a list built with RecordList saves, with each filter value that names a record,
// the table it names, so the hub checks that record again when the view is opened.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { clearListViewStates, defaultListViewState, saveListViewState } from "../list-view-state";
import { RecordList } from "../RecordList";
import type { RecordsClient } from "../records-client";
import { RecordsSessionProvider } from "../records-context";
import type { PersonalViewsClient } from "./personal-views-client";

afterEach(() => {
  cleanup();
  clearListViewStates();
});

// jsdom has no modal dialogs: opening and closing one is only the `open` attribute here.
HTMLDialogElement.prototype.showModal = function showModal() { this.open = true; };
HTMLDialogElement.prototype.close = function close() { this.open = false; };

const ORGANISATION_ID = "0e5a1000-0000-5000-8000-00000000a001";

describe("T-PV-05 the filters a RecordList view keeps", () => {
  it("fr_023 saves the record table of a filter value that names a record, and none for a plain one", async () => {
    const records = { listRecords: vi.fn(async () => ({ page: { records: [], pageSize: 25 }, startedAgain: false })) };
    const create = vi.fn(async () => ({ id: "v1", version: "1", listId: "a-list", name: "Mine", filters: [], chartColumn: null }));
    const views = { list: vi.fn(async () => []), create } as unknown as PersonalViewsClient;
    saveListViewState("user-1", "a-list", { ...defaultListViewState(), filter: { organisation: ORGANISATION_ID, status: "open" } });

    render(
      <RecordsSessionProvider session={{ client: records as unknown as RecordsClient, userId: "user-1" }}>
        <RecordList
          listId="a-list" table="issues" heading="Issues" searchLabel="Search issues" views="table"
          columns={[{ field: "title", label: "Title" }]} defaultSort={{ field: "title", order: "asc" }}
          filters={[
            { field: "organisation", label: "organisation", recordTable: "organisation", options: [{ value: ORGANISATION_ID, label: "An organisation" }] },
            { field: "status", label: "status", options: [{ value: "open", label: "Open" }] },
          ]}
          emptyState={{ sentence: "No issues." }} recordPath={(id) => `/issues/${id}`} personalViewsClient={views}
        />
      </RecordsSessionProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "Views" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Save current filters…" }));
    const dialog = screen.getByRole("dialog", { name: "Save current filters" });
    fireEvent.change(within(dialog).getByLabelText(/^Name/), { target: { value: "Mine" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    await vi.waitFor(() => expect(create).toHaveBeenCalled());
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      filters: [{ name: "organisation", value: ORGANISATION_ID, recordTable: "organisation" }, { name: "status", value: "open" }],
    }), expect.any(String));
  });
});
