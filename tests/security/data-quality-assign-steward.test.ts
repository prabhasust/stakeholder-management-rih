// F-031 T036 (TS-07; FR-002, FR-029, FS-ACC-03, FS-ACC-04): who may assign a steward, and what a refusal tells. Assign is refused 403 for
// every role other than the data steward and the S&E lead; a steward or lead who cannot open the record gets the one 404; naming a
// user who has left, lacks the recertify grant, may not open the record or is unknown gives one identical 400 `steward` body; an
// internal person and an archived record are refused. In every case nothing changes.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { keyCase, keyUser, seededStewardOf } from "../support/data-quality-key";
import { expectProblem } from "../support/data-quality-faults";
import { assign, NO_STEWARD_BY_TYPE, readQuality, versionOf } from "../support/data-quality-steward";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { sweepProfilePath } from "../support/register-doors";
import { seedTable } from "../support/seed-rows";
import { randomUUID } from "node:crypto";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const PAGE_ROLES = ["data_steward", "se_lead"];
const record = () => keyCase(NO_STEWARD_BY_TYPE.person);
const unchanged = async (type: string, id: string, version: string) => {
  const after = await readQuality(system, await system.tokenFor(keyUser("leadA")), type, id);
  expect(after.body.version, "nothing was written").toBe(version);
  expect(after.body.steward, "no steward was named").toBeNull();
};
const withoutId = (body: Record<string, unknown>) => ({ ...body, requestId: undefined });

describe("TS-07 the roles that may assign (FS-ACC-03)", () => {
  it("fs_acc_03 every seeded user who is not a data steward or an S&E lead is refused 403 and nothing changes", async () => {
    const version = await versionOf(system, await system.tokenFor(keyUser("leadA")), "person", record().recordId);
    const refusedUsers = seededUsers().filter((user) => !user.roles.some((role) => PAGE_ROLES.includes(role)));
    expect(refusedUsers.length, "the pack seeds users with other roles").toBeGreaterThan(5);
    const bodies = new Set<string>();
    for (const user of refusedUsers) {
      const reply = await assign(system, await system.tokenFor(user.hubUserId), "person", record().recordId, keyUser("networkSteward"), { version });
      expectProblem(reply, 403, ["not_allowed"], `${user.roles.join("+") || "no role"} ${user.hubUserId}`);
      bodies.add(JSON.stringify(withoutId({ ...reply.body, instance: undefined })));
    }
    expect(bodies.size, "one 403 body for every role").toBe(1);
    await unchanged("person", record().recordId, version);
  }, 300_000);

  it("fs_acc_04 a steward or lead who may not open the record gets the one 404 and nothing changes", async () => {
    // The Retail-facing steward holds no Network scope, so a Network record is hidden from them (FS-ACC-04).
    const token = await system.tokenFor(keyUser("retailSteward"));
    const version = await versionOf(system, await system.tokenFor(keyUser("leadA")), "person", record().recordId);
    const hidden = await assign(system, token, "person", record().recordId, keyUser("retailSteward"), { version });
    const unknown = await assign(system, token, "person", randomUUID(), keyUser("retailSteward"), { version });
    expectProblem(hidden, 404, ["not_found"], "hidden record");
    expect(withoutId({ ...hidden.body, instance: undefined })).toEqual(withoutId({ ...unknown.body, instance: undefined }));
    await unchanged("person", record().recordId, version);
  });
});

describe("TS-07 the named steward (FR-002): one body for every reason", () => {
  it("fr_002 a user who left, lacks the grant, may not open the record, or is unknown gives one identical 400 naming steward", async () => {
    const token = await system.tokenFor(keyUser("leadA"));
    const version = await versionOf(system, token, "person", record().recordId);
    const disabled = seededStewardOf(keyCase("DQ-STEWARD-INELIGIBLE-DISABLED").recordId)!;
    const noRole = seededStewardOf(keyCase("DQ-STEWARD-INELIGIBLE-NO-ROLE").recordId)!;
    const named: Array<[string, string]> = [
      ["left", disabled], ["no recertify grant", noRole], ["may not open the record", keyUser("retailSteward")], ["unknown", randomUUID()],
    ];
    const bodies = new Set<string>();
    for (const [why, steward] of named) {
      const reply = await assign(system, token, "person", record().recordId, steward, { version });
      expectProblem(reply, 400, ["bad_request"], why);
      expect(reply.body.field, why).toBe("steward");
      expect(reply.text, `${why}: nothing about the named user`).not.toContain(steward);
      bodies.add(JSON.stringify(withoutId({ ...reply.body, instance: undefined })));
    }
    expect(bodies.size, "one body for every reason").toBe(1);
    await unchanged("person", record().recordId, version);
  });

  it("fr_002 a body naming anything but a uuid steward, or another property, is a 400 and nothing changes", async () => {
    const token = await system.tokenFor(keyUser("leadA"));
    const version = await versionOf(system, token, "person", record().recordId);
    for (const body of [{ steward: "not-a-uuid" }, { steward: 7 }, {}, { steward: keyUser("networkSteward"), role: "data_steward" }]) {
      const reply = await assign(system, token, "person", record().recordId, undefined, { version, body });
      expectProblem(reply, 400, ["bad_request"], JSON.stringify(body));
    }
    await unchanged("person", record().recordId, version);
  });
});

describe("TS-07 records that are not stewarded (FR-029)", () => {
  it("fr_029 an internal person is refused and nothing changes", async () => {
    const internal = seedTable("contacts").find((row) => row.row.srih_persontype === "internal");
    expect(internal, "the pack holds an internal person").toBeDefined();
    const token = await system.tokenFor(keyUser("leadA"));
    const read = await readQuality(system, token, "person", internal!.id);
    const reply = await assign(system, token, "person", internal!.id, keyUser("networkSteward"), { version: String(read.body?.version ?? "1") });
    expect([403, 404], reply.text).toContain(reply.status);
    const after = await readQuality(system, token, "person", internal!.id);
    expect(after.body?.steward ?? null).toBeNull();
  });

  it("fr_029 an archived record is refused 403 and nothing changes", async () => {
    const archived = seedTable("contacts").find((row) => row.row.statecode === 1 && row.row.srih_persontype !== "internal");
    expect(archived, "the pack holds an archived external person").toBeDefined();
    const token = await system.tokenFor(keyUser("leadA"));
    const read = await readQuality(system, token, "person", archived!.id);
    expect(read.status, read.text).toBe(200);
    const reply = await assign(system, token, "person", archived!.id, keyUser("networkSteward"), { version: String(read.body.version) });
    expectProblem(reply, 403, ["not_allowed"], "archived");
    expect((await readQuality(system, token, "person", archived!.id)).body.steward).toEqual(read.body.steward);
  });
});
