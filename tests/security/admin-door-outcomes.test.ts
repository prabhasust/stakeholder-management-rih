// F-034 T018 (T-AACC-01, T-AACC-04; FR-013, FR-014, FR-018, SC-003, SC-010, US4-s1): every F-034 door, called as every
// seeded user, gives the outcome the administration answer key names. Only the hub administrator may change or read
// the administration doors; each refusal is 403 `not_allowed`, nothing changes, and the refusal is logged.
// The seven access settings are refused to everyone, the administrator included, on both setting doors.
// Expected outcomes come from `doorOutcomes` in the key; no user, door or status is typed here.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ACCESS_SETTING_KEYS } from "../../packages/access-model";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { adminDoors, adminKey, listAsAdministrator, usersWithRole } from "../support/admin-doors";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
// The matrix is about 460 calls, more than the default per-client rate limit allows, so it runs on the sweep profile as the register's matrices do.
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const administrator = () => usersWithRole("hub_administrator")[0];

/**
 * The role list as the administrator saw it first. Read once: the matrix calls each door 46 times, and a list read per call
 * would meet the per-client rate limit (429). A user who is refused is refused before any version is looked at.
 */
let rolesAtStart: Awaited<ReturnType<typeof listAsAdministrator>> | undefined;
const roles = async () => (rolesAtStart ??= await listAsAdministrator(system, await system.tokenFor(administrator()), "role"));

/** The version of `stale.days` as the administrator saw it first, read once for the same reason. The door checks the headers first. */
let staleVersion: string | undefined;
const staleDaysVersion = async () => (staleVersion ??= String(
  (await adminDoors.listAdminSettings(system, await system.tokenFor(administrator()))).body.settings.find((setting: { key: string }) => setting.key === "stale.days").version,
));

/** Calls one door as one user with a body that would be accepted if the user were allowed to act. */
async function callDoor(operationId: string, token: string): Promise<DoorReply> {
  switch (operationId) {
    case "listAdminSettings": return adminDoors.listAdminSettings(system, token);
    case "changeAdminSetting": return adminDoors.changeAdminSetting(system, token, "stale.days", "60", { version: await staleDaysVersion() });
    case "readSetting": return adminDoors.readSetting(system, token, "stale.days");
    case "readUsageReport": return adminDoors.readUsageReport(system, token);
    case "readSuccessMeasures": return adminDoors.readSuccessMeasures(system, token);
    case "addManualMeasureResult":
      return adminDoors.addManualMeasureResult(system, token, "six-week-question", { met: true, checkedOn: "2026-11-30", checkedBy: "Synthetic Checker", note: "" });
    // The pick list, open to every hub role (data-model 1.1). `includeRetired=true` is the administrator's alone (CR-13) and has its own test, T-AREF-08.
    case "listReferenceValues": return adminDoors.listReferenceValues(system, token, "role", "pageSize=100");
    case "addReferenceValue": return adminDoors.addReferenceValue(system, token, "role", { name: `Matrix role ${randomUUID().slice(0, 8)}`, side: "stakeholder" });
    case "changeReferenceValue": {
      const first = (await roles())[0];
      return adminDoors.changeReferenceValue(system, token, "role", first.id, { description: "Matrix description" }, { version: String(first.version) });
    }
    case "reorderReferenceValues": {
      const values = (await roles()).map((value) => ({ id: value.id, version: String(value.version) }));
      return adminDoors.reorderReferenceValues(system, token, "role", values);
    }
    default: throw new Error(`The key names a door this test does not call: ${operationId}`);
  }
}

describe("T-AACC-01 every door against every seeded user", () => {
  const outcomes = adminKey().doorOutcomes;
  it("holds an outcome for every door of the contract and every seeded user", () => {
    expect(outcomes.length).toBe(adminKey().seededUsers.length * new Set(outcomes.map((outcome) => outcome.operationId)).size);
  });

  for (const operationId of new Set(outcomes.map((outcome) => outcome.operationId))) {
    it(`us4_s1 ${operationId} gives the key's outcome to each seeded user, and a refusal is 403 not_allowed`, async () => {
      for (const outcome of outcomes.filter((candidate) => candidate.operationId === operationId)) {
        const token = await system.tokenFor(outcome.hubUserId);
        const reply = await callDoor(operationId, token);
        if (outcome.expected === "refused") {
          expect([reply.status, reply.body?.type], `${operationId} as ${outcome.hubUserId}: ${reply.text}`).toEqual([403, "urn:srih:problem:not_allowed"]);
        } else {
          expect([200, 201].includes(reply.status), `${operationId} as ${outcome.hubUserId}: ${reply.status} ${reply.text}`).toBe(true);
        }
      }
    });
  }

  it("us4_s1 no token is 401 on every door", async () => {
    for (const operationId of new Set(outcomes.map((outcome) => outcome.operationId))) {
      const reply = await callDoor(operationId, "");
      expect(reply.status, operationId).toBe(401);
    }
  });
});

describe("T-AACC-04 the seven access settings are refused on both setting doors, to everyone", () => {
  it("fr_013 each access key is 403 on the admin change and on the read, for every seeded user, and none changes", async () => {
    const before = await callBackend(system, await system.tokenFor(administrator()), "GET", "/api/v1/access/settings");
    expect(ACCESS_SETTING_KEYS.length).toBe(7);
    for (const hubUserId of adminKey().seededUsers.map((user) => user.hubUserId)) {
      const token = await system.tokenFor(hubUserId);
      for (const key of ACCESS_SETTING_KEYS) {
        const change = await adminDoors.changeAdminSetting(system, token, key, "x");
        expect([change.status, change.body?.type], `${key} change as ${hubUserId}`).toEqual([403, "urn:srih:problem:not_allowed"]);
        const read = await adminDoors.readSetting(system, token, key);
        expect([read.status, read.body?.type], `${key} read as ${hubUserId}`).toEqual([403, "urn:srih:problem:not_allowed"]);
      }
    }
    const after = await callBackend(system, await system.tokenFor(administrator()), "GET", "/api/v1/access/settings");
    expect(after.body).toEqual(before.body);
  });
});
