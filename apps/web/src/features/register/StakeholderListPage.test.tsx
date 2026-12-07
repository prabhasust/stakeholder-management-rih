// @vitest-environment jsdom
// F-051 T017 and T039 (TS-12; FR-043, FR-056; design-system.md 9): the list's header, pills, count, selection, detail
// panel and states. The backend is a stand-in client here; the same screen is checked against the answer key as seeded
// users in tests/e2e/design-register-list.spec.ts.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearListViewStates } from "../../shared/records/list-view-state";
import { RecordsSessionProvider } from "../../shared/records/records-context";
import type { RecordsClient } from "../../shared/records/records-client";
import { RecordsProblem } from "../../shared/records/records-client";
import type { PersonRecordView, RegisterClient, StakeholderCard, StakeholderCardView } from "./register-client";
import { RegisterSessionProvider } from "./register-session";
import { countWords, StakeholderListPage } from "./StakeholderListPage";

afterEach(cleanup);
// The list keeps its view in memory for the session; each test starts a fresh one.
beforeEach(clearListViewStates);

const trust = { whoCanSee: "Only people with access to these records can see this.", source: "manual", sourceLink: null, checked: "person", unverified: false, aiSuggestedFields: [] } as unknown as PersonRecordView["trust"];
const card = (id: string, name: string): StakeholderCard => ({
  id, kind: "person", displayName: name, positionTitle: "Director", organisation: { id: "o1", name: "Test Office" },
  personStatus: "active", personType: "external", lastContact: null, primaryOwner: null, sensitivity: "general",
  archived: false, unverified: false, maskedFields: [], trust,
} as unknown as StakeholderCard);

const record = (id: string, name: string, extra: Partial<PersonRecordView> = {}): PersonRecordView => ({
  id, version: "1", displayName: name, organisation: { id: "o1", name: "Test Office" }, sensitivity: "general",
  archived: false, unverified: false, maskedFields: [], trust,
  details: { givenName: name, familyName: name, positionTitle: "Director", personType: "external", personStatus: "active" },
  rolesSeen: [{ roleId: "r1", roleName: "Policy setter", count: 2, lastDate: "2026-11-01", retired: false }],
  linked: { commitments: [{}, {}], issues: [{}], risks: [], documents: [] },
  owners: { primary: null, backups: [], earlier: [] }, allowedActions: ["read"], registerActions: {},
  ...extra,
} as unknown as PersonRecordView);

function client(over: Partial<RegisterClient> = {}): RegisterClient {
  return {
    listStakeholders: vi.fn(async () => ({ cards: [card("p1", "Alice Puri"), card("p2", "Angus Kandasamy")], pageSize: 25 })),
    searchStakeholders: vi.fn(async () => ({ cards: [], pageSize: 25 })),
    listReferenceValues: vi.fn(async () => ({ values: [] })),
    getPersonRecord: vi.fn(async (id: string) => record(id, "Alice Puri")),
    getPersonCard: vi.fn(async () => ({ lastContact: "2026-12-02" }) as unknown as StakeholderCardView),
    ...over,
  } as unknown as RegisterClient;
}

function show(register: RegisterClient, create = true) {
  const records = { getMyAccess: async () => ({ actions: { business: create ? ["read", "create"] : ["read"] } }) } as unknown as RecordsClient;
  return render(
    <RecordsSessionProvider session={{ client: records, userId: "u1" }}>
      <RegisterSessionProvider client={register} user={{ id: "u1", displayName: "Test User" }}>
        <StakeholderListPage />
      </RegisterSessionProvider>
    </RecordsSessionProvider>,
  );
}

const row = async (name: string) => (await screen.findByRole("link", { name })).closest("tr")!;

async function showTable(register = client(), create = true) {
  show(register, create);
  fireEvent.click(screen.getByRole("button", { name: "Table" }));
  await row("Alice Puri");
  return register;
}

describe("the count line", () => {
  it.each([
    [1, 25, 1, false, "1 stakeholder"],
    [1, 25, 12, false, "12 stakeholders"],
    [1, 25, 25, true, "More than 25 stakeholders"],
    [3, 25, 4, false, "54 stakeholders"],
  ])("page %i of size %i with %i shown (more: %s) says %s", (page, size, shown, more, words) => {
    expect(countWords(page, size, shown, more)).toBe(words);
  });
});

describe("the header and toolbar", () => {
  it("shows the subtitle, the pills, the count and New person for a user who may create", async () => {
    show(client());
    expect(screen.getByText("People and organisations you can open")).toBeTruthy();
    expect(await screen.findByRole("button", { name: "New person" })).toBeTruthy();
    expect((await screen.findByTestId("result-count")).textContent).toBe("2 stakeholders");
  });

  it("offers no New person to a user who may not create", async () => {
    await showTable(client(), false);
    expect(screen.queryByRole("button", { name: "New person" })).toBeNull();
  });

  it("asks the list door for the kind a pill names", async () => {
    const register = await showTable();
    fireEvent.click(screen.getByRole("button", { name: "Organisations" }));
    await screen.findByTestId("result-count");
    // The last call is the list itself; the earlier ones fill the filter choices.
    expect(vi.mocked(register.listStakeholders).mock.lastCall?.[0]).toEqual({ kind: "organisation" });
  });
});

// F-051 FR-060: the list door refuses a role filter with organisations, and a person status means nothing for one.
describe("the Organisations pill and the person filters", () => {
  const roles = () => client({ listReferenceValues: vi.fn(async () => ({ values: [{ id: "r1", name: "Policy setter", active: true }] })) as never });

  it("drops the role and status filters, so the door is never sent what it refuses", async () => {
    const register = await showTable(roles());
    await screen.findByRole("option", { name: "Policy setter" });
    fireEvent.change(screen.getByRole("combobox", { name: /role seen/i }), { target: { value: "r1" } });
    fireEvent.change(screen.getByRole("combobox", { name: /status/i }), { target: { value: "moved" } });
    fireEvent.click(screen.getByRole("button", { name: "Organisations" }));
    await screen.findByTestId("result-count");
    expect(vi.mocked(register.listStakeholders).mock.lastCall?.[0]).toEqual({ kind: "organisation" });
  });

  it("does not offer them for organisations, and offers them again for everyone", async () => {
    await showTable(roles());
    fireEvent.click(screen.getByRole("button", { name: "Organisations" }));
    expect(screen.queryByRole("combobox", { name: /role seen/i })).toBeNull();
    expect(screen.queryByRole("combobox", { name: /status/i })).toBeNull();
    expect(screen.getByRole("combobox", { name: /owner/i })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "All" }));
    expect(screen.getByRole("combobox", { name: /role seen/i })).toBeTruthy();
  });
});

describe("the table's columns", () => {
  const headings = () => screen.getAllByRole("columnheader").map((heading) => heading.textContent);

  it("keeps F-014's header words", async () => {
    await showTable();
    expect(headings()).toEqual(["Name", "Title", "Organisation", "Status", "Last contact", "Primary owner"]);
  });

  it("leaves out the title column when only organisations are listed, as they have none", async () => {
    const organisation = { ...card("o1", "Alice Puri"), kind: "organisation", positionTitle: undefined } as StakeholderCard;
    await showTable(client({ listStakeholders: vi.fn(async () => ({ cards: [organisation], pageSize: 25 })) }));
    expect(headings()).toEqual(["Name", "Organisation", "Status", "Last contact", "Primary owner"]);
    expect(within(await row("Alice Puri")).getAllByRole("cell")).toHaveLength(4);
  });
});

describe("selection and the detail panel", () => {
  it("selects a row on click and shows who it is, the key facts and the linked counts", async () => {
    await showTable();
    fireEvent.click(await row("Alice Puri"));
    const panel = await screen.findByTestId("detail-panel");
    await within(panel).findByText("Policy setter");
    expect((await row("Alice Puri")).getAttribute("aria-selected")).toBe("true");
    expect(within(panel).getByTestId("kpi-strip").textContent).toBe("Commitments2Issues1Risks0");
    expect(await within(panel).findByText("2 Dec 2026")).toBeTruthy();
    expect(within(panel).getByRole("button", { name: "Open full record" })).toBeTruthy();
    expect(within(panel).queryByRole("button", { name: "Edit" })).toBeNull();
  });

  it("offers Edit only when the record allows it", async () => {
    await showTable(client({ getPersonRecord: async (id) => record(id, "Alice Puri", { allowedActions: ["view", "edit"] }) }));
    fireEvent.click(await row("Alice Puri"));
    expect(await screen.findByRole("button", { name: "Edit" })).toBeTruthy();
  });

  it("shows a masked field as Hidden", async () => {
    await showTable(client({ getPersonRecord: async (id) => record(id, "Alice Puri", { maskedFields: ["positionTitle"] }) }));
    fireEvent.click(await row("Alice Puri"));
    expect(await within(await screen.findByTestId("detail-panel")).findByText("Hidden")).toBeTruthy();
  });

  it("moves with the arrow keys, opens with Enter, and Escape closes and returns focus to the row", async () => {
    await showTable();
    const first = await row("Alice Puri");
    const second = await row("Angus Kandasamy");
    expect([first.tabIndex, second.tabIndex]).toEqual([0, -1]);
    first.focus();
    fireEvent.keyDown(first, { key: "ArrowDown" });
    expect(document.activeElement).toBe(second);
    fireEvent.keyDown(second, { key: "Enter" });
    const panel = await screen.findByTestId("detail-panel");
    fireEvent.keyDown(panel, { key: "Escape" });
    expect(screen.queryByTestId("detail-panel")).toBeNull();
    expect(document.activeElement).toBe(second);
  });
});

describe("the states", () => {
  it("says there are no stakeholders yet, and offers New person", async () => {
    show(client({ listStakeholders: async () => ({ cards: [], pageSize: 25 }) as never }));
    expect((await screen.findByTestId("empty-state")).textContent).toBe("No stakeholders yet");
    expect(screen.queryByTestId("result-count")).toBeNull();
  });

  it("says nothing matches the filters, and clears them", async () => {
    show(client({ listStakeholders: async (query) => ({ cards: query.kind === "organisation" ? [] : [card("p1", "Alice Puri")], pageSize: 25 }) as never }));
    fireEvent.click(await screen.findByRole("button", { name: "Organisations" }));
    expect((await screen.findByTestId("empty-state")).textContent).toBe("No stakeholders match these filters");
    fireEvent.click(within(screen.getByTestId("message-action")).getByRole("button", { name: "Clear filters" }));
    expect((await screen.findByTestId("result-count")).textContent).toBe("1 stakeholder");
  });

  it("shows the error with Try again", async () => {
    show(client({ listStakeholders: async () => { throw new RecordsProblem("unavailable"); } }));
    expect(await screen.findByRole("button", { name: "Try again" })).toBeTruthy();
  });
});
