// @vitest-environment jsdom
// F-025 T054 (FR-007, FR-017, FR-020, NFR-002): the page parts of a stakeholder: the latest assessment, the history and
// the trend. They show the backend's values as they are; for a caller without the profile they show "Hidden" and M-06 and
// no value; a stakeholder with no assessment shows M-05; one point shows M-08; a cut history shows M-13. The browser
// checks against the answer key are T050; this proves the states.
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { AssessmentHistory } from "../../apps/web/src/features/relationships/AssessmentHistory";
import { LatestAssessment } from "../../apps/web/src/features/relationships/LatestAssessment";
import { RelationshipTrend } from "../../apps/web/src/features/relationships/RelationshipTrend";
import type { AssessmentEntry, StakeholderAssessmentsView } from "../../apps/web/src/features/relationships/relationship-client";
import { RELATIONSHIP_WORDS } from "../../apps/web/src/features/relationships/relationship-messages";

afterEach(cleanup);

const stakeholder = { kind: "person", id: "11111111-1111-4111-8111-111111111111", name: "Test Person", sensitivity: "general" } as const;
const entry = (id: string, relationshipStatus: AssessmentEntry["relationshipStatus"], assessedOn: string): AssessmentEntry => ({
  id, relationshipStatus, sentiment: "neutral", power: 3, proximity: 2, interest: 4, urgency: 1, comment: "Met twice.",
  assessedBy: { id: "22222222-2222-4222-8222-222222222222", displayName: "Owner One" }, assessedOn,
});
const holderView = (history: AssessmentEntry[], extra: Partial<StakeholderAssessmentsView> = {}): StakeholderAssessmentsView => ({
  stakeholder, assessmentAccess: true, relationshipStatus: history[0]?.relationshipStatus ?? "not-assessed", latest: history[0] ?? null, history,
  trend: [...history].reverse().map((one) => ({ assessedOn: one.assessedOn, relationshipStatus: one.relationshipStatus })),
  historyComplete: true, canRecord: true, maskedFields: [], ...extra,
});
const maskedView: StakeholderAssessmentsView = {
  stakeholder, assessmentAccess: false, relationshipStatus: null, latest: null, history: [], trend: [], historyComplete: true, canRecord: false,
  maskedFields: ["relationshipStatus", "sentiment", "power", "proximity", "interest", "urgency", "comment", "priorityScore"],
};
const three = [entry("a3", "cooling", "2026-11-27T01:00:00.000Z"), entry("a2", "steady", "2026-08-01T01:00:00.000Z"), entry("a1", "strong", "2026-02-01T01:00:00.000Z")];

describe("TS-11 the latest assessment", () => {
  it("fr_017 shows each field of the latest assessment, the date as 27 Nov 2026", () => {
    render(<LatestAssessment view={holderView(three)} />);
    const facts = within(screen.getByTestId("assessment-facts"));
    expect(facts.getByText("Cooling")).toBeTruthy();
    expect(facts.getByText("27 Nov 2026")).toBeTruthy();
    expect(facts.getByText("Owner One")).toBeTruthy();
    expect(facts.getByText("Met twice.")).toBeTruthy();
  });

  it("fr_005 a stakeholder with no assessment shows M-05 and no facts", () => {
    render(<LatestAssessment view={holderView([])} />);
    expect(screen.getByText(RELATIONSHIP_WORDS.M05)).toBeTruthy();
    expect(screen.queryByTestId("assessment-facts")).toBeNull();
  });

  it("fr_007 a caller without the profile sees Hidden and M-06, and no value", () => {
    render(<LatestAssessment view={maskedView} />);
    expect(screen.getByTestId("relationship-status-chip").textContent).toBe("Hidden");
    expect(screen.getByText(RELATIONSHIP_WORDS.M06)).toBeTruthy();
    expect(screen.queryByTestId("assessment-facts")).toBeNull();
  });
});

describe("TS-11 the history", () => {
  it("fr_017 lists every assessment newest first, one row each", () => {
    render(<AssessmentHistory view={holderView(three)} />);
    const rows = screen.getAllByTestId("assessment-history-row");
    expect(rows.map((row) => within(row).getByRole("rowheader").textContent)).toEqual(["27 Nov 2026", "1 Aug 2026", "1 Feb 2026"]);
  });

  it("fr_017 has no edit or delete control: an assessment is kept as saved", () => {
    render(<AssessmentHistory view={holderView(three)} />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("fr_017 says the list was cut (M-13) when the backend says the history is not complete", () => {
    render(<AssessmentHistory view={holderView(three, { historyComplete: false })} />);
    expect(screen.getByText(RELATIONSHIP_WORDS.M13)).toBeTruthy();
  });

  it("fr_007 shows nothing for a caller without the profile", () => {
    const { container } = render(<AssessmentHistory view={maskedView} />);
    expect(container.textContent).toBe("");
  });
});

describe("TS-11 the trend", () => {
  it("fr_017 gives each point its date and its status in words, oldest first, with the line drawn", () => {
    render(<RelationshipTrend view={holderView(three)} />);
    const points = within(screen.getByTestId("relationship-trend-points")).getAllByRole("listitem").map((item) => item.textContent);
    expect(points).toEqual(["1 Feb 2026 Strong", "1 Aug 2026 Steady", "27 Nov 2026 Cooling"]);
    expect(screen.getByRole("img", { name: /Relationship status over time/ })).toBeTruthy();
  });

  it("fr_017 one assessment shows its point and M-08, with no line", () => {
    render(<RelationshipTrend view={holderView([three[0]])} />);
    expect(screen.getByText(RELATIONSHIP_WORDS.M08)).toBeTruthy();
    expect(screen.queryByRole("img")).toBeNull();
    expect(within(screen.getByTestId("relationship-trend-points")).getAllByRole("listitem")).toHaveLength(1);
  });

  it("fr_007 shows nothing for a caller without the profile, and nothing for no assessment", () => {
    expect(render(<RelationshipTrend view={maskedView} />).container.textContent).toBe("");
    cleanup();
    expect(render(<RelationshipTrend view={holderView([])} />).container.textContent).toBe("");
  });
});
