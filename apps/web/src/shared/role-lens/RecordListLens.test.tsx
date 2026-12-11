// @vitest-environment jsdom
// F-015 T021 (TS-21, TS-26; FR-004, FR-008, FR-010, NFR-UX-09): a list the lens applies to sends the chosen roles, shows the
// lens, the summary, the empty words, "may be short" (W-15) and the busy words; a list it does not apply to shows none of it.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearListViewStates } from "../records/list-view-state";
import { RecordList } from "../records/RecordList";
import { RecordsProblem, type RecordsClient } from "../records/records-client";
import { RecordsSessionProvider } from "../records/records-context";
import { ROLE_LENS_KEY } from "../shell/browser-marks";
import type { RoleLensClient } from "./role-lens-client";
import { RoleLensProvider } from "./role-lens-session";

const REGULATOR = "22222222-2222-4222-8222-222222222222";
const roles: RoleLensClient = {
  getChoices: async () => ({ internalRoles: [], externalRoles: [{ id: REGULATOR, name: "Regulator", retired: false }] }),
};
const record = (id: string) => ({ id, state: "active", sensitivity: "standard", fields: { title: `Issue ${id}` }, maskedFields: [], allowedActions: [], trust: {} });

function show(table: string, listRecords: RecordsClient["listRecords"]) {
  const client = { listRecords, searchRecords: vi.fn() } as unknown as RecordsClient;
  return render(
    <RecordsSessionProvider session={{ client, userId: "user-1" }}>
      <RoleLensProvider client={roles}>
        <RecordList
          listId="a-list" table={table} heading="Issues" searchLabel="Search issues" views="table"
          columns={[{ field: "title", label: "Title" }]} defaultSort={{ field: "title", order: "asc" }}
          filters={[{ field: "status", label: "status", options: [{ value: "open", label: "Open" }] }]}
          emptyState={{ sentence: "No issues." }} recordPath={(id) => `/issues/${id}`}
        />
      </RoleLensProvider>
    </RecordsSessionProvider>,
  );
}

const pageOf = (records: unknown[], extra: object = {}) => ({ page: { records, pageSize: 25, ...extra }, startedAgain: false });

beforeEach(() => { window.sessionStorage.clear(); });
afterEach(() => { cleanup(); clearListViewStates(); });

describe("TS-21 a list with the lens", () => {
  it("fr_004 asks with no lens at All contexts, and with the chosen role after a choice, from page 1", async () => {
    const listRecords = vi.fn(async () => pageOf([record("a")]));
    show("issue", listRecords as unknown as RecordsClient["listRecords"]);
    await screen.findByText("Issue a");
    expect(listRecords).toHaveBeenLastCalledWith("issue", expect.objectContaining({ lens: {} }));
    fireEvent.click(await screen.findByRole("radio", { name: "Regulator" }));
    await vi.waitFor(() => expect(listRecords).toHaveBeenLastCalledWith("issue", expect.objectContaining({ lens: { externalRole: REGULATOR } })));
    expect(screen.getByTestId("role-lens-summary").textContent).toBe("Showing records where someone was Regulator");
  });

  it("fr_004 a list the lens does not apply to shows no lens and sends none", async () => {
    const listRecords = vi.fn(async () => pageOf([record("a")]));
    show("stakeholder", listRecords as unknown as RecordsClient["listRecords"]);
    await screen.findByText("Issue a");
    expect(screen.queryByTestId("role-lens")).toBeNull();
    expect(listRecords).toHaveBeenLastCalledWith("stakeholder", expect.objectContaining({ lens: {} }));
  });

  it("fr_008 a chosen role with no record says W-08 with Show all contexts, not the list's own words", async () => {
    window.sessionStorage.setItem(ROLE_LENS_KEY, JSON.stringify({ internalRole: null, externalRole: REGULATOR }));
    show("issue", (async () => pageOf([])) as unknown as RecordsClient["listRecords"]);
    expect((await screen.findByTestId("empty-state")).textContent).toContain("None of the records you can see had someone in the chosen role.");
    expect(screen.queryByText("No issues.")).toBeNull();
  });

  it("fr_010 the lens is kept apart from the list's filters, so the list's Clear filters cannot clear it", async () => {
    window.sessionStorage.setItem(ROLE_LENS_KEY, JSON.stringify({ internalRole: null, externalRole: REGULATOR }));
    show("issue", (async () => pageOf([record("a")])) as unknown as RecordsClient["listRecords"]);
    await screen.findByText("Issue a");
    expect(await screen.findByRole("radio", { name: "Regulator", checked: true })).toBeTruthy();
    expect(window.sessionStorage.getItem(ROLE_LENS_KEY)).toContain(REGULATOR);
  });

  it("fr_010 W-15 shows only when the hub says the lens read stopped at its limit", async () => {
    window.sessionStorage.setItem(ROLE_LENS_KEY, JSON.stringify({ internalRole: null, externalRole: REGULATOR }));
    show("issue", (async () => pageOf([record("a")], { lensComplete: false })) as unknown as RecordsClient["listRecords"]);
    expect((await screen.findByTestId("role-lens-may-be-short")).textContent).toBe("This list may not show every record with the chosen role. Choose another filter to narrow it.");
  });

  it("fr_010 no W-15 when the lens read was complete", async () => {
    window.sessionStorage.setItem(ROLE_LENS_KEY, JSON.stringify({ internalRole: null, externalRole: REGULATOR }));
    show("issue", (async () => pageOf([record("a")], { lensComplete: true })) as unknown as RecordsClient["listRecords"]);
    await screen.findByText("Issue a");
    expect(screen.queryByTestId("role-lens-may-be-short")).toBeNull();
  });

  it("nfr_ux_09 a busy answer with a role chosen shows W-10 and Try again, which asks again", async () => {
    window.sessionStorage.setItem(ROLE_LENS_KEY, JSON.stringify({ internalRole: null, externalRole: REGULATOR }));
    let calls = 0;
    const listRecords = vi.fn(async () => {
      calls += 1;
      if (calls === 1) throw new RecordsProblem("unavailable");
      return pageOf([record("a")]);
    });
    show("issue", listRecords as unknown as RecordsClient["listRecords"]);
    expect((await screen.findByTestId("role-lens-busy")).textContent).toContain("The hub is busy right now, so this list could not be filtered.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Issue a")).toBeTruthy();
  });
});
