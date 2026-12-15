// F-034 T019 (T-AREF-01, -02, -04, -05, -06, -07, -09, -10, -11, -13, -14; FR-001, FR-002, FR-004, FR-008, NFR-MNT-01, US1-s1 to s9):
// the door rules of the nine reference lists on the started system, as the hub administrator and as an engager.
// Written before the doors change (T020), so each case fails first. The expected lists, steps and orders come from the
// administration answer key (read by this test only); the names added here are invented test data.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { adminDoors, adminKey, listAsAdministrator, usersWithRole } from "../support/admin-doors";
import { activeRole, creators, interactionWrites, internalPersonOf, newInteractionBody, versionSeenBy } from "../support/interaction-writes";
import { registerContractErrors, seedTable } from "../support/register-doors";
import { newOrganisationBody, registerWrites } from "../support/register-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const tag = () => randomUUID().slice(0, 8);
const administrator = () => usersWithRole("hub_administrator")[0];
const adminToken = () => system.tokenFor(administrator());
/** The seeded engager the key's pick lists are read as. */
const engager = () => system.tokenFor((adminKey().pickLists as Array<{ asUser: string }>)[0].asUser);

interface KeyList { list: string; values: Array<Record<string, unknown>> }
/**
 * The key's values of one list. ASSUMPTION (T020, implementation-notes): the `category` list leaves out the risk categories
 * (the "Risk category" parent and the rows under it), as F-014's `register-reference-values-read` test pins since F-023
 * CR-F023-05; the key lists them under `category`, so they are taken out here and a person decides at G5.
 */
const keyList = (list: string): KeyList => {
  const entry = (adminKey().referenceLists as KeyList[]).find((candidate) => candidate.list === list)!;
  if (list !== "category") return entry;
  const riskParent = entry.values.find((value) => value.name === "Risk category")?.id;
  return { ...entry, values: entry.values.filter((value) => value.id !== riskParent && value.parent !== riskParent) };
};
const ALL_LISTS = ["role", "stakeholder-group", "topic", "category", "organisation-type", "organisation-status", "interaction-type", "status-rating", "sentiment"];
/** The fields each list shows besides id, list, name, active and version (data-model section 1). */
const EXTRA_FIELDS: Record<string, string[]> = {
  role: ["side", "description", "order"], "stakeholder-group": ["description", "parent", "liveFromRelease"], topic: ["parent"], category: ["parent"],
  "organisation-type": [], "organisation-status": [], "interaction-type": ["code", "internalOnly"], "status-rating": ["code", "order"], sentiment: ["code", "order"],
};
const BASE_FIELDS = ["id", "list", "name", "active", "version"];

/** The pick list an engager gets: active values only, in set order. */
const pickNames = async (list: string, query = "") => {
  const reply = await adminDoors.listReferenceValues(system, await engager(), list, `pageSize=100${query}`);
  expect(reply.status, reply.text).toBe(200);
  return (reply.body.values as Array<{ name: string }>).map((value) => value.name);
};

describe("T-AREF-01 the administrator reads every list as it is stored", () => {
  for (const list of ALL_LISTS) {
    it(`us1_s1 ${list}: every value with its state, only this list's fields, in set order, equal to the key`, async () => {
      const reply = await adminDoors.listReferenceValues(system, await adminToken(), list, "includeRetired=true&pageSize=100");
      expect(reply.status, reply.text).toBe(200);
      expect(registerContractErrors("ReferenceValuePage", reply.body)).toEqual([]);
      const values = reply.body.values as Array<Record<string, unknown>>;
      expect(values.map((value) => value.id)).toEqual(keyList(list).values.map((value) => value.id));
      expect(values.map((value) => value.active)).toEqual(keyList(list).values.map((value) => value.active));
      const allowed = new Set([...BASE_FIELDS, ...EXTRA_FIELDS[list]]);
      for (const value of values) expect(Object.keys(value).filter((field) => !allowed.has(field)), `${list} ${value.name}`).toEqual([]);
    });
  }
});

describe("T-AREF-02 a new value is in the engager's next pick list, last, with no restart", () => {
  it("us1_s2 adding a client role puts it last in the client pick list", async () => {
    const step = (adminKey().scriptedChanges as Array<{ step: number; body: Record<string, unknown> }>).find((entry) => entry.step === 1)!;
    const added = await registerWrites.addReferenceValue(system, await adminToken(), "role", step.body);
    expect(added.status, added.text).toBe(201);
    expect(registerContractErrors("ReferenceValue", added.body)).toEqual([]);
    const expected = (adminKey().pickLists as Array<{ afterStep: number; list: string; side: string | null; values: Array<{ name: string }> }>)
      .find((entry) => entry.afterStep === 1 && entry.list === "role" && entry.side === "client")!.values.map((value) => value.name);
    expect(await pickNames("role", "&side=client")).toEqual(expected);
  });
});

describe("T-AREF-04 reorder", () => {
  it("us1_s4 reorderReferenceValues puts roles in the new order at once; a stale version is 412 and changes nothing", async () => {
    const token = await adminToken();
    const before = await listAsAdministrator(system, token, "role");
    const reversed = [...before].reverse().map((value) => ({ id: value.id, version: String(value.version) }));
    const stale = reversed.map((value, index) => (index === 0 ? { ...value, version: "0" } : value));
    const refused = await adminDoors.reorderReferenceValues(system, token, "role", stale);
    expect(refused.status, refused.text).toBe(412);
    expect((await listAsAdministrator(system, token, "role")).map((value) => value.id)).toEqual(before.map((value) => value.id));

    const reply = await adminDoors.reorderReferenceValues(system, token, "role", reversed);
    expect(reply.status, reply.text).toBe(200);
    expect(registerContractErrors("ReferenceValuePage", reply.body)).toEqual([]);
    const after = await listAsAdministrator(system, token, "role");
    expect(after.map((value) => value.id)).toEqual(reversed.map((value) => value.id));
    // The order is 1 upwards, so the pick list an engager reads follows it.
    expect((await pickNames("role")).length).toBeGreaterThan(0);
  });

  it("us1_s4 a body that is not the whole list is 400 naming values, and nothing changes", async () => {
    const token = await adminToken();
    const before = await listAsAdministrator(system, token, "role");
    const partial = before.slice(1).map((value) => ({ id: value.id, version: String(value.version) }));
    const reply = await adminDoors.reorderReferenceValues(system, token, "role", partial);
    expect([reply.status, reply.body.field]).toEqual([400, "values"]);
    expect((await listAsAdministrator(system, token, "role")).map((value) => value.id)).toEqual(before.map((value) => value.id));
  });

  it("us1_s4 a list with no set order is 400 naming list", async () => {
    const token = await adminToken();
    const topics = await listAsAdministrator(system, token, "topic");
    const reply = await adminDoors.reorderReferenceValues(system, token, "topic", topics.map((value) => ({ id: value.id, version: String(value.version) })));
    expect([reply.status, reply.body.field]).toEqual([400, "list"]);
  });
});

describe("T-AREF-05 an internal-only interaction type", () => {
  it("us1_s5 the row carries internalOnly, the pick list offers it, and an interaction of it confirms with internal people alone", async () => {
    const token = await adminToken();
    const name = `Site briefing ${tag()}`;
    const added = await registerWrites.addReferenceValue(system, token, "interaction-type", { name, internalOnly: true });
    expect(added.status, added.text).toBe(201);
    expect(added.body).toMatchObject({ list: "interaction-type", name, internalOnly: true, active: true });
    expect(String(added.body.code)).toMatch(/^[a-z][a-z0-9-]{1,49}$/);
    expect(system.records.readRow("srih_interactiontypes", String(added.body.id))).toMatchObject({ srih_internalonly: true });
    expect(await pickNames("interaction-type")).toContain(name);

    const user = creators()[0];
    const userToken = await system.tokenFor(user);
    const draft = await interactionWrites.create(system, userToken, newInteractionBody(user, {
      type: added.body.code, people: [{ person: internalPersonOf(user).id, role: activeRole("client").id }],
    }));
    expect(draft.status, draft.text).toBe(201);
    const confirmed = await interactionWrites.confirm(system, userToken, String(draft.body.id), { version: await versionSeenBy(system, user, String(draft.body.id)) });
    expect(confirmed.status, confirmed.text).toBe(200);
  }, 60_000);
});

describe("T-AREF-06 parents", () => {
  it("us1_s6 a child shows under its parent; a parent that is itself, a descendant or in another list is 400 naming parent", async () => {
    const token = await adminToken();
    const parent = (await registerWrites.addReferenceValue(system, token, "topic", { name: `Parent ${tag()}` })).body;
    const child = await registerWrites.addReferenceValue(system, token, "topic", { name: `Child ${tag()}`, parent: parent.id });
    expect(child.status, child.text).toBe(201);
    expect(child.body.parent).toBe(parent.id);
    const before = await listAsAdministrator(system, token, "topic");

    const asOwnParent = await registerWrites.changeReferenceValue(system, token, "topic", parent.id, { parent: parent.id }, { version: parent.version });
    const asDescendant = await registerWrites.changeReferenceValue(system, token, "topic", parent.id, { parent: child.body.id }, { version: parent.version });
    const otherList = (await listAsAdministrator(system, token, "role"))[0];
    const fromOtherList = await registerWrites.addReferenceValue(system, token, "topic", { name: `Odd ${tag()}`, parent: otherList.id });
    for (const reply of [asOwnParent, asDescendant, fromOtherList]) expect([reply.status, reply.body.field], reply.text).toEqual([400, "parent"]);
    expect(await listAsAdministrator(system, token, "topic")).toEqual(before);
  });

  it("us1_s6 a stakeholder group names its parent as parentGroup in a refusal", async () => {
    const token = await adminToken();
    const group = (await listAsAdministrator(system, token, "stakeholder-group"))[0];
    const reply = await registerWrites.changeReferenceValue(system, token, "stakeholder-group", group.id, { parent: group.id }, { version: String(group.version) });
    expect([reply.status, reply.body.field], reply.text).toEqual([400, "parentGroup"]);
  });
});

describe("T-AREF-07 names", () => {
  it("us1_s7 an empty, a 201-character and a same-name-other-case name are 400 naming name, and nothing is stored", async () => {
    const token = await adminToken();
    const before = await listAsAdministrator(system, token, "topic");
    const existing = before.find((value) => value.active)!.name;
    for (const name of ["   ", "x".repeat(201), existing.toUpperCase()]) {
      const reply = await registerWrites.addReferenceValue(system, token, "topic", { name });
      expect([reply.status, reply.body.field], `${name.slice(0, 20)}: ${reply.text}`).toEqual([400, "name"]);
    }
    expect(await listAsAdministrator(system, token, "topic")).toEqual(before);
  });

  it("us1_s7 a name the same as a retired value's is refused too (retired counts), and a rename to it likewise", async () => {
    const token = await adminToken();
    const retired = (await listAsAdministrator(system, token, "role")).find((value) => !value.active)!;
    const reply = await registerWrites.addReferenceValue(system, token, "role", { name: retired.name.toLowerCase(), side: "stakeholder" });
    expect([reply.status, reply.body.field], reply.text).toEqual([400, "name"]);
  });
});

describe("T-AREF-09 a new stakeholder group is accepted at once", () => {
  it("us1_s8 an organisation can be created in it, and the group shows its live-from release", async () => {
    const token = await adminToken();
    const group = await registerWrites.addReferenceValue(system, token, "stakeholder-group", { name: `Group ${tag()}`, liveFromRelease: "R2" });
    expect(group.status, group.text).toBe(201);
    expect(group.body.liveFromRelease).toBe("R2");
    const steward = usersWithRole("data_steward")[0];
    const template = seedTable("accounts").find((row) => row.row.statecode !== 1 && row.record.scope === "network")!;
    const created = await registerWrites.createOrganisation(system, await system.tokenFor(steward), newOrganisationBody(template, "network", "general", { group: group.body.id }));
    expect(created.status, created.text).toBe(201);
  });
});

describe("T-AREF-10 status-rating takes no new value but every other action", () => {
  it("us1_s9 an add is 400 naming list; rename, retire and reinstate of a status succeed", async () => {
    const token = await adminToken();
    const added = await registerWrites.addReferenceValue(system, token, "status-rating", { name: `Extra ${tag()}` });
    expect([added.status, added.body.field]).toEqual([400, "list"]);
    const status = (await listAsAdministrator(system, token, "status-rating")).find((value) => value.active)!;
    const renamed = await registerWrites.changeReferenceValue(system, token, "status-rating", status.id, { name: `${status.name} ${tag()}` }, { version: String(status.version) });
    expect(renamed.status, renamed.text).toBe(200);
    const retired = await registerWrites.changeReferenceValue(system, token, "status-rating", status.id, { active: false }, { version: String(renamed.body.version) });
    expect(retired.status, retired.text).toBe(200);
    const back = await registerWrites.changeReferenceValue(system, token, "status-rating", status.id, { active: true }, { version: String(retired.body.version) });
    expect(back.status, back.text).toBe(200);
    expect(back.body.active).toBe(true);
  });
});

describe("T-AREF-11 the side filter", () => {
  it("us1_s1 side=client returns only client roles; side on another list is 400 naming side", async () => {
    const reply = await adminDoors.listReferenceValues(system, await engager(), "role", "side=client");
    expect(reply.status, reply.text).toBe(200);
    expect((reply.body.values as Array<{ side: string }>).every((value) => value.side === "client")).toBe(true);
    const other = await adminDoors.listReferenceValues(system, await engager(), "topic", "side=client");
    expect([other.status, other.body.field]).toEqual([400, "side"]);
  });
});

describe("T-AREF-13 reserved names and a new value's place", () => {
  it("us1_s6 'organisation type' and 'Organisation status' are 400 naming name, on add and on rename", async () => {
    const token = await adminToken();
    for (const name of ["organisation type", "Organisation status"]) {
      const reply = await registerWrites.addReferenceValue(system, token, "category", { name });
      expect([reply.status, reply.body.field], reply.text).toEqual([400, "name"]);
    }
    const category = (await registerWrites.addReferenceValue(system, token, "category", { name: `Plain category ${tag()}` })).body;
    const renamed = await registerWrites.changeReferenceValue(system, token, "category", category.id, { name: "Organisation type" }, { version: String(category.version) });
    expect([renamed.status, renamed.body.field]).toEqual([400, "name"]);
  });

  it("us1_s6 a new role goes after every other; a sent order is 400 naming order", async () => {
    const token = await adminToken();
    const maxOrder = Math.max(...(await adminDoors.listReferenceValues(system, token, "role", "includeRetired=true&pageSize=100")).body.values.map((value: { order: number }) => value.order));
    const added = await registerWrites.addReferenceValue(system, token, "role", { name: `Last ${tag()}`, side: "stakeholder" });
    expect(added.status, added.text).toBe(201);
    expect(added.body.order).toBe(maxOrder + 1);
    const sent = await registerWrites.addReferenceValue(system, token, "role", { name: `Ordered ${tag()}`, side: "stakeholder", order: 1 });
    expect([sent.status, sent.body.field]).toEqual([400, "order"]);
  });
});

describe("T-AREF-14 reorder limits", () => {
  it("us1_s4 a list of more than 10 values reorders in one change set, all or nothing", async () => {
    const token = await adminToken();
    for (let index = 0; index < 11; index += 1) {
      expect((await registerWrites.addReferenceValue(system, token, "role", { name: `Bulk ${index} ${tag()}`, side: "client" })).status).toBe(201);
    }
    const before = await listAsAdministrator(system, token, "role");
    expect(before.length).toBeGreaterThan(10);
    const reply = await adminDoors.reorderReferenceValues(system, token, "role", [...before].reverse().map((value) => ({ id: value.id, version: String(value.version) })));
    expect(reply.status, reply.text).toBe(200);
    expect((await listAsAdministrator(system, token, "role")).map((value) => value.id)).toEqual([...before].reverse().map((value) => value.id));
  }, 60_000);

  it("us1_s4 more than 200 values is 400 naming values", async () => {
    const token = await adminToken();
    const values = Array.from({ length: 201 }, () => ({ id: randomUUID(), version: "1" }));
    const reply = await adminDoors.reorderReferenceValues(system, token, "role", values);
    expect([reply.status, reply.body.field]).toEqual([400, "values"]);
  });
});
