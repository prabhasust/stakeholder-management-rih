// @vitest-environment jsdom
// F-045 T066 (FR-009, US2-5; CR-F045-04): the issue page draws the summary sections that features register for `srih_issue`, after its own
// fixed cards, the way the person page does for `person`. With nothing registered the page is as it was.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { registerRecordPageSlots } from "../../../shared/records/record-page-slots";
import { IssueContent } from "../IssuePage";
import { IssueSignInContext } from "../issues-session-provider";
import type { IssueView } from "../issues-types";

afterEach(cleanup);

const ISSUE: IssueView = {
  id: "0a45b000-0000-4000-8000-0000000000b1", version: "1", title: "SIMULATED Grid connection delays", issueType: "issue", status: "open",
  owner: { id: "owner-1", displayName: "SIMULATED Owner" }, stateOfPlay: "Under review", sensitivity: "general", people: [], interactions: [], positions: [], allowedActions: [],
};

const show = () => render(
  <IssueSignInContext.Provider value={{ getToken: async () => "token" }}>
    <IssueContent issue={ISSUE} onSaved={() => undefined} />
  </IssueSignInContext.Provider>,
);

describe("T066 issue page slots", () => {
  it("US2-5 draws a registered summary section for srih_issue after the interactions card, given the issue's id", () => {
    const remove = registerRecordPageSlots("srih_issue", { summarySections: (record) => <section data-testid="slot-section">Section for {record.id}</section> });
    show();
    const section = screen.getByTestId("slot-section");
    expect(section.textContent).toContain(ISSUE.id);
    const interactions = screen.getByTestId("issue-interactions");
    expect(interactions.compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    remove();
  });

  it("draws nothing extra when no feature registered a section, and the fixed cards are all still there", () => {
    show();
    expect(screen.queryByTestId("slot-section")).toBeNull();
    for (const id of ["issue-state-of-play", "issue-description", "issue-people", "issue-interactions"]) expect(screen.getByTestId(id)).toBeTruthy();
  });

  it("stops drawing the section once it is removed", () => {
    const remove = registerRecordPageSlots("srih_issue", { summarySections: () => <section data-testid="slot-section" /> });
    remove();
    show();
    expect(screen.queryByTestId("slot-section")).toBeNull();
  });
});
