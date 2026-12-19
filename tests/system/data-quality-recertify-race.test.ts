// F-031 T046 (TS-11; FR-006, A-11, P7): two recertifications at the same moment record one. The other gets 412 and the words "just
// recertified". A repeated Idempotency-Key is decided again against current access before its kept reply is given.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { expectProblem } from "../support/data-quality-faults";
import { keyUser } from "../support/data-quality-key";
import { recertify, stewardWithReviewDue } from "../support/data-quality-recertify";
import { versionOf } from "../support/data-quality-steward";
import { auditedHistoryOf } from "../support/register-owners";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const recertifications = async (type: "person", id: string) =>
  (await auditedHistoryOf(system, type, id)).filter((entry) => entry.changes.some((change) => change.field === "lastRecertifiedOn"));

describe("TS-11 two recertifications at the same moment", () => {
  it("fr_006 one is recorded; the other gets 412 and the words just recertified", async () => {
    const { alias, record } = stewardWithReviewDue("person");
    const token = await system.tokenFor(keyUser(alias));
    const version = await versionOf(system, token, "person", record.recordId);
    const [first, second] = await Promise.all([
      recertify(system, token, "person", record.recordId, { version }),
      recertify(system, token, "person", record.recordId, { version }),
    ]);
    const statuses = [first.status, second.status].sort();
    expect(statuses, `${first.text} ${second.text}`).toEqual([200, 412]);
    const refused = first.status === 412 ? first : second;
    expectProblem(refused, 412, ["conflict"], "second recertification");
    // The words "just recertified" are the screen's (A-11): the door sends the usual conflict body and the page words it; T068's browser
    // test checks the words. Here the body must carry nothing of the other caller's write.
    expect(refused.text).not.toContain("lastRecertifiedOn");
    expect((await recertifications("person", record.recordId)).length, "one recertification recorded").toBe(1);
  }, 60_000);
});

describe("TS-11 a repeated Idempotency-Key (P7)", () => {
  it("p7 the same key from the same caller gives the first reply with no second write", async () => {
    const { alias, record } = stewardWithReviewDue("organisation");
    const token = await system.tokenFor(keyUser(alias));
    const key = randomUUID();
    const version = await versionOf(system, token, "organisation", record.recordId);
    const first = await recertify(system, token, "organisation", record.recordId, { version, key });
    expect(first.status, first.text).toBe(200);
    const again = await recertify(system, token, "organisation", record.recordId, { version, key });
    expect(again.status).toBe(200);
    expect({ ...again.body }).toEqual({ ...first.body });
    const history = (await auditedHistoryOf(system, "organisation", record.recordId)).filter((entry) => entry.changes.some((change) => change.field === "lastRecertifiedOn"));
    expect(history.length, "one write for two sends").toBe(1);
  }, 60_000);

  it("p7 the same key from a caller without the right is decided again and refused: no kept reply is shown", async () => {
    const { alias, record } = stewardWithReviewDue("person");
    const token = await system.tokenFor(keyUser(alias));
    const key = randomUUID();
    const version = await versionOf(system, token, "person", record.recordId);
    const first = await recertify(system, token, "person", record.recordId, { version, key });
    expect(first.status, first.text).toBe(200);
    const lead = await recertify(system, await system.tokenFor(keyUser("leadA")), "person", record.recordId, { version, key });
    expectProblem(lead, 403, ["not_allowed"], "kept reply to a caller without the right");
    expect(lead.text).not.toContain(String(first.body.nextReviewDate));
  }, 60_000);
});
