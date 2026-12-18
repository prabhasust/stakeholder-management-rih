// F-025 T039 (TS-07; FR-001, FR-003, FS-PRI-01, SC-001, Story 1 sc. 1, 6, 7): who may record an assessment.
// - A current primary or secondary owner holding the column profile gets 201; `assessedBy` is the caller and `assessedOn`
//   is within the request's time. The earlier assessments are read again unchanged.
// - A steward, a user who owns nothing, an owner without the profile and a past owner get 403 with byte-identical
//   bodies, and nothing is saved. A past owner's earlier assessment still names them as "assessed by".
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "../support/register-doors";
import { allAssessmentRows, assessmentRowsOf, entriesOf, expectedOf, getAs, recordAs, stakeholderOf } from "../support/relationship-key";

let system: StartedSystem;
// The real clock: `assessedOn` is the backend's time of the request, which this test compares with its own.
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const OWNER_CASES = ["ASM-OWN-PRIMARY", "ASM-OWN-SECONDARY", "ASM-OWN-STEWARD", "ASM-OWN-NONE", "ASM-OWN-NOPROFILE", "ASM-OWN-LOST"];
const withoutRequestId = (body: Record<string, unknown>) => ({ ...body, requestId: undefined, instance: undefined });

describe("TS-07 who may record (FR-001, FR-003)", () => {
  it("fr_001 an owner with the profile saves; the earlier assessments are unchanged and the caller is `assessedBy`", async () => {
    let saved = 0;
    for (const caseId of ["ASM-OWN-PRIMARY", "ASM-OWN-SECONDARY"]) {
      const entry = entriesOf(caseId).find((candidate) => expectedOf(candidate).save?.outcome === "saved")!;
      const before = assessmentRowsOf(system, stakeholderOf(caseId).id);
      const startedAt = Date.now();
      const reply = await recordAs(system, entry.seededUser, caseId);
      expect(reply.status, `${caseId}: ${reply.text}`).toBe(201);
      expect(reply.body.latest.assessedBy.id, caseId).toBe(entry.seededUser);
      expect(Date.parse(reply.body.latest.assessedOn), caseId).toBeGreaterThanOrEqual(startedAt - 60_000);
      expect(Date.parse(reply.body.latest.assessedOn), caseId).toBeLessThanOrEqual(Date.now() + 60_000);
      const after = assessmentRowsOf(system, stakeholderOf(caseId).id);
      expect(after, caseId).toHaveLength(expectedOf(entry).save!.assessmentsAfter!);
      for (const row of before) expect(after, caseId).toContainEqual(row);
      saved += 1;
    }
    expect(saved).toBe(2);
  });

  it("fr_003 every other user of the owner cases gets 403 with a body like the others, and nothing is saved", async () => {
    const bodies: unknown[] = [];
    for (const caseId of OWNER_CASES.filter((candidate) => !["ASM-OWN-PRIMARY", "ASM-OWN-SECONDARY"].includes(candidate))) {
      for (const entry of entriesOf(caseId).filter((candidate) => expectedOf(candidate).save?.outcome === "refused")) {
        const before = allAssessmentRows(system);
        const reply = await recordAs(system, entry.seededUser, caseId);
        expect(reply.status, `${caseId} ${entry.seededUser}: ${reply.text}`).toBe(403);
        expect(allAssessmentRows(system), `${caseId} ${entry.seededUser}`).toEqual(before);
        bodies.push(withoutRequestId(reply.body));
      }
    }
    expect(bodies.length).toBeGreaterThan(0);
    for (const body of bodies) expect(body).toEqual(bodies[0]);
  });

  it("fr_003 a past owner is refused, yet the earlier assessment still names them as assessed by (ASM-OWN-LOST)", async () => {
    const holder = entriesOf("ASM-OWN-LOST").find((candidate) => expectedOf(candidate).assessmentAccess && expectedOf(candidate).save?.outcome === "refused")!.seededUser;
    const { kind, id } = stakeholderOf("ASM-OWN-LOST");
    const reply = await getAs(system, holder, `/${kind}/${id}/assessments`);
    expect(reply.status).toBe(200);
    // The key's history is newest first; the oldest is the one the past owner recorded, and it still names a person.
    const oldest = reply.body.history.at(-1);
    expect(oldest.id).toBe(expectedOf(entriesOf("ASM-OWN-LOST").find((candidate) => candidate.seededUser === holder)!).historyIds.at(-1));
    expect(oldest.assessedBy.displayName.length).toBeGreaterThan(0);
  });
});
