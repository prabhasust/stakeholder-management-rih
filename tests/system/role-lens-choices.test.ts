// T014 (TS-07; FR-001, FR-002, FR-003, FR-017, FS-REG-08, BRU-09, F-014 FR-026): `getRoleLensChoices` on the started system.
// - The roles offered, their order and which are retired come from the answer key (RL-ROLES-ON-TYPES, RL-CLIENT-ROLES,
//   RL-RETIRED-ROLE, RL-HIDDEN-ONLY-LINK) for each user the key names.
// - A role the hub administrator adds, renames or retires through F-014's role administration (RL-ROLE-ADMIN) is offered on
//   the next call with no release, and a chosen role that is retired stays in its list marked retired.
// - A role of the wrong side, an id that is no role and an extra parameter are 400; a user with no role is 403; no token is 401.
// - The reply carries only id, name and retired: it never says how many links hold a role.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { countEntryRun, entriesFor, expectEntriesRun, resetEntryCount } from "../helpers/role-lens-key";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { getChoices, lensContractErrors, userOfProfile } from "../support/role-lens-doors";
import { allReferenceValues, sweepProfilePath } from "../support/register-doors";
import { registerWrites } from "../support/register-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

interface Choice { id: string; name: string; retired: boolean }
interface Choices { internalRoles: Choice[]; externalRoles: Choice[] }

const administrator = () => seededUsers().find((user) => user.roles.includes("hub_administrator"))!.hubUserId;
const namesOf = (roles: Choice[]) => roles.map((role) => role.name);

/** Every role with its side and whether it is retired, as the administrator's own role list shows them. */
async function storedRoles() {
  // The role list also gives each role's side (register contract ReferenceValue.side).
  const values = (await allReferenceValues(system, await system.tokenFor(administrator()), "role", true)) as Array<{ id: string; name: string; active: boolean; side?: string }>;
  return new Map(values.map((value) => [value.id, value]));
}

const KEYED_CASES = ["RL-ROLES-ON-TYPES", "RL-CLIENT-ROLES", "RL-RETIRED-ROLE", "RL-HIDDEN-ONLY-LINK"];

describe("TS-07 the roles offered are those of the answer key (FR-003)", () => {
  it("fr_003 each user gets the roles the key gives, in the key's order, active roles first", async () => {
    resetEntryCount();
    for (const entry of entriesFor(KEYED_CASES)) {
      countEntryRun();
      const reply = await getChoices(system, userOfProfile(entry.user));
      expect(reply.status, `${entry.caseKey} ${entry.user}: ${reply.text}`).toBe(200);
      expect(lensContractErrors("RoleLensChoices", reply.body)).toEqual([]);
      // An entry of these cases that gives no roles is about a list (T014's list tests); here the door must still answer.
      if (entry.rolesOffered === undefined) continue;
      const body = reply.body as Choices;
      expect(namesOf(body.internalRoles), `${entry.caseKey} ${entry.user} internal`).toEqual(entry.rolesOffered!.internalRoles);
      expect(namesOf(body.externalRoles), `${entry.caseKey} ${entry.user} external`).toEqual(entry.rolesOffered!.externalRoles);
    }
    expectEntriesRun(KEYED_CASES);
  }, 120_000);

  it("fr_003 each role is marked retired exactly when the role list says it is, and sits on the side the role list gives", async () => {
    const stored = await storedRoles();
    const body = (await getChoices(system, userOfProfile("network-cleared"))).body as Choices;
    for (const [side, roles] of [["client", body.internalRoles], ["stakeholder", body.externalRoles]] as const) {
      for (const role of roles) {
        expect(stored.get(role.id)?.side, role.name).toBe(side);
        expect(role.retired, role.name).toBe(stored.get(role.id)?.active === false);
      }
      // Retired roles are listed after every active one.
      const firstRetired = roles.findIndex((role) => role.retired);
      if (firstRetired >= 0) expect(roles.slice(firstRetired).every((role) => role.retired), `${side} retired last`).toBe(true);
    }
  });

  it("fr_003 the retired role held by a link the user may open is offered with retired true", async () => {
    resetEntryCount();
    for (const entry of entriesFor(["RL-RETIRED-ROLE"]).filter((one) => one.rolesOffered !== undefined)) {
      countEntryRun();
      const body = (await getChoices(system, userOfProfile(entry.user))).body as Choices;
      const retired = body.externalRoles.filter((role) => role.retired).map((role) => role.name);
      // The key lists the retired role among the roles offered; the door marks it retired.
      expect(retired, entry.user).toContain("Former Liaison");
      expect(entry.rolesOffered!.externalRoles, entry.user).toContain("Former Liaison");
    }
    expectEntriesRun(["RL-RETIRED-ROLE"]);
  });

  it("fr_003 the reply says nothing about how many links hold a role", async () => {
    const reply = await getChoices(system, userOfProfile("network-cleared"));
    for (const role of [...(reply.body as Choices).internalRoles, ...(reply.body as Choices).externalRoles]) {
      expect(Object.keys(role).sort()).toEqual(["id", "name", "retired"]);
    }
  });
});

describe("TS-07 role administration is seen on the next call (FS-REG-08, BRU-09)", () => {
  it("fr_003 a role added, renamed and retired while chosen follows the key at each step", async () => {
    const admin = await system.tokenFor(administrator());
    const steps = entriesFor(["RL-ROLE-ADMIN"]);
    const names = rolePlanNames();
    resetEntryCount();
    let added: { id: string; version: string } | undefined;
    for (const entry of steps) {
      countEntryRun();
      if (entry.step === "added") {
        const created = await registerWrites.addReferenceValue(system, admin, "role", { name: names.addedRole, side: "stakeholder" });
        expect(created.status, created.text).toBe(201);
        added = { id: String(created.body.id), version: String(created.body.version) };
      } else if (entry.step === "renamed") {
        const changed = await registerWrites.changeReferenceValue(system, admin, "role", added!.id, { name: names.renamedTo }, { version: added!.version });
        expect(changed.status, changed.text).toBe(200);
        added = { id: added!.id, version: String(changed.body.version) };
      } else if (entry.step === "retired") {
        const changed = await registerWrites.changeReferenceValue(system, admin, "role", added!.id, { active: false }, { version: added!.version });
        expect(changed.status, changed.text).toBe(200);
      }
      const reply = await getChoices(system, userOfProfile(entry.user), added === undefined ? {} : { externalRole: added.id });
      expect(reply.status, `${entry.step}: ${reply.text}`).toBe(200);
      const body = reply.body as Choices;
      expect(namesOf(body.internalRoles), entry.step).toEqual(entry.rolesOffered!.internalRoles);
      expect(namesOf(body.externalRoles), entry.step).toEqual(entry.rolesOffered!.externalRoles);
      // A chosen role that has been retired stays offered, marked retired.
      if (entry.step === "retired") expect(body.externalRoles.find((role) => role.id === added!.id)).toMatchObject({ retired: true });
    }
    expectEntriesRun(["RL-ROLE-ADMIN"]);
  }, 120_000);
});

describe("TS-02 what the door refuses (FR-001)", () => {
  it("fr_001 a role of the wrong side is 400 naming the parameter, with no role id in the reply", async () => {
    const roles = [...(await storedRoles()).values()];
    const client = roles.find((role) => role.side === "client" && role.active)!;
    const stakeholder = roles.find((role) => role.side === "stakeholder" && role.active)!;
    const user = userOfProfile("network-cleared");
    const internalWrong = await getChoices(system, user, { internalRole: stakeholder.id });
    expect([internalWrong.status, internalWrong.body.field]).toEqual([400, "internalRole"]);
    expect(internalWrong.text).not.toContain(stakeholder.id);
    const externalWrong = await getChoices(system, user, { externalRole: client.id });
    expect([externalWrong.status, externalWrong.body.field]).toEqual([400, "externalRole"]);
  });

  it("fr_001 an id that is no role, and an extra parameter, are 400", async () => {
    const user = userOfProfile("network-cleared");
    const unknown = await getChoices(system, user, { externalRole: "00000000-0000-4000-8000-00000000dead" });
    expect([unknown.status, unknown.body.field]).toEqual([400, "externalRole"]);
    const extra = await callBackend(system, await system.tokenFor(user), "GET", "/api/v1/role-lens/choices?colour=red", {});
    expect([extra.status, extra.body.field]).toEqual([400, "colour"]);
  });

  it("fr_017 no token is 401 and a user with no role is 403", async () => {
    expect((await callBackend(system, undefined, "GET", "/api/v1/role-lens/choices", {})).status).toBe(401);
    const roleless = seededUsers().find((user) => user.roles.length === 0)!.hubUserId;
    expect((await getChoices(system, roleless)).status).toBe(403);
  });
});

/** The names the plan gives the role the administrator adds (read from the plan the pack was made from). */
function rolePlanNames(): { addedRole: string; renamedTo: string } {
  return (JSON.parse(readFileSync("data/synthetic/config/role-lens-plan.json", "utf8")) as { roleAdmin: { addedRole: string; renamedTo: string } }).roleAdmin;
}
