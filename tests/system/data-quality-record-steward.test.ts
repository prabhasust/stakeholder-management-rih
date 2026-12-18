// F-031 T034 (TS-05; FR-001, FS-ACC-04, NFR-UX-10): getRecordDataQuality shows a record's steward to every user who may open the
// record, on all four record types, and gives one 404 body to a user who may not, to an id nobody has and to a record type that
// is not stewarded. Every expected answer comes from the data quality answer key (FR-026), a second reading of the access rule.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { DoorReply } from "../helpers/record-doors";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { dataQualityKey, keyCase, keyUser } from "../support/data-quality-key";
import { DATA_QUALITY_CONTRACT } from "../support/data-quality-doors";
import { expectProblem, expectReadFaults } from "../support/data-quality-faults";
import { contractErrorsOf } from "../support/data-quality-contract";
import { sweepProfilePath } from "../support/register-doors";
import { seedTable, userMayOpen } from "../support/seed-rows";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const TYPES = ["person", "organisation", "issue", "position"] as const;
const recordDoor = (on: StartedSystem, token: string, type: string, id: string): Promise<DoorReply> =>
  callBackend(on, token, "GET", `/api/v1/data-quality/records/${type}/${id}`);
const aliasOf = (hubUserId: string) => Object.entries(dataQualityKey().users).find(([, id]) => id === hubUserId)?.[0] ?? hubUserId;

const ENTITY_SET = { person: "contacts", organisation: "accounts", issue: "srih_issues", position: "srih_positions" } as const;
const STEWARD_COLUMN = "_srih_steward_value";

describe("TS-05 a record shows its steward to everyone who may open it (FR-001)", () => {
  it.each(TYPES)("fr_001 on a %s the steward's name is shown to each user who may open a stewarded record", async (type) => {
    const stewards = [keyUser("networkSteward"), keyUser("retailSteward")];
    const stewarded = seedTable(ENTITY_SET[type]).filter((row) =>
      stewards.includes(String(row.row[STEWARD_COLUMN])) && row.row.statecode !== 1 && row.row.srih_persontype !== "internal");
    expect(stewarded.length, `the pack seeds a stewarded ${type}`).toBeGreaterThan(0);
    let shown = 0;
    for (const alias of ["networkSteward", "retailSteward", "leadA", "leadB"]) {
      const token = await system.tokenFor(keyUser(alias));
      for (const row of stewarded.slice(0, 6).filter((candidate) => userMayOpen(keyUser(alias), candidate))) {
        const reply = await recordDoor(system, token, type, row.id);
        expect(reply.status, `${type} ${row.id} as ${alias}: ${reply.text}`).toBe(200);
        expect(contractErrorsOf(DATA_QUALITY_CONTRACT, "RecordDataQuality", reply.body), row.id).toEqual([]);
        expect(reply.body.recordType).toBe(type);
        expect(reply.body.steward.id, `${row.id} as ${alias}`).toBe(String(row.row[STEWARD_COLUMN]));
        expect(reply.body.steward.displayName, `${row.id} shows a name`).toEqual(expect.any(String));
        expect(reply.body.steward.displayName.length, row.id).toBeGreaterThan(0);
        shown += 1;
      }
    }
    expect(shown, `a ${type} was shown to someone`).toBeGreaterThan(0);
  }, 120_000);

  it("fr_001 every flag of the key matches the door: a visible record gives its steward state, a hidden one gives 404", async () => {
    let compared = 0;
    for (const flag of dataQualityKey().recordFlags) {
      const record = keyCase(flag.caseId);
      if (!TYPES.includes(record.recordType as typeof TYPES[number])) continue;
      const reply = await recordDoor(system, await system.tokenFor(keyUser(flag.user)), record.recordType, record.recordId);
      if (flag.visible) {
        expect(reply.status, `${flag.caseId} as ${flag.user}: ${reply.text}`).toBe(200);
        expect(reply.body.stewardState, `${flag.caseId} as ${flag.user}`).toBe(flag.stewardState);
        if (flag.stewardState === "none") expect(reply.body.steward, `${flag.caseId} names no one`).toBeNull();
      } else {
        expect(reply.status, `${flag.caseId} as ${flag.user}`).toBe(404);
      }
      compared += 1;
    }
    expect(compared, "the key held flags to compare").toBeGreaterThan(0);
  }, 300_000);
});

describe("TS-05 hidden, unknown and not stewarded are one body (FS-ACC-04, RDC-04)", () => {
  const withoutRequestId = (reply: DoorReply) => ({ status: reply.status, body: { ...reply.body, requestId: undefined, instance: undefined }, type: reply.headers["content-type"] });

  it("fs_acc_04 a record the user may not open, an id nobody has and a record type that is not stewarded give the same 404", async () => {
    const hidden = dataQualityKey().recordFlags.find((flag) => !flag.visible && TYPES.includes(keyCase(flag.caseId).recordType as typeof TYPES[number]));
    expect(hidden, "the key has a record some user may not open").toBeDefined();
    const record = keyCase(hidden!.caseId);
    const token = await system.tokenFor(keyUser(hidden!.user));
    const hiddenReply = await recordDoor(system, token, record.recordType, record.recordId);
    const unknownReply = await recordDoor(system, token, record.recordType, randomUUID());
    const notStewardedReply = await recordDoor(system, token, "interaction", record.recordId);
    expect(hiddenReply.status).toBe(404);
    expect(withoutRequestId(unknownReply)).toEqual(withoutRequestId(hiddenReply));
    expect(withoutRequestId(notStewardedReply)).toEqual(withoutRequestId(hiddenReply));
    expect(hiddenReply.text).not.toContain(record.recordId);
    expect(hiddenReply.text).not.toContain(aliasOf(hidden!.user));
  });

  it("fr_001 a request with no token is 401 and carries no record", async () => {
    const record = keyCase(dataQualityKey().recordFlags[0].caseId);
    const reply = await callBackend(system, undefined, "GET", `/api/v1/data-quality/records/${record.recordType}/${record.recordId}`);
    expectProblem(reply, 401, ["not_signed_in"], "no token");
  });

  it("fr_001 a parameter the contract does not declare is a 400 and nothing is read", async () => {
    const record = keyCase(dataQualityKey().recordFlags[0].caseId);
    const reply = await callBackend(system, await system.tokenFor(keyUser("leadA")), "GET", `/api/v1/data-quality/records/${record.recordType}/${record.recordId}?x=1`);
    expectProblem(reply, 400, ["bad_request"], "stray parameter");
  });
});

describe("TS-05 the fault clause (TS-45)", () => {
  it("fr_001 under the five store faults the door gives 429 or 503, or each record once, and never a partial reply", async () => {
    const flag = dataQualityKey().recordFlags.find((one) => one.visible && keyCase(one.caseId).recordType === "person" && one.stewardState === "named")!;
    const record = keyCase(flag.caseId);
    const call = async (on: StartedSystem) => recordDoor(on, await on.tokenFor(keyUser(flag.user)), "person", record.recordId);
    await expectReadFaults(call, system, "getRecordDataQuality", (reply) => {
      expect(reply.status).toBe(200);
      expect(reply.body.id).toBe(record.recordId);
    });
  }, 300_000);
});
