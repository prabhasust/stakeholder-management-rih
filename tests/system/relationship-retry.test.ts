// F-025 T042 (TS-10; FR-006, SC-001, Story 1 sc. 5): a retried save never makes a second assessment.
// - ASM-RETRY: the same Idempotency-Key twice gives one assessment. The same key with a different body is 409 naming the key,
//   and the first assessment is unchanged. An allowed repeat whose body fails its check gets that 400, never the kept reply.
// - After a backend restart (kept replies lost) the same request still gives one, found by its UUID v5 id.
// - A repeat by a user whose ownership has ended is refused and logged. ASM-CONCURRENT: two owners saving at once give two.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSimulatedAccessServices } from "../../scripts/simulated-access-services";
import { createAccessSettingsReader } from "../../services/bff/src/access/access-settings-reader";
import { createIdempotentReplies } from "../../services/bff/src/api/idempotent-replies";
import { recordAssessmentDoor } from "../../services/bff/src/api/relationship-write-doors";
import { createAccessDiagnostics } from "../../services/bff/src/logging/access-diagnostics";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { seededUserOf } from "../../data/synthetic/seeded-users";
import { sweepProfilePath } from "../support/register-doors";
import { allAssessmentRows, assessmentRowsOf, entriesOf, expectedOf, getAs, recordAs, SAMPLE_INPUT, stakeholderOf } from "../support/relationship-key";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const retryOwner = () => entriesOf("ASM-RETRY").find((entry) => expectedOf(entry).save?.outcome === "saved")!.seededUser;
const rowsOfRetry = () => assessmentRowsOf(system, stakeholderOf("ASM-RETRY").id);

describe("TS-10 retries (FR-006)", () => {
  it("fr_006 the same key twice gives one assessment and the same reply", async () => {
    const key = randomUUID();
    const before = rowsOfRetry().length;
    const first = await recordAs(system, retryOwner(), "ASM-RETRY", SAMPLE_INPUT, key);
    const second = await recordAs(system, retryOwner(), "ASM-RETRY", SAMPLE_INPUT, key);
    expect([first.status, second.status]).toEqual([201, 201]);
    expect(second.body.latest.id).toBe(first.body.latest.id);
    expect(rowsOfRetry()).toHaveLength(before + 1);
    expect(rowsOfRetry()).toHaveLength(expectedOf(entriesOf("ASM-RETRY").find((entry) => entry.seededUser === retryOwner())!).save!.assessmentsAfter!);
  });

  it("fr_006 the same key with a different body is 409 naming the key, and the first assessment stands", async () => {
    const key = randomUUID();
    const first = await recordAs(system, retryOwner(), "ASM-RETRY", SAMPLE_INPUT, key);
    const rows = rowsOfRetry();
    const different = await recordAs(system, retryOwner(), "ASM-RETRY", { ...SAMPLE_INPUT, power: 4 }, key);
    expect([different.status, different.body.field]).toEqual([409, "Idempotency-Key"]);
    expect(rowsOfRetry()).toEqual(rows);
    expect(rowsOfRetry().map((row) => String(row.srih_assessmentid))).toContain(first.body.latest.id);
  });

  it("fr_006 an allowed repeat whose body fails its check gets that 400, never the kept reply", async () => {
    const key = randomUUID();
    expect((await recordAs(system, retryOwner(), "ASM-RETRY", SAMPLE_INPUT, key)).status).toBe(201);
    const rows = rowsOfRetry();
    const bad = await recordAs(system, retryOwner(), "ASM-RETRY", { ...SAMPLE_INPUT, power: 9 }, key);
    expect([bad.status, bad.body.field]).toEqual([400, "power"]);
    expect(rowsOfRetry()).toEqual(rows);
  });

  it("fr_006 after a backend restart (kept replies lost) the same request still gives one assessment", async () => {
    const key = randomUUID();
    const owner = seededUserOf(retryOwner())!;
    const first = await recordAs(system, owner.hubUserId, "ASM-RETRY", SAMPLE_INPUT, key);
    expect(first.status).toBe(201);
    const rows = rowsOfRetry();
    // A second backend over the same store, with no kept replies, is what a restart leaves.
    const services = {
      access: createSimulatedAccessServices("simulated", system.recordsMock)!, settingsReader: createAccessSettingsReader(),
      diagnostics: createAccessDiagnostics(() => undefined), replies: { kept: createIdempotentReplies(), inFlight: new Map() }, cursorKey: undefined,
    };
    const { kind, id } = stakeholderOf("ASM-RETRY");
    const reply = await recordAssessmentDoor(services as never, {
      claims: { oid: owner.hubUserId, groups: owner.groupIds } as never, requestId: randomUUID(), route: { operation: "recordAssessment", kind, id },
      query: new URLSearchParams(), body: SAMPLE_INPUT, headers: { idempotencyKey: key, ifMatch: undefined },
    });
    expect(reply, JSON.stringify(reply).slice(0, 300)).toMatchObject({ kind: "ok", status: 201 });
    expect(rowsOfRetry()).toEqual(rows);
  });

  it("fr_006 a repeat by a user whose ownership has ended is refused (and the refusal is logged), never the kept reply", async () => {
    const key = randomUUID();
    const owner = retryOwner();
    expect((await recordAs(system, owner, "ASM-RETRY", SAMPLE_INPUT, key)).status).toBe(201);
    const assignment = system.records.readRows("srih_relationshipassignments")
      .find((row) => String(row._srih_stakeholder_value) === stakeholderOf("ASM-RETRY").id && String(row._srih_internaluser_value) === owner)!;
    const idKey = Object.keys(assignment).find((name) => /^srih_relationshipassignment.*id$/.test(name))!;
    system.records.removeRow("srih_relationshipassignments", String(assignment[idKey]));
    const logged = system.records.accessLogRows().length;
    const rows = rowsOfRetry();
    const repeat = await recordAs(system, owner, "ASM-RETRY", SAMPLE_INPUT, key);
    expect(repeat.status, repeat.text).toBe(403);
    expect(rowsOfRetry()).toEqual(rows);
    expect(system.records.accessLogRows().length).toBeGreaterThan(logged);
  });
});

describe("TS-10 two owners at once (ASM-CONCURRENT)", () => {
  it("fr_006 two owners saving together give two assessments, and the latest is the first of the history", async () => {
    const owners = entriesOf("ASM-CONCURRENT").filter((entry) => expectedOf(entry).save?.outcome === "saved").map((entry) => entry.seededUser);
    expect(owners).toHaveLength(2);
    const before = assessmentRowsOf(system, stakeholderOf("ASM-CONCURRENT").id).length;
    const replies = await Promise.all(owners.map((owner) => recordAs(system, owner, "ASM-CONCURRENT")));
    expect(replies.map((reply) => reply.status)).toEqual([201, 201]);
    expect(assessmentRowsOf(system, stakeholderOf("ASM-CONCURRENT").id)).toHaveLength(before + 2);
    const { kind, id } = stakeholderOf("ASM-CONCURRENT");
    const page = await getAs(system, owners[0], `/${kind}/${id}/assessments`);
    expect(page.body.history).toHaveLength(before + 2);
    expect(page.body.latest.id).toBe(page.body.history[0].id);
    expect(allAssessmentRows(system).length).toBeGreaterThan(0);
  });
});
