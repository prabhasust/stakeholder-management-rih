// F-031 T059 (TS-03; FR-010, FR-003, NFR-SEC-L01): who gets the data quality doors. The data steward and the S&E lead get the summary and
// a list. Every other seeded user gets 403 with one body that names no record, name or count.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callBackend } from "../helpers/record-doors";
import { sweepProfilePath } from "../support/register-doors";
import { expectProblem } from "../support/data-quality-faults";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const DOORS = ["/api/v1/data-quality", "/api/v1/data-quality/lists/no-steward", "/api/v1/data-quality/lists/stale"];
const mayUse = (roles: readonly string[]): boolean => roles.includes("data_steward") || roles.includes("se_lead");
const withoutId = (body: Record<string, unknown>) => ({ ...body, requestId: undefined, instance: undefined });

describe("TS-03 the roles that get the data quality doors (FR-010)", () => {
  it("fr_010 the data steward and the S&E lead get every door", async () => {
    const allowed = seededUsers().filter((user) => mayUse(user.roles));
    expect(allowed.some((user) => user.roles.includes("data_steward")) && allowed.some((user) => user.roles.includes("se_lead"))).toBe(true);
    for (const user of allowed) {
      for (const path of DOORS) {
        const reply = await callBackend(system, await system.tokenFor(user.hubUserId), "GET", path);
        expect(reply.status, `${user.roles.join("+")} ${path}: ${reply.text}`).toBe(200);
      }
    }
  }, 300_000);

  it("nfr_sec_l01 every other seeded user gets the one 403 on every door, with no name, count or record", async () => {
    const refused = seededUsers().filter((user) => !mayUse(user.roles));
    expect(refused.length, "the seed holds users without either role").toBeGreaterThan(0);
    const bodies = new Set<string>();
    for (const user of refused) {
      for (const path of DOORS) {
        const reply = await callBackend(system, await system.tokenFor(user.hubUserId), "GET", path);
        expectProblem(reply, 403, ["not_allowed", "action_not_allowed"], `${user.roles.join("+") || "no role"} ${path}`);
        expect(reply.text).not.toMatch(/"(total|items|counts|measures)"/);
        bodies.add(JSON.stringify(withoutId(reply.body)));
      }
    }
    expect(bodies.size, "one 403 body for every role and door").toBe(1);
  }, 600_000);
});
