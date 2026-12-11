// F-014 T034 (TS-29, TS-11 retired part; FR-026, FR-007, BRU-09, FS-REG-08): `addReferenceValue` and `changeReferenceValue`
// on the started system.
// - The hub administrator adds a value to each of the five lists, and it is offered at once through `listReferenceValues`
//   (the list a link form reads), with no release.
// - Retiring a value (F-034 FR-006: it can be reinstated; nothing is deleted) takes it out of the default list, keeps it with
//   `includeRetired` marked inactive, refuses it on a new create or change with 400 naming the field, and every record that
//   holds it still shows it, marked retired.
// - Every role but the administrator is refused 403 `not_allowed` on both doors, and the list read again is unchanged.
// - Limits: no Idempotency-Key and no If-Match are 400, a stale version 412, a repeat with the same key gives the first
//   reply and one write; a value of another list, or none, is the same 404.
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  allReferenceValues, problemWithoutRequestId, registerContractErrors, registerDoors, REFERENCE_LISTS, seedTable, type ReferenceList,
} from "../support/register-doors";
import { newOrganisationBody, oneUserPerRoleSet, registerWrites, storeWrites } from "../support/register-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
afterEach(() => { system.records.reset(); });

const administrator = () => seededUsers().find((user) => user.roles.includes("hub_administrator"))!.hubUserId;
const tag = () => randomUUID().slice(0, 8);
const valuesOf = (token: string, list: ReferenceList, includeRetired: boolean) => allReferenceValues(system, token, list, includeRetired);

async function adminToken() { return system.tokenFor(administrator()); }

describe("TS-29 the administrator adds a value, offered at once (FR-026)", () => {
  for (const list of REFERENCE_LISTS) {
    it(`fr_026 a new ${list} value is in the next list read, with no release`, async () => {
      const token = await adminToken();
      const name = `Added ${list} ${tag()}`;
      const reply = await registerWrites.addReferenceValue(system, token, list, { name });
      expect(reply.status, reply.text).toBe(201);
      expect(registerContractErrors("ReferenceValue", reply.body)).toEqual([]);
      expect(reply.body).toMatchObject({ list, name, active: true });
      // Any role holder reads the list a form offers; the engager's read shows it too.
      const engager = await system.tokenFor(seededUsers().find((user) => user.roles.includes("engager") && user.scopes.length > 0)!.hubUserId);
      expect((await valuesOf(engager, list, false)).find((value) => value.id === reply.body.id)).toMatchObject({ name, active: true });
    });
  }

  it("fr_026 a role takes its side; a side on another list is 400 naming side", async () => {
    const token = await adminToken();
    const role = await registerWrites.addReferenceValue(system, token, "role", { name: `Side role ${tag()}`, side: "client" });
    expect(role.status, role.text).toBe(201);
    const other = await registerWrites.addReferenceValue(system, token, "stakeholder-group", { name: `Side group ${tag()}`, side: "client" });
    expect([other.status, other.body.field]).toEqual([400, "side"]);
  });
});

describe("TS-29 retiring a value (FR-026, BRU-09; TS-11 retired part)", () => {
  it("fr_026 a retired value leaves the default list, stays with includeRetired marked inactive, and can be reinstated (F-034 FR-006)", async () => {
    const token = await adminToken();
    for (const list of REFERENCE_LISTS) {
      // F-034 FR-007: the last active value of a list cannot be retired (the category list starts empty), so a spare comes first.
      await registerWrites.addReferenceValue(system, token, list, { name: `Spare ${list} ${tag()}` });
      const added = (await registerWrites.addReferenceValue(system, token, list, { name: `To retire ${list} ${tag()}` })).body;
      const retired = await registerWrites.changeReferenceValue(system, token, list, added.id, { active: false }, { version: added.version });
      expect(retired.status, `${list}: ${retired.text}`).toBe(200);
      expect(retired.body).toMatchObject({ id: added.id, active: false });
      expect((await valuesOf(token, list, false)).some((value) => value.id === added.id), `${list} default`).toBe(false);
      expect((await valuesOf(token, list, true)).find((value) => value.id === added.id)?.active, `${list} includeRetired`).toBe(false);
      // F-034 FR-006 (CR-06): a retired value can be reinstated, so it is back in the default list.
      const back = await registerWrites.changeReferenceValue(system, token, list, added.id, { active: true }, { version: String(retired.body.version) });
      expect([back.status, back.body.active], `${list} bring back: ${back.text}`).toEqual([200, true]);
      expect((await valuesOf(token, list, false)).some((value) => value.id === added.id), `${list} reinstated`).toBe(true);
    }
  });

  it("fr_026 a retired group, type or status is refused on a create or change naming it, and the records holding it keep it", async () => {
    const token = await adminToken();
    const lead = await system.tokenFor("SEED-USER-004");
    const template = seedTable("accounts").find((row) => row.row.statecode !== 1 && row.record.scope === "network")!;
    const page = await registerDoors.getOrganisationRecord(system, lead, template.id);
    expect(page.status, page.text).toBe(200);
    const holds = { group: page.body.details.group, organisationType: page.body.details.organisationType, organisationStatus: page.body.details.organisationStatus };
    const lists: Record<string, ReferenceList> = { group: "stakeholder-group", organisationType: "organisation-type", organisationStatus: "organisation-status" };
    for (const [field, ref] of Object.entries(holds)) {
      if (!ref) continue;
      const list = lists[field];
      const current = (await valuesOf(token, list, true)).find((value) => value.id === ref.id)!;
      expect(current, `${field} is in its list`).toBeDefined();
      // F-034 FR-007: the last active value of a list cannot be retired, so a spare is added first (the seed holds one active group).
      expect((await registerWrites.addReferenceValue(system, token, list, { name: `Spare ${list} ${tag()}` })).status).toBe(201);
      const retired = await registerWrites.changeReferenceValue(system, token, list, current.id, { active: false }, { version: current.version });
      expect(retired.status, `${field}: ${retired.text}`).toBe(200);

      // A new organisation naming it is 400 naming the field; so is a change of an organisation to it.
      const steward = seededUsers().find((user) => user.roles.includes("data_steward") && user.scopes.includes("network"))!.hubUserId;
      const stewardToken = await system.tokenFor(steward);
      const created = await registerWrites.createOrganisation(system, stewardToken, newOrganisationBody(template, "network", "general", { [field]: ref.id }));
      expect([created.status, created.body.field], `${field} create: ${created.text}`).toEqual([400, field]);
      const other = seedTable("accounts").find((row) => row.id !== template.id && row.row.statecode !== 1 && row.record.scope === "network")!;
      const otherPage = await registerDoors.getOrganisationRecord(system, stewardToken, other.id);
      const changed = await registerWrites.updateOrganisation(system, stewardToken, other.id, { [field]: ref.id }, { version: String(otherPage.body.version) });
      expect([changed.status, changed.body.field], `${field} change: ${changed.text}`).toEqual([400, field]);

      // The record that holds it still shows it, marked retired.
      const after = await registerDoors.getOrganisationRecord(system, lead, template.id);
      expect(after.body.details[field], `${field} still shown`).toMatchObject({ id: ref.id, name: ref.name, retired: true });
      system.records.reset();
    }
  });

  it("fr_026 a retired role is still shown on the person who was seen in it", async () => {
    const token = await adminToken();
    const lead = await system.tokenFor("SEED-USER-004");
    const person = seedTable("contacts").find((row) => row.row.statecode !== 1 && row.row.srih_persontype !== "internal" && row.record.scope === "network")!;
    const before = await registerDoors.getPersonRecord(system, lead, person.id);
    const seen = (before.body.rolesSeen as Array<{ roleId: string; retired: boolean }>).find((entry) => !entry.retired);
    test_requires(seen, "a person with an active role seen");
    const current = (await valuesOf(token, "role", true)).find((value) => value.id === seen!.roleId)!;
    const retired = await registerWrites.changeReferenceValue(system, token, "role", current.id, { active: false }, { version: current.version });
    expect(retired.status, retired.text).toBe(200);
    const after = await registerDoors.getPersonRecord(system, lead, person.id);
    expect((after.body.rolesSeen as Array<{ roleId: string; retired: boolean }>).find((entry) => entry.roleId === seen!.roleId)?.retired).toBe(true);
  });
});

function test_requires(value: unknown, what: string): void {
  if (value === undefined) throw new Error(`The pack has no ${what}.`);
}

describe("TS-29 every other role is refused (FR-026)", () => {
  it("fr_026 add and change are 403 not_allowed for each role set but the administrator, and the list is unchanged", async () => {
    const token = await adminToken();
    const added = (await registerWrites.addReferenceValue(system, token, "role", { name: `Refused role ${tag()}` })).body;
    const before = await valuesOf(token, "role", true);
    const refusedUsers = oneUserPerRoleSet().filter((user) => !seededUsers().find((candidate) => candidate.hubUserId === user)!.roles.includes("hub_administrator"));
    expect(refusedUsers.length).toBeGreaterThan(0);
    for (const user of refusedUsers) {
      const userToken = await system.tokenFor(user);
      const add = await registerWrites.addReferenceValue(system, userToken, "role", { name: `Nope ${tag()}` });
      expect([add.status, add.body.type], `${user} add: ${add.text}`).toEqual([403, "urn:srih:problem:not_allowed"]);
      const change = await registerWrites.changeReferenceValue(system, userToken, "role", added.id, { name: "Renamed by a refused user" }, { version: added.version });
      expect([change.status, change.body.type], `${user} change: ${change.text}`).toEqual([403, "urn:srih:problem:not_allowed"]);
    }
    expect(await valuesOf(token, "role", true)).toEqual(before);
  });
});

describe("TS-29 the request's headers and limits (FR-010)", () => {
  it("fr_010 no Idempotency-Key and no If-Match are 400 naming them; a stale version is 412; a bad body is 400", async () => {
    const token = await adminToken();
    const noKey = await registerWrites.addReferenceValue(system, token, "role", { name: "No key" }, { key: null });
    expect([noKey.status, noKey.body.field]).toEqual([400, "Idempotency-Key"]);
    const added = (await registerWrites.addReferenceValue(system, token, "role", { name: `Limits ${tag()}` })).body;
    const noVersion = await registerWrites.changeReferenceValue(system, token, "role", added.id, { name: "Renamed" });
    expect([noVersion.status, noVersion.body.field]).toEqual([400, "If-Match"]);
    const stale = await registerWrites.changeReferenceValue(system, token, "role", added.id, { name: "Renamed" }, { version: "not-the-version" });
    expect(stale.status).toBe(412);
    for (const [body, field] of [[{ name: "" }, "name"], [{ name: "x".repeat(201) }, "name"], [{}, "name"], [{ name: "ok", other: 1 }, "other"]] as const) {
      const bad = await registerWrites.addReferenceValue(system, token, "role", body);
      expect([bad.status, bad.body.field], JSON.stringify(body)).toEqual([400, field]);
    }
    const empty = await registerWrites.changeReferenceValue(system, token, "role", added.id, {}, { version: added.version });
    expect(empty.status).toBe(400);
    const unknownList = await registerWrites.addReferenceValue(system, token, "not-a-list", { name: "x" });
    expect([unknownList.status, unknownList.body.field]).toEqual([400, "list"]);
  });

  it("fr_010 a value of another list and a missing id are the same 404", async () => {
    const token = await adminToken();
    const role = (await registerWrites.addReferenceValue(system, token, "role", { name: `Other list ${tag()}` })).body;
    const wrongList = await registerWrites.changeReferenceValue(system, token, "stakeholder-group", role.id, { name: "x" }, { version: role.version });
    const missing = await registerWrites.changeReferenceValue(system, token, "stakeholder-group", randomUUID(), { name: "x" }, { version: role.version });
    expect(wrongList.status).toBe(404);
    expect(problemWithoutRequestId(wrongList)).toEqual(problemWithoutRequestId(missing));
  });

  it("fr_010 a repeat with the same Idempotency-Key gives the first reply and one write", async () => {
    const token = await adminToken();
    const key = randomUUID();
    const name = `Repeat ${tag()}`;
    const first = await registerWrites.addReferenceValue(system, token, "role", { name }, { key, requestId: randomUUID() });
    const repeatId = randomUUID();
    const second = await registerWrites.addReferenceValue(system, token, "role", { name }, { key, requestId: repeatId });
    expect([first.status, second.status]).toEqual([201, 201]);
    expect(second.body).toEqual(first.body);
    expect(storeWrites(system, [repeatId])).toHaveLength(0);
    expect((await valuesOf(token, "role", true)).filter((value) => value.name === name)).toHaveLength(1);
  });
});
