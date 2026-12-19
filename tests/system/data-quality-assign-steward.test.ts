// F-031 T035 (TS-06; FR-002, NFR-005, P7): a data steward and an S&E lead whose edit covers the record assign and change a steward on
// each of the four record types. The record shows the new steward; CON-08's change history, read as the audit call context (F-014),
// shows who, when, the earlier and the new steward. If-Match is required. A repeated Idempotency-Key gives the kept reply only to the
// caller it was kept for, after access is decided again.
// ASSUMPTION (T035): only two seeded users hold the recertify grant (a Network and a Retail-facing data steward), so a *change* of
// steward is shown on records whose steward is the one the key plants as ineligible, and on a Retail-facing record stewarded by the Network steward.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { contractErrorsOf } from "../support/data-quality-contract";
import { DATA_QUALITY_CONTRACT } from "../support/data-quality-doors";
import { expectProblem, expectWriteFaults } from "../support/data-quality-faults";
import { keyCase, keyUser, seededStewardOf } from "../support/data-quality-key";
import { assign, NO_STEWARD_BY_TYPE, readQuality, versionOf } from "../support/data-quality-steward";
import { auditedHistoryOf } from "../support/register-owners";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const TABLE = { person: "person", organisation: "organisation", issue: "issue", position: "position" } as const;
type Type = keyof typeof TABLE;
const stewardChange = (entries: Awaited<ReturnType<typeof auditedHistoryOf>>) =>
  entries.map((entry) => ({ entry, change: entry.changes.find((one) => one.field === "steward") })).filter((found) => found.change !== undefined);

describe("TS-06 assigning a steward on each of the four record types (FR-002)", () => {
  for (const caller of ["networkSteward", "leadA", "leadB"] as const) {
    for (const type of Object.keys(NO_STEWARD_BY_TYPE) as Type[]) {
      it(`fr_002 ${caller} names a steward on a ${type} with no steward; the record shows them and the history says who and when`, async () => {
        const record = keyCase(NO_STEWARD_BY_TYPE[type]);
        const token = await system.tokenFor(keyUser(caller));
        const named = keyUser("networkSteward");
        const version = await versionOf(system, token, type, record.recordId);
        const reply = await assign(system, token, type, record.recordId, named, { version });
        expect(reply.status, reply.text).toBe(200);
        expect(contractErrorsOf(DATA_QUALITY_CONTRACT, "RecordDataQuality", reply.body)).toEqual([]);
        expect(reply.body.steward.id).toBe(named);
        expect(reply.body.stewardState).toBe("named");
        const seen = await readQuality(system, token, type, record.recordId);
        expect(seen.body.steward.id, "the record shows the new steward").toBe(named);

        const history = stewardChange(await auditedHistoryOf(system, TABLE[type], record.recordId));
        expect(history.length, "one audited steward change").toBe(1);
        expect(history[0].entry.by).toBe(keyUser(caller));
        expect(Number.isNaN(Date.parse(history[0].entry.at))).toBe(false);
        expect(history[0].change).toMatchObject({ new: named });
        expect(history[0].change!.earlier ?? null).toBeNull();
      }, 60_000);
    }
  }

  it("fr_002 a lead changes the steward of a record whose steward has no role, and of one stewarded in another scope; the history holds the earlier and the new", async () => {
    const token = await system.tokenFor(keyUser("leadA"));
    const cases = [
      { caseId: "DQ-STEWARD-INELIGIBLE-NO-ROLE", type: "organisation" as const, to: keyUser("networkSteward") },
      { caseId: "DQ-STEWARD-INELIGIBLE-OTHER-SCOPE", type: "issue" as const, to: keyUser("retailSteward") },
    ];
    for (const one of cases) {
      const record = keyCase(one.caseId);
      const earlier = seededStewardOf(record.recordId);
      expect(earlier, `${one.caseId} has a steward to change`).toBeDefined();
      const reply = await assign(system, token, one.type, record.recordId, one.to, { version: await versionOf(system, token, one.type, record.recordId) });
      expect(reply.status, `${one.caseId}: ${reply.text}`).toBe(200);
      expect(reply.body.steward.id).toBe(one.to);
      const history = stewardChange(await auditedHistoryOf(system, TABLE[one.type], record.recordId));
      expect(history.at(-1)!.change).toMatchObject({ earlier, new: one.to });
      expect(history.at(-1)!.entry.by).toBe(keyUser("leadA"));
    }
  }, 120_000);
});

describe("TS-06 If-Match and Idempotency-Key (FR-002, NFR-005, P7)", () => {
  const record = () => keyCase(NO_STEWARD_BY_TYPE.person);

  it("nfr_005 a change with no If-Match is a 400 naming it, and one with an old version is 412; nothing changes", async () => {
    const token = await system.tokenFor(keyUser("leadA"));
    const named = keyUser("networkSteward");
    const noVersion = await assign(system, token, "person", record().recordId, named, { version: null });
    expectProblem(noVersion, 400, ["bad_request"], "no If-Match");
    expect(noVersion.body.field).toBe("If-Match");
    const noKey = await assign(system, token, "person", record().recordId, named, { version: "1", key: null });
    expectProblem(noKey, 400, ["bad_request"], "no Idempotency-Key");
    const old = await assign(system, token, "person", record().recordId, named, { version: "stale-version" });
    expect(old.status, old.text).toBe(412);
    expect((await readQuality(system, token, "person", record().recordId)).body.steward).toBeNull();
  });

  it("p7 a repeated key gives the first caller the first reply with no second write, and gives another caller no kept reply", async () => {
    const token = await system.tokenFor(keyUser("leadA"));
    const key = randomUUID();
    const named = keyUser("networkSteward");
    const version = await versionOf(system, token, "person", record().recordId);
    const first = await assign(system, token, "person", record().recordId, named, { version, key });
    expect(first.status, first.text).toBe(200);
    const again = await assign(system, token, "person", record().recordId, named, { version, key });
    expect(again.status).toBe(200);
    expect({ ...again.body }).toEqual({ ...first.body });
    expect(stewardChange(await auditedHistoryOf(system, "person", record().recordId)).length, "one write for two sends").toBe(1);

    // The same key from a caller who no longer has the right is decided again and refused: no kept reply is shown to them.
    const engager = await system.tokenFor(keyUser("engager"));
    const refused = await assign(system, engager, "person", record().recordId, named, { version, key });
    expectProblem(refused, 403, ["not_allowed"], "kept reply to another caller");
    expect(refused.text).not.toContain(named);
  });
});

describe("TS-06 the fault clause (TS-45)", () => {
  it("nfr_005 under the store faults an assign gives 429 or 503 and the record is not half written", async () => {
    const record = keyCase(NO_STEWARD_BY_TYPE.organisation);
    const token = await system.tokenFor(keyUser("leadA"));
    const version = await versionOf(system, token, "organisation", record.recordId);
    const call = async (on: StartedSystem) => assign(on, await on.tokenFor(keyUser("leadA")), "organisation", record.recordId, keyUser("networkSteward"), { version });
    await expectWriteFaults(call, system, "assignSteward", async () => {
      const after = await readQuality(system, token, "organisation", record.recordId);
      expect(after.body.steward, "bad data made no change").toBeNull();
      expect(after.body.version).toBe(version);
    });
  }, 300_000);
});
