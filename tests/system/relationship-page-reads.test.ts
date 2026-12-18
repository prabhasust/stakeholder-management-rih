// F-025 T047 (TS-11; FR-006, FR-017, FS-PRI-06, FS-REG-09, SC-005, Story 2 sc. 2 to 5): getStakeholderAssessments, as each
// seeded user of the answer key sees each case's stakeholder. Every expected value is the key's.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadRelationshipPlan } from "../../data/synthetic/relationship-layout";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { entriesOf, expectedOf, getAs, relationshipKey, stakeholderOf } from "../support/relationship-key";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const plannedCases = new Set(loadRelationshipPlan().cases.map((planned) => planned.caseId));
const keyedEntries = relationshipKey().entries.filter((entry) => plannedCases.has(entry.caseId));

describe("TS-11 a stakeholder's assessments (FR-006, FR-017)", () => {
  it("fr_006 each key entry: status, latest, history order and access equal the key (hidden is 404)", async () => {
    let compared = 0;
    for (const entry of keyedEntries) {
      const { kind, id } = stakeholderOf(entry.caseId);
      const expected = expectedOf(entry);
      const reply = await getAs(system, entry.seededUser, `/${kind}/${id}/assessments`);
      const label = `${entry.caseId} as ${entry.seededUser}`;
      if (expected.surfacesEmpty.includes("relationship-assessments")) {
        expect(reply.status, label).toBe(404);
        continue;
      }
      expect(reply.status, label).toBe(200);
      expect(reply.body.assessmentAccess, label).toBe(expected.assessmentAccess);
      expect(reply.body.relationshipStatus, label).toBe(expected.relationshipStatus);
      expect(reply.body.latest?.id ?? null, label).toBe(expected.latestAssessmentId);
      expect(reply.body.history.map((assessment: { id: string }) => assessment.id), label).toEqual(expected.historyIds);
      if (expected.save !== undefined) expect(reply.body.canRecord, `${label} canRecord`).toBe(expected.save.outcome === "saved");
      compared += 1;
    }
    expect(compared).toBeGreaterThan(0);
  }, 180_000);

  it("fr_006 a caller without the column profile gets no value and the masked fields are named", async () => {
    const entry = entriesOf("ASM-COOLING").find((candidate) => !expectedOf(candidate).assessmentAccess)!;
    const { kind, id } = stakeholderOf("ASM-COOLING");
    const reply = await getAs(system, entry.seededUser, `/${kind}/${id}/assessments`);
    expect(reply.status).toBe(200);
    expect(reply.body).toMatchObject({ assessmentAccess: false, relationshipStatus: null, latest: null, history: [], trend: [], canRecord: false });
    expect(reply.body.maskedFields.length).toBeGreaterThan(0);
  });

  it("fr_006 ASM-COOLING's trend is strong, steady, cooling in date order (FR-025 item 2)", async () => {
    const entry = entriesOf("ASM-COOLING").find((candidate) => expectedOf(candidate).assessmentAccess && expectedOf(candidate).historyIds.length > 0)!;
    const { kind, id } = stakeholderOf("ASM-COOLING");
    const reply = await getAs(system, entry.seededUser, `/${kind}/${id}/assessments`);
    const trend = reply.body.trend as Array<{ assessedOn: string; relationshipStatus: string }>;
    expect(trend.map((point) => point.relationshipStatus)).toEqual(relationshipKey().cooling.trend.map((point) => point.relationshipStatus));
    const dates = trend.map((point) => Date.parse(point.assessedOn));
    expect(dates).toEqual([...dates].sort((a, b) => a - b));
    expect(reply.body.historyComplete).toBe(true);
  });

  it("fr_023 a stakeholder with no assessment reads not-assessed for a holder", async () => {
    const entry = entriesOf("ASM-HEAT-ONE").find((candidate) => expectedOf(candidate).assessmentAccess && expectedOf(candidate).relationshipStatus === "not-assessed")!;
    const reply = await getAs(system, entry.seededUser, `/organisations/${stakeholderOf("ASM-HEAT-ONE").id}/assessments`);
    expect(reply.body).toMatchObject({ relationshipStatus: "not-assessed", latest: null, history: [] });
  });
});
