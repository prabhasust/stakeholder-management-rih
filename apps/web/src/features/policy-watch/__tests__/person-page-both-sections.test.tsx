// @vitest-environment jsdom
// F-045 CR-F045-14 (pr feedback 4, ruling 1): the person page keeps F-025's relationship sections and also shows the linked policy items. Policy watch used to
// register `summarySections`, which replaced F-025's; it now registers `linkedSections`, drawn after them.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RecordsSessionProvider } from "../../../shared/records/records-context";
import type { RecordsClient } from "../../../shared/records/records-client";
import { registerRecordPageSlots } from "../../../shared/records/record-page-slots";
import { PersonRecordContent } from "../../register/PersonRecordPage";
import type { PersonRecordView, RegisterClient } from "../../register/register-client";
import { RegisterSessionProvider } from "../../register/register-session";
import { RiskSignInContext } from "../../risks/risk-session-provider";
import { registerPolicyWatchSlots } from "../policy-watch-registrations";

afterEach(cleanup);

const trust = { whoCanSee: "People in the first team area can see this.", source: "manual", sourceLink: null, checked: "person", unverified: false, aiSuggestedFields: [] };
const person = {
  id: "p1", version: "1", displayName: "Adele Garrick", organisation: { id: "o1", name: "Test Office" }, sensitivity: "general",
  archived: false, unverified: false, maskedFields: [], trust,
  details: { givenName: "Adele", familyName: "Garrick", positionTitle: "Project Officer", personType: "external", personStatus: "active" },
  rolesSeen: [], linked: { commitments: [], issues: [], risks: [], documents: [] },
  owners: { primary: null, secondary: [], ended: [] }, allowedActions: ["read"],
  registerActions: { mayArchive: false, mayConfirm: false, mayChangePrimaryOwner: false, mayChangeSecondaryOwners: false },
} as unknown as PersonRecordView;

describe("CR-F045-14the person page with both features registered", () => {
  it("shows F-025's relationship section and F-045's linked policy items", async () => {
    // F-025 registers first, as the shell does; a stand-in with the same slot keeps this test to the slots' behaviour.
    const removeRelationships = registerRecordPageSlots("person", { summarySections: () => <section data-testid="relationship-section">Relationship</section> });
    const removePolicyWatch = registerPolicyWatchSlots();
    const answerEmpty = vi.fn(async () => new Response(JSON.stringify({ items: [], moreNotShown: false }), { status: 200, headers: { "content-type": "application/json" } }));
    const records = { getMyAccess: async () => ({ actions: { business: ["read"] } }) } as unknown as RecordsClient;
    render(
      <RiskSignInContext.Provider value={{ getToken: async () => "abc", fetchImpl: answerEmpty as unknown as typeof fetch }}>
        <RecordsSessionProvider session={{ client: records, userId: "u1" }}>
          <RegisterSessionProvider client={{} as unknown as RegisterClient} user={{ id: "u1", displayName: "Test User" }}>
            <PersonRecordContent person={person} onChanged={() => {}} />
          </RegisterSessionProvider>
        </RecordsSessionProvider>
      </RiskSignInContext.Provider>,
    );
    expect(screen.getByTestId("relationship-section")).toBeTruthy();
    expect(await screen.findByTestId("linked-watch-items")).toBeTruthy();
    removePolicyWatch();
    removeRelationships();
  });
});
