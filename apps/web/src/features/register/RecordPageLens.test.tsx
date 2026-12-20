// @vitest-environment jsdom
// F-015 T025 (TS-05, TS-20; FR-004, FR-006, FR-008, NFR-UX-09; contracts/role-lens-ui.md sections 4 and 6): the person and the
// organisation page with the role lens. At All contexts the page's own lists are shown and `listLinkedRecords` is not asked; with
// a role chosen the lists and tiles are the door's reply and carry W-12, the person page says W-07, an empty answer says W-08, a
// busy answer says W-10 with Try again, and the header, Roles seen and Owners are not changed.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RecordsProblem, type RecordsClient } from "../../shared/records/records-client";
import { RecordsSessionProvider } from "../../shared/records/records-context";
import type { RoleLensClient } from "../../shared/role-lens/role-lens-client";
import { RoleLensProvider } from "../../shared/role-lens/role-lens-session";
import { ROLE_LENS_KEY } from "../../shared/shell/browser-marks";
import { OrganisationRecordContent } from "./OrganisationRecordPage";
import { PersonRecordContent } from "./PersonRecordPage";
import type { ReactElement } from "react";
import type { LinkedLists, LinkedRecord, LinkedRecordsView, OrganisationRecordView, PersonRecordView, RegisterClient } from "./register-client";
import { RegisterSessionProvider } from "./register-session";

const REGULATOR = "22222222-2222-4222-8222-222222222222";
const roles: RoleLensClient = {
  getChoices: async () => ({ internalRoles: [], externalRoles: [{ id: REGULATOR, name: "Regulator", retired: false }] }),
};

const trust = { whoCanSee: "People in the first team area can see this.", source: "manual", sourceLink: null, checked: "person", unverified: false, aiSuggestedFields: [] };
const record = (id: string, table: LinkedRecord["table"], title: string): LinkedRecord => ({ id, table, title, status: "open", date: "2026-11-01" });
const WHOLE: LinkedLists = {
  commitments: [record("c1", "commitment", "Whole commitment")], issues: [record("i1", "issue", "Whole issue"), record("i2", "issue", "Other issue")],
  risks: [], documents: [],
};
const ROLE_ONLY: LinkedLists = { commitments: [], issues: [record("i1", "issue", "Whole issue")], risks: [], documents: [] };

const person = (): PersonRecordView => ({
  id: "p1", version: "1", displayName: "Adele Garrick", organisation: null, sensitivity: "general", archived: false, unverified: false, maskedFields: [], trust,
  details: { givenName: "Adele", familyName: "Garrick", positionTitle: "Project Officer", personType: "external", personStatus: "active" },
  rolesSeen: [{ roleId: "r1", roleName: "Owner", count: 2, lastDate: "2026-11-01", retired: false }],
  linked: WHOLE, owners: { primary: null, secondary: [], ended: [] }, allowedActions: ["read"],
  registerActions: { mayArchive: false, mayConfirm: false, mayChangePrimaryOwner: false, mayChangeSecondaryOwners: false },
} as unknown as PersonRecordView);

const organisation = (rollUpComplete = true): OrganisationRecordView => ({
  id: "o1", version: "1", displayName: "Test Office", sensitivity: "general", archived: false, unverified: false, maskedFields: [], trust,
  details: { name: "Test Office", parent: null, organisationType: null, organisationStatus: null, group: null, earlierName: null, nameChangedOn: null },
  linked: WHOLE, lastContact: null, rollUpComplete, owners: { primary: null, secondary: [], ended: [] }, allowedActions: ["read"],
  registerActions: { mayArchive: false, mayConfirm: false, mayMove: false, mayChangePrimaryOwner: false, mayChangeSecondaryOwners: false },
} as unknown as OrganisationRecordView);

function show(content: (register: RegisterClient) => ReactElement, listLinkedRecords: RegisterClient["listLinkedRecords"]) {
  const register = { listLinkedRecords, getOrganisationTree: async () => ({ ancestors: [], descendants: { id: "o1", name: "Test Office", children: [] }, truncated: false }), listOrganisationPeople: async () => ({ cards: [], pageSize: 25 }) } as unknown as RegisterClient;
  const records = { getMyAccess: async () => ({ actions: { business: ["read"] } }), listRecords: async () => ({ page: { records: [], pageSize: 25 }, startedAgain: false }) } as unknown as RecordsClient;
  return render(
    <RecordsSessionProvider session={{ client: records, userId: "u1" }}>
      <RegisterSessionProvider client={register} user={{ id: "u1", displayName: "Test User" }}>
        <RoleLensProvider client={roles}>{content(register)}</RoleLensProvider>
      </RegisterSessionProvider>
    </RecordsSessionProvider>,
  );
}

const choose = () => window.sessionStorage.setItem(ROLE_LENS_KEY, JSON.stringify({ internalRole: null, externalRole: REGULATOR }));
const view = (linked: LinkedLists, rollUpComplete = true): LinkedRecordsView => ({ linked, rollUpComplete });

beforeEach(() => { window.sessionStorage.clear(); });
afterEach(cleanup);

describe("TS-05 the person page with the lens", () => {
  it("fr_004 at All contexts the page's own lists are shown and the door is not asked; the lens is on the page", async () => {
    const door = vi.fn(async () => view(ROLE_ONLY));
    show(() => <PersonRecordContent person={person()} onChanged={() => {}} />, door);
    expect(await screen.findByTestId("register-lens")).toBeTruthy();
    expect(screen.getByText("Whole commitment")).toBeTruthy();
    expect(screen.getByText("Other issue")).toBeTruthy();
    expect(door).not.toHaveBeenCalled();
    expect(screen.queryByTestId("role-lens-person-note")).toBeNull();
  });

  it("fr_004 with a role chosen the lists and tiles are the door's reply, with W-07 and W-12, and the rest of the page is unchanged", async () => {
    choose();
    const door = vi.fn(async () => view(ROLE_ONLY));
    show(() => <PersonRecordContent person={person()} onChanged={() => {}} />, door);
    expect((await screen.findByTestId("role-lens-person-note")).textContent).toBe("These are records where anyone held the chosen role, not only this person.");
    expect(door).toHaveBeenCalledWith("people", "p1", { externalRole: REGULATOR });
    expect(screen.queryByText("Other issue")).toBeNull();
    expect(screen.getByText("Whole issue")).toBeTruthy();
    const tiles = screen.getAllByTestId("count-tile");
    expect(tiles.map((tile) => tile.textContent)).toEqual(["0Commitmentswith the chosen role", "1Issueswith the chosen role", "0Riskswith the chosen role"]);
    // The header and its roles line (Roles seen) are the page's own, whatever role is chosen.
    expect(screen.getByTestId("header-band").textContent).toContain("Adele Garrick");
    expect(screen.getByTestId("header-band").textContent).toContain("Owner");
  });

  it("fr_008 an answer with no record says W-08 and offers Show all contexts, which brings the page's lists back", async () => {
    choose();
    show(() => <PersonRecordContent person={person()} onChanged={() => {}} />, async () => view({ commitments: [], issues: [], risks: [], documents: [] }));
    expect((await screen.findByTestId("empty-state")).textContent).toContain("None of the records you can see had someone in the chosen role.");
    fireEvent.click(screen.getByRole("button", { name: "Show all contexts" }));
    expect(await screen.findByText("Other issue")).toBeTruthy();
  });

  it("nfr_ux_09 a busy answer says W-10 with Try again; the choice is kept and the page's own lists are not shown as filtered", async () => {
    choose();
    let calls = 0;
    show(() => <PersonRecordContent person={person()} onChanged={() => {}} />, async () => {
      calls += 1;
      if (calls === 1) throw new RecordsProblem("unavailable");
      return view(ROLE_ONLY);
    });
    expect((await screen.findByTestId("role-lens-busy")).textContent).toContain("The hub is busy right now");
    expect(screen.queryByText("Other issue")).toBeNull();
    expect(screen.queryByText("Whole issue")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("Whole issue")).toBeTruthy();
    expect(window.sessionStorage.getItem(ROLE_LENS_KEY)).toContain(REGULATOR);
  });

  it("fr_004 a page opened outside any lens (a stand-alone page) shows no lens and asks nothing", () => {
    const door = vi.fn();
    const register = { listLinkedRecords: door } as unknown as RegisterClient;
    const records = { getMyAccess: async () => ({ actions: { business: ["read"] } }) } as unknown as RecordsClient;
    render(
      <RecordsSessionProvider session={{ client: records, userId: "u1" }}>
        <RegisterSessionProvider client={register} user={{ id: "u1", displayName: "T" }}><PersonRecordContent person={person()} onChanged={() => {}} /></RegisterSessionProvider>
      </RecordsSessionProvider>,
    );
    expect(screen.queryByTestId("register-lens")).toBeNull();
    expect(door).not.toHaveBeenCalled();
  });
});

describe("TS-05 the organisation page with the lens", () => {
  it("fr_004 with a role chosen the lists are the door's reply and W-07 is not shown (it is the person page's)", async () => {
    choose();
    const door = vi.fn(async () => view(ROLE_ONLY));
    show(() => <OrganisationRecordContent organisation={organisation()} onChanged={() => {}} />, door);
    expect(await screen.findByText("Whole issue")).toBeTruthy();
    expect(door).toHaveBeenCalledWith("organisations", "o1", { externalRole: REGULATOR });
    expect(screen.queryByText("Other issue")).toBeNull();
    expect(screen.queryByTestId("role-lens-person-note")).toBeNull();
  });

  it("fr_006 W-14: the roll-up sentence is shown when the page says it is not complete, with a role chosen and without", async () => {
    show(() => <OrganisationRecordContent organisation={organisation(false)} onChanged={() => {}} />, async () => view(ROLE_ONLY, false));
    expect(await screen.findByTestId("roll-up-incomplete")).toBeTruthy();
    cleanup();
    choose();
    show(() => <OrganisationRecordContent organisation={organisation(true)} onChanged={() => {}} />, async () => view(ROLE_ONLY, false));
    expect(await screen.findByTestId("roll-up-incomplete")).toBeTruthy();
    expect(within(screen.getByTestId("count-tiles")).getAllByTestId("count-tile-note").length).toBeGreaterThan(0);
  });
});
