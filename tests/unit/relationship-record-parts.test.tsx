// @vitest-environment jsdom
// F-025 T050 and T055 (FR-017, FR-018, FR-007, FR-008; CR-F025-03 part B; TS-17 and TS-21 page part): what the relationship feature
// puts on a person's page through the record-page slots. The pill and the sections share one read (one access-log entry); the pill
// says "Owner-assessed: <status>", "Not assessed" or "Hidden"; "Record an assessment" shows only when the backend says canRecord;
// a saved assessment is read again. The browser checks against the answer key are tests/e2e/relationship-page.spec.ts.
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { RegisterClient } from "../../apps/web/src/features/register/register-client";
import { RegisterSessionProvider } from "../../apps/web/src/features/register/register-session";
import { clearAssessmentReads } from "../../apps/web/src/features/relationships/assessments-store";
import { RelationshipHeaderMark, RelationshipSummarySections } from "../../apps/web/src/features/relationships/RelationshipPageParts";
import { registerRelationshipPages } from "../../apps/web/src/features/relationships/relationship-registrations";
import { RelationshipSessionProvider } from "../../apps/web/src/features/relationships/relationship-session-provider";
import type { AssessmentEntry, StakeholderAssessmentsView } from "../../apps/web/src/features/relationships/relationship-client";
import { RELATIONSHIP_WORDS } from "../../apps/web/src/features/relationships/relationship-messages";
import { recordPageSlotsOf } from "../../apps/web/src/shared/records/record-page-slots";
import { featurePageOf } from "../../apps/web/src/shared/shell/feature-pages";

const ID = "11111111-1111-4111-8111-111111111111";
const stakeholder = { kind: "person", id: ID, name: "Test Person", sensitivity: "general" } as const;
const entry = (relationshipStatus: AssessmentEntry["relationshipStatus"]): AssessmentEntry => ({
  id: "a1", relationshipStatus, sentiment: "neutral", power: 3, proximity: 2, interest: 4, urgency: 1, comment: "Met twice.",
  assessedBy: { id: "22222222-2222-4222-8222-222222222222", displayName: "Owner One" }, assessedOn: "2026-11-27T01:00:00.000Z",
});
const view = (extra: Partial<StakeholderAssessmentsView>): StakeholderAssessmentsView => ({
  stakeholder, assessmentAccess: true, relationshipStatus: "not-assessed", latest: null, history: [], trend: [], historyComplete: true, canRecord: false, maskedFields: [], ...extra,
});
const assessed = view({ relationshipStatus: "cooling", latest: entry("cooling"), history: [entry("cooling")], trend: [{ assessedOn: "2026-11-27T01:00:00.000Z", relationshipStatus: "cooling" }], canRecord: true });
const masked = view({ assessmentAccess: false, relationshipStatus: null, maskedFields: ["relationshipStatus", "comment"] });

let reads: StakeholderAssessmentsView[];
let fetchImpl: ReturnType<typeof vi.fn>;
beforeEach(() => {
  clearAssessmentReads();
  reads = [];
  HTMLDialogElement.prototype.showModal ??= function showModal(this: HTMLDialogElement) { this.setAttribute("open", ""); };
  fetchImpl = vi.fn(async (_path: string, init: RequestInit) => {
    const next = init.method === "POST" ? assessed : (reads.shift() ?? assessed);
    return new Response(JSON.stringify(next), { status: 200, headers: { "Content-Type": "application/json" } });
  });
});
afterEach(() => { cleanup(); clearAssessmentReads(); });

/** The register client the assessment form reads its status choices from (F-034 FR-005): the active status-rating values. */
const register = {
  listReferenceValues: vi.fn(async () => ({
    values: [{ id: "5eed0000-0000-4000-8000-000000000002", list: "status-rating", code: "steady", name: "Steady", order: 2, active: true, version: "1" }],
    pageSize: 100,
  })),
} as unknown as RegisterClient;

function show(first: StakeholderAssessmentsView) {
  reads = [first];
  return render(
    <RegisterSessionProvider client={register} user={{ id: ID, displayName: "Test Person" }}>
      <RelationshipSessionProvider signIn={{ getToken: async () => "token", fetchImpl: fetchImpl as unknown as typeof fetch }}>
        <p data-testid="mark"><RelationshipHeaderMark kind="people" id={ID} /></p>
        <RelationshipSummarySections kind="people" id={ID} />
      </RelationshipSessionProvider>
    </RegisterSessionProvider>,
  );
}
const gets = () => fetchImpl.mock.calls.filter(([, init]) => (init as RequestInit).method === "GET");

describe("TS-17 the pill and the sections", () => {
  it("fr_017 reads once for both, and shows 'Owner-assessed: Cooling' and the latest assessment", async () => {
    show(assessed);
    await screen.findByTestId("latest-assessment");
    expect(gets()).toHaveLength(1);
    expect(within(screen.getByTestId("mark")).getByTestId("relationship-status-pill").textContent).toBe("Owner-assessed: Cooling");
    expect(within(screen.getByTestId("assessment-facts")).getByText("Owner One")).toBeTruthy();
    expect(screen.getByTestId("assessment-history")).toBeTruthy();
    expect(screen.getByTestId("relationship-trend")).toBeTruthy();
  });

  it("fr_017 not assessed shows 'Not assessed' and M-05; the action shows only when canRecord", async () => {
    show(view({ canRecord: false }));
    expect((await screen.findAllByText(RELATIONSHIP_WORDS.M05)).length).toBeGreaterThan(0);
    expect(screen.getByTestId("mark").textContent).toBe("Not assessed");
    expect(screen.queryByRole("button", { name: "Record an assessment" })).toBeNull();
    cleanup();
    clearAssessmentReads();
    show(view({ canRecord: true }));
    await screen.findByRole("button", { name: "Record an assessment" });
  });

  it("fr_007 a caller without the profile sees Hidden and M-06 and no action or history", async () => {
    show(masked);
    await screen.findByTestId("latest-assessment");
    expect(screen.getByTestId("mark").textContent).toBe("Hidden");
    expect(screen.getByText(RELATIONSHIP_WORDS.M06)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Record an assessment" })).toBeNull();
    expect(screen.queryByTestId("assessment-history")).toBeNull();
    expect(screen.queryByTestId("relationship-trend")).toBeNull();
  });

  it("fr_017 a read that fails shows F-013's words and no pill, and Try again asks once more", async () => {
    fetchImpl.mockImplementationOnce(async () => new Response(JSON.stringify({ type: "urn:srih:problem:unavailable", title: "x", status: 503, requestId: ID }), { status: 503 }));
    show(assessed);
    const retry = await screen.findByRole("button", { name: "Try again" });
    expect(screen.getByTestId("mark").textContent).toBe("");
    fireEvent.click(retry);
    await screen.findByTestId("latest-assessment");
    expect(screen.getByTestId("mark").textContent).toBe("Owner-assessed: Cooling");
  });

  it("fr_001 saving an assessment closes the form, says it was saved and reads the page again", async () => {
    show(assessed);
    fireEvent.click(await screen.findByRole("button", { name: "Record an assessment" }));
    const form = await screen.findByTestId("assessment-form");
    fireEvent.click(await within(form).findByRole("radio", { name: "Steady" }));
    for (const field of ["power", "proximity", "interest", "urgency"]) fireEvent.click(within(screen.getByTestId(`field-${field}`)).getByRole("radio", { name: "3" }));
    reads = [view({ relationshipStatus: "steady", latest: entry("steady"), history: [entry("steady")], trend: [], canRecord: true })];
    await act(async () => { fireEvent.click(within(form).getByRole("button", { name: "Save assessment" })); });
    await screen.findByText(RELATIONSHIP_WORDS.saved);
    expect(screen.queryByTestId("assessment-form")).toBeNull();
    await waitFor(() => expect(screen.getByTestId("mark").textContent).toBe("Owner-assessed: Steady"));
    expect(gets()).toHaveLength(2);
  });
});

describe("CR-F025-03 part B the registrations", () => {
  it("fr_017 fills the pill and sections slots of a person and of an organisation, and the Priority map page", () => {
    const remove = registerRelationshipPages();
    try {
      for (const table of ["person", "organisation"]) {
        const slots = recordPageSlotsOf(table);
        expect(typeof slots.headerMark).toBe("function");
        expect(typeof slots.summarySections).toBe("function");
      }
      const page = featurePageOf("priority-map");
      expect(page?.ownsSubPaths).toBe(true);
      expect(page?.render("/priority-map")?.title).toBe("Priority map");
      expect(page?.render("/priority-map/heat-map")?.title).toBe("Heat map");
      expect(page?.render("/priority-map/needs-attention")?.title).toBe("Needs attention");
      expect(page?.render("/priority-map/other")).toBeNull();
    } finally {
      remove();
    }
    expect(recordPageSlotsOf("person").headerMark).toBeUndefined();
    expect(featurePageOf("priority-map")).toBeUndefined();
  });
});
