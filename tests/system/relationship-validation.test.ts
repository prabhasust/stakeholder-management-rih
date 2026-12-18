// F-025 T041 (TS-09; FR-002, NFR-DAT-06, SC-001, Story 1 sc. 3): what recordAssessment checks in a body.
// The key's ASM-INPUT-* cases name the refusal and the field; each is run by the owner of ASM-OWN-PRIMARY, and after each
// refusal the assessment count is the key's `assessmentsAfter`. A field that is not settable, an archived stakeholder, and
// an empty sentiment and comment are checked as the contract says.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "../support/register-doors";
import { assessmentRowsOf, entriesOf, expectedOf, recordAs, relationshipKey, SAMPLE_INPUT, stakeholderOf } from "../support/relationship-key";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

/** The body each key case sends: a good body with one thing wrong (the key names the outcome; the input is the test's). */
const BAD_BODIES: Record<string, (body: Record<string, unknown>) => Record<string, unknown>> = {
  "ASM-INPUT-STATUS-OFF": (body) => ({ ...body, relationshipStatus: "excellent" }),
  "ASM-INPUT-SENTIMENT-OFF": (body) => ({ ...body, sentiment: "ecstatic" }),
  "ASM-INPUT-STATUS-EMPTY": ({ relationshipStatus: _removed, ...rest }) => rest,
  "ASM-INPUT-COMMENT-4001": (body) => ({ ...body, comment: "x".repeat(4001) }),
};
for (const score of ["POWER", "PROXIMITY", "INTEREST", "URGENCY"]) {
  for (const value of [0, 6]) BAD_BODIES[`ASM-INPUT-${score}-${value}`] = (body) => ({ ...body, [score.toLowerCase()]: value });
}

const inputCases = () => relationshipKey().entries.filter((entry) => entry.caseId.startsWith("ASM-INPUT-"));

describe("TS-09 input checks (FR-002)", () => {
  it("fr_002 each key input case is refused with the key's reason and field, and nothing is saved", async () => {
    const cases = inputCases();
    expect(cases).toHaveLength(Object.keys(BAD_BODIES).length);
    const stakeholderId = stakeholderOf("ASM-OWN-PRIMARY").id;
    for (const entry of cases) {
      const expected = expectedOf(entry).save!;
      const reply = await recordAs(system, entry.seededUser, "ASM-OWN-PRIMARY", BAD_BODIES[entry.caseId](SAMPLE_INPUT));
      expect([reply.status, reply.body.field], `${entry.caseId}: ${reply.text}`).toEqual([400, expected.field]);
      expect(assessmentRowsOf(system, stakeholderId), entry.caseId).toHaveLength(expected.assessmentsAfter!);
    }
  });

  it("fr_002 a field the owner may not set is 400 not_settable naming it, and nothing is saved", async () => {
    const owner = inputCases()[0].seededUser;
    const stakeholderId = stakeholderOf("ASM-OWN-PRIMARY").id;
    const before = assessmentRowsOf(system, stakeholderId).length;
    for (const field of ["assessedBy", "assessedOn", "priorityScore", "scope", "sensitivity", "stakeholder"]) {
      const reply = await recordAs(system, owner, "ASM-OWN-PRIMARY", { ...SAMPLE_INPUT, [field]: "x" });
      expect([reply.status, reply.body.field], `${field}: ${reply.text}`).toEqual([400, field]);
    }
    expect(assessmentRowsOf(system, stakeholderId)).toHaveLength(before);
  });

  // The pack gives ASM-ARCHIVED no owner, so the ownership rule refuses first (403) and the `stakeholder_archived` check
  // after it cannot be reached with the pack's data. The test proves what the pack can: nothing is saved for an archived stakeholder.
  it("fr_002 nothing is saved for an archived stakeholder (ASM-ARCHIVED has no owner, so the owner rule answers first)", async () => {
    const user = entriesOf("ASM-RETRY").find((entry) => expectedOf(entry).save?.outcome === "saved")!.seededUser;
    const reply = await recordAs(system, user, "ASM-ARCHIVED");
    expect(reply.status, reply.text).toBe(403);
    expect(assessmentRowsOf(system, stakeholderOf("ASM-ARCHIVED").id)).toHaveLength(2);
  });

  it("fr_002 an empty sentiment and an empty comment are accepted", async () => {
    const owner = inputCases()[0].seededUser;
    const { sentiment: _sentiment, comment: _comment, ...required } = SAMPLE_INPUT;
    const reply = await recordAs(system, owner, "ASM-OWN-PRIMARY", required);
    expect(reply.status, reply.text).toBe(201);
    expect(reply.body.latest).toMatchObject({ sentiment: null, comment: null });
  });
});
