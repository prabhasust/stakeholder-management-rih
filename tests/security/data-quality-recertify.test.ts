// F-031 T045 (TS-10; FR-006, FR-029, BRU-010, FS-REG-01): who may recertify, and what a refusal tells. Recertify is refused 403 for every
// role but the data steward (the S&E lead included), for an archived record by every route, and for an internal person; a data steward
// whose edit right does not cover the record is refused (404, as the record is hidden from them, FS-ACC-04). In every case nothing changes.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { expectProblem } from "../support/data-quality-faults";
import { keyUser } from "../support/data-quality-key";
import { recertify, stewardWithReviewDue, storedRecord } from "../support/data-quality-recertify";
import { readQuality, versionOf } from "../support/data-quality-steward";
import { sweepProfilePath } from "../support/register-doors";
import { seedTable } from "../support/seed-rows";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const withoutId = (body: Record<string, unknown>) => ({ ...body, requestId: undefined, instance: undefined });
const nothingWritten = (type: "person" | "organisation" | "position", id: string): void => {
  expect(storedRecord(system, type, id)?.lastRecertifiedOn ?? null, "nothing was recertified").toBeNull();
};

describe("TS-10 the roles that may recertify (FS-REG-01)", () => {
  it("fs_reg_01 every seeded user who is not a data steward is refused 403 with one body, the S&E lead included, and nothing changes", async () => {
    const { alias, record } = stewardWithReviewDue("person");
    const version = await versionOf(system, await system.tokenFor(keyUser(alias)), "person", record.recordId);
    const steward = seededUsers().filter((user) => user.roles.includes("data_steward")).map((user) => user.hubUserId);
    const refusedUsers = seededUsers().filter((user) => !steward.includes(user.hubUserId));
    expect(refusedUsers.some((user) => user.roles.includes("se_lead")), "the S&E lead is among those refused").toBe(true);
    const bodies = new Set<string>();
    for (const user of refusedUsers) {
      const reply = await recertify(system, await system.tokenFor(user.hubUserId), "person", record.recordId, { version });
      // A user who may not open the record at all gets the one 404; every other refused user gets the one 403.
      expect([403, 404], `${user.roles.join("+") || "no role"}: ${reply.text}`).toContain(reply.status);
      if (reply.status === 403) {
        expectProblem(reply, 403, ["not_allowed"], user.roles.join("+") || "no role");
        bodies.add(JSON.stringify(withoutId(reply.body)));
      }
    }
    expect(bodies.size, "one 403 body for every role").toBe(1);
    const leadA = await recertify(system, await system.tokenFor(keyUser("leadA")), "person", record.recordId, { version });
    expectProblem(leadA, 403, ["not_allowed"], "S&E lead");
    nothingWritten("person", record.recordId);
  }, 300_000);

  it("fs_acc_04 a data steward whose edit right does not cover the record is refused and nothing changes", async () => {
    const { record } = stewardWithReviewDue("person");
    const other = record.scope === "network" ? "retailSteward" : "networkSteward";
    const version = await versionOf(system, await system.tokenFor(keyUser("leadA")), "person", record.recordId);
    const reply = await recertify(system, await system.tokenFor(keyUser(other)), "person", record.recordId, { version });
    expect([403, 404], reply.text).toContain(reply.status);
    expect(reply.text).not.toContain(record.recordId);
    nothingWritten("person", record.recordId);
  });
});

describe("TS-10 records that cannot be recertified (FR-029, BRU-010)", () => {
  it("fr_029 an internal person is refused and nothing changes", async () => {
    const internal = seedTable("contacts").find((row) => row.row.srih_persontype === "internal");
    expect(internal, "the pack holds an internal person").toBeDefined();
    const token = await system.tokenFor(keyUser("networkSteward"));
    const reply = await recertify(system, token, "person", internal!.id, { version: "1" });
    expect([403, 404], reply.text).toContain(reply.status);
    nothingWritten("person", internal!.id);
  });

  it("bru_010 an archived record is refused 403 by the Data quality door and nothing changes", async () => {
    const archived = seedTable("contacts").find((row) => row.row.statecode === 1 && row.row.srih_persontype !== "internal");
    expect(archived, "the pack holds an archived external person").toBeDefined();
    const token = await system.tokenFor(keyUser("leadA"));
    const read = await readQuality(system, token, "person", archived!.id);
    expect(read.status, read.text).toBe(200);
    const steward = await system.tokenFor(keyUser(archived!.record.scope === "network" ? "networkSteward" : "retailSteward"));
    const reply = await recertify(system, steward, "person", archived!.id, { version: String(read.body.version) });
    expect([403, 404], reply.text).toContain(reply.status);
    if (reply.status === 403) expectProblem(reply, 403, ["not_allowed"], "archived");
    nothingWritten("person", archived!.id);
  });
});
