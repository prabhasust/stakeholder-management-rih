// F-026 T022 (TS-24; NFR-001, NFR-PERF-02, NFR-PERF-03): the store calls of each door stay within data-model.md section 8,
// for the default view, stakeholder S1, the organisation of S1 and role Regulator. Calls are counted in the records mock's
// request log by the request id. The tester is `engagerGeneral`, who opens no restricted item, so no access-log write is
// among them. Fully green at T048.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callDoor, queryOf, testerId, viewById, type AccountabilityDoor } from "../support/accountability-doors";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

// data-model.md section 8, upper bounds. The seed's items have fewer than 100 distinct owners, and S1 and its
// organisation link fewer than 100 items of each type, so each "1 per 100" part is 1 here.
const SETTINGS = 1;
const TABLE_PAGES = 30;
const OWNER_NAMES = 1;
const STAKEHOLDER_READ = 1;
const LINK_PAGES = 10;
const BY_ID = 3;
const ROLL_UP = 1 + 3 + 1;
const PEOPLE_LINK_CALLS = 3;
const ROLE_READ = 1;
const ROLE_LINK_CALLS = 4;

const BUDGETS: Record<string, number> = {
  default: SETTINGS + TABLE_PAGES + OWNER_NAMES,
  person: SETTINGS + STAKEHOLDER_READ + LINK_PAGES + BY_ID + OWNER_NAMES,
  organisation: SETTINGS + STAKEHOLDER_READ + ROLL_UP + PEOPLE_LINK_CALLS + BY_ID + OWNER_NAMES,
  role: SETTINGS + TABLE_PAGES + OWNER_NAMES + ROLE_READ + ROLE_LINK_CALLS,
};

const VIEWS: Record<string, string> = {
  default: "ACV-VIEW-ENGAGERGENERAL-DEFAULT",
  person: "ACV-VIEW-ENGAGERGENERAL-STAKEHOLDER-S1",
  organisation: "ACV-VIEW-ENGAGERGENERAL-ORG-S1",
  role: "ACV-VIEW-ENGAGERGENERAL-ROLE-REGULATOR",
};

const callsOf = (reply: DoorReply) => system.records.requestLog().filter((entry) => entry.requestIdentifier === reply.requestId);

function expectWithin(reply: DoorReply, budget: number, label: string): void {
  expect(reply.status, `${label}: ${reply.text}`).toBe(200);
  const made = callsOf(reply);
  expect(made.length, label).toBeGreaterThan(0);
  // The calls are named in the failure message, so an overrun says which read caused it.
  expect(made.length, `${label}: ${made.map((entry) => entry.outcome).join(" ")}`).toBeLessThanOrEqual(budget);
}

describe("TS-24 store calls per door (NFR-PERF-02, NFR-PERF-03)", () => {
  it.each(Object.keys(VIEWS).flatMap((name) => (["listAccountabilityItems", "getAccountabilityBoard"] as const).map((door) => [door, name] as const)))(
    "nfr_perf_02 %s for the %s view is within its budget", async (door: AccountabilityDoor, name) => {
      const token = await system.tokenFor(testerId("engagerGeneral"));
      const reply = await callDoor(system, token, door, queryOf(viewById(VIEWS[name])));
      expectWithin(reply, BUDGETS[name], `${door} ${name}`);
    }, 120_000);

  it("nfr_perf_02 listAccountabilityOwners is within the default budget", async () => {
    const token = await system.tokenFor(testerId("engagerGeneral"));
    expectWithin(await callDoor(system, token, "listAccountabilityOwners"), BUDGETS.default, "listAccountabilityOwners");
  }, 120_000);
});
