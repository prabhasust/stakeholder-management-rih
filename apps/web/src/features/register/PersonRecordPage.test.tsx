// @vitest-environment jsdom
// F-051 T017 and T018, reopened by the coordinator's review of phase 1 (TS-12; FR-043, FR-056; design-system.md 12.1,
// "Before F-016 is merged"). The person page's frame: one header card, the roles line inside it, then the two columns
// with a "Key facts" card above the Owners card. The backend is a stand-in client; F-014's and F-050's browser specs
// check what the page says to each seeded user.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RecordsSessionProvider } from "../../shared/records/records-context";
import type { RecordsClient } from "../../shared/records/records-client";
import { PersonRecordContent } from "./PersonRecordPage";
import type { PersonRecordView, RegisterClient, StakeholderCardView } from "./register-client";
import { RegisterSessionProvider } from "./register-session";

afterEach(cleanup);

const trust = { whoCanSee: "People in the first team area can see this.", source: "manual", sourceLink: null, checked: "person", unverified: false, aiSuggestedFields: [] } as unknown as PersonRecordView["trust"];

/** A synthetic external person the user may edit, with one role seen and no primary owner. */
const person = (extra: Partial<PersonRecordView> = {}): PersonRecordView => ({
  id: "p1", version: "1", displayName: "Adele Garrick", organisation: { id: "o1", name: "Test Office" }, sensitivity: "general",
  archived: false, unverified: false, maskedFields: [], trust,
  details: { givenName: "Adele", familyName: "Garrick", positionTitle: "Project Officer", personType: "external", personStatus: "active" },
  rolesSeen: [{ roleId: "r1", roleName: "Former liaison", count: 1, lastDate: "2026-11-01", retired: false }],
  linked: { commitments: [], issues: [], risks: [], documents: [] },
  owners: { primary: null, secondary: [], ended: [] }, allowedActions: ["read", "edit"],
  registerActions: { mayArchive: false, mayConfirm: false, mayChangePrimaryOwner: false, mayChangeSecondaryOwners: false },
  ...extra,
} as unknown as PersonRecordView);

function show(view: PersonRecordView) {
  const register = {
    getPersonCard: vi.fn(async () => ({ lastContact: null }) as unknown as StakeholderCardView),
  } as unknown as RegisterClient;
  const records = { getMyAccess: async () => ({ actions: { business: ["read"] } }) } as unknown as RecordsClient;
  return render(
    <RecordsSessionProvider session={{ client: records, userId: "u1" }}>
      <RegisterSessionProvider client={register} user={{ id: "u1", displayName: "Test User" }}>
        <PersonRecordContent person={view} onChanged={() => {}} />
      </RegisterSessionProvider>
    </RecordsSessionProvider>,
  );
}

const header = () => screen.getByTestId("header-band");
const keyFacts = () => screen.getByTestId("key-facts");

describe("the header card (review item 1)", () => {
  it("shows the name, then the position and the organisation on one line, then the relationship owner", () => {
    show(person());
    const card = header();
    expect(card.querySelector(".record-page-name")?.textContent).toBe("Adele Garrick");
    const line = card.querySelector(".record-page-line")!;
    expect(line.textContent).toContain("Project Officer");
    expect(within(line as HTMLElement).getByRole("link", { name: "Test Office" })).toBeTruthy();
    expect(card.querySelector(".record-page-owner")?.textContent).toBe("Relationship owner: No primary owner");
  });

  it("names the primary owner when there is one", () => {
    show(person({ owners: { primary: { user: { id: "u2", displayName: "Rowan Test" }, start: "2026-11-01", end: null }, secondary: [], ended: [] } } as unknown as Partial<PersonRecordView>));
    expect(header().querySelector(".record-page-owner")?.textContent).toBe("Relationship owner: Rowan Test");
  });

  it("holds the status chip and the Edit button, and no trust strip", () => {
    show(person());
    const card = header();
    expect(within(card).getByTestId("record-badges").textContent).toContain("Active");
    expect(within(card).getByRole("button", { name: "Edit" })).toBeTruthy();
    expect(within(card).queryByRole("region", { name: "About this record" })).toBeNull();
  });

  it("shows a masked position title as Hidden, never its value", () => {
    show(person({ maskedFields: ["positionTitle"] }));
    const line = header().querySelector(".record-page-line")!;
    expect(line.textContent).toContain("Hidden");
    expect(line.textContent).not.toContain("Project Officer");
  });
});

describe("the roles line (review item 2)", () => {
  it("sits inside the header card, and nothing stands between the header card and the columns", () => {
    show(person());
    expect(header().textContent).toContain("Roles across linked records");
    expect(within(header()).getByTestId("chips-row").textContent).toContain("Former liaison · 1");
    const page = screen.getByTestId("person-page");
    const after = header().nextElementSibling;
    expect(after?.classList.contains("register-columns")).toBe(true);
    expect(page.querySelectorAll(":scope > button")).toHaveLength(0);
  });

  // F-051 T045 (FR-065, SC-022; design-system.md 12.1): the information control explains where the roles come from.
  it("explains on request that the roles come from linked records the user may open", () => {
    show(person());
    const control = within(header()).getByRole("button", { name: "About roles across linked records" });
    expect(control.getAttribute("aria-expanded")).toBe("false");
    expect(header().textContent).not.toContain("These roles come from");
    fireEvent.click(control);
    expect(control.getAttribute("aria-expanded")).toBe("true");
    expect(header().textContent).toContain("These roles come from the linked records you can open.");
    fireEvent.click(control);
    expect(header().textContent).not.toContain("These roles come from");
  });

  it("has no such control when no role is seen", () => {
    show(person({ rolesSeen: [] }));
    expect(screen.queryByRole("button", { name: "About roles across linked records" })).toBeNull();
  });
});

describe("the right column (review item 3)", () => {
  it("has a Key facts card above the Owners card, holding the trust strip and the last contact", () => {
    show(person());
    const side = screen.getByTestId("person-page").querySelector(".register-column-side")!;
    const cards = [...side.children].map((child) => child.getAttribute("data-testid"));
    expect(cards.indexOf("key-facts")).toBe(cards.indexOf("owners") - 1);
    expect(within(keyFacts()).getByRole("heading", { name: "Key facts" })).toBeTruthy();
    expect(within(keyFacts()).getByRole("region", { name: "About this record" })).toBeTruthy();
    expect(keyFacts().textContent).toContain("Last contact:");
  });

  it("does not repeat what the header already shows", () => {
    show(person());
    for (const shown of ["Position title", "Organisation", "Owner"]) expect(keyFacts().textContent).not.toContain(`${shown}:`);
  });
});
