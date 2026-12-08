// F-016 T032 (TS-23, TS-26, SC-009; FR-026, FR-027, FS-INT-01, FS-DM-06, FS-ADM-01, FS-ADM-02, BRU-09): the interaction
// types (the setting `interaction.types`) and the topics (the `topic` reference list) on the started system.
// - The hub administrator adds a type through the setting door and the next create may use it, with no restart.
// - A retired type or topic is refused on a new choice (400 `retired_value`), and an interaction that holds it still
//   shows it, marked retired, and its type is still offered by the timeline's filters.
// - Every other role is refused 403 on the setting and on the `topic` list, and what was stored is unchanged.
// - An invalid `interaction.types` value (a duplicate code, a used code removed, 41 types) is 400 naming `value`.
// - The `topic` list takes add, retire and list by the administrator through F-014's reference-value doors.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionDoors } from "../support/interaction-doors";
import { activeRole, creators, DEFAULT_TYPE_CODES, externalPersonOf, interactionWrites, newInteractionBody, storedLinksOf } from "../support/interaction-writes";
import { allReferenceValues, sweepProfilePath } from "../support/register-doors";
import { oneUserPerRoleSet, registerWrites } from "../support/register-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const administrator = () => seededUsers().find((user) => user.roles.includes("hub_administrator"))!.hubUserId;
const adminToken = () => system.tokenFor(administrator());
const aCreator = () => creators()[0];
const tag = () => randomUUID().slice(0, 8);

interface TypeSetting { code: string; name: string; internalOnly: boolean; active: boolean }
const KEY = "interaction.types";

/**
 * The list as the setting row holds it now, with the version a change must send. The access settings door's reply is the
 * seven access settings and no more (F-006 contract), so the row is read from the records mock past every rule, as a test.
 */
async function readTypes(): Promise<{ types: TypeSetting[]; version: string }> {
  const row = system.records.readRows("srih_settings").find((candidate) => candidate.srih_key === KEY)!;
  const version = system.records.readVersion("srih_settings", String(row.srih_settingid))!;
  return { types: JSON.parse(String(row.srih_value)) as TypeSetting[], version };
}

/** PUT of a whole new list, as the given user, on the version the administrator last read. */
async function putTypes(token: string, types: unknown, version: string) {
  return callBackend(system, token, "PUT", `/api/v1/access/settings/${KEY}`, { body: { value: types }, headers: { "if-match": version, "idempotency-key": randomUUID() } });
}

const newType = (code: string, active = true): TypeSetting => ({ code, name: `Type ${code}`, internalOnly: false, active });

describe("TS-23 the administrator adds a type, usable at once (FR-026, FS-INT-01)", () => {
  it("fr_026 the setting is readable by the administrator and holds the six defaults", async () => {
    const { types } = await readTypes();
    for (const code of DEFAULT_TYPE_CODES) expect(types.map((type) => type.code)).toContain(code);
  });

  it("fr_026 a type added through the setting door is accepted by the next create, with no restart", async () => {
    const { types, version } = await readTypes();
    const code = `site-visit-${tag()}`;
    const saved = await putTypes(await adminToken(), [...types, newType(code)], version);
    expect(saved.status, saved.text).toBe(200);
    const user = aCreator();
    const created = await interactionWrites.create(system, await system.tokenFor(user), newInteractionBody(user, { type: code }));
    expect(created.status, created.text).toBe(201);
    const read = await interactionWrites.get(system, await system.tokenFor(user), String(created.body.id));
    expect(read.body.type).toEqual({ code, name: `Type ${code}`, retired: false });
  });
});

describe("TS-23 a retired type (FR-026, BRU-09)", () => {
  it("fr_026 a retired type is refused on a new choice, and an interaction that holds it still shows it and can be filtered by it", async () => {
    const user = aCreator();
    const userToken = await system.tokenFor(user);
    const code = `old-way-${tag()}`;
    const first = await readTypes();
    expect((await putTypes(await adminToken(), [...first.types, newType(code)], first.version)).status).toBe(200);
    const body = newInteractionBody(user, { type: code });
    const held = await interactionWrites.create(system, userToken, body);
    expect(held.status, held.text).toBe(201);

    const second = await readTypes();
    const retiredList = second.types.map((type) => (type.code === code ? { ...type, active: false } : type));
    expect((await putTypes(await adminToken(), retiredList, second.version)).status).toBe(200);

    const refusedNow = await interactionWrites.create(system, userToken, newInteractionBody(user, { type: code }));
    // `retired_value` is a bad request the door names by field, as the register's doors do (F-014 register-problems.ts).
    expect([refusedNow.status, refusedNow.body.field]).toEqual([400, "type"]);

    const page = await interactionWrites.get(system, userToken, String(held.body.id));
    expect(page.body.type).toMatchObject({ code, retired: true });
    const person = (body.people as Array<{ person: string }>)[0].person;
    const choices = await interactionDoors.getFilterChoices(system, userToken, { recordType: "person", recordId: person });
    expect(choices.status, choices.text).toBe(200);
    expect((choices.body.types as Array<{ code: string; retired: boolean }>).find((type) => type.code === code)).toMatchObject({ retired: true });
  });
});

describe("TS-23 an invalid value is refused (FR-026)", () => {
  it("fr_026 a duplicate code and 41 types are each 400 naming value, and the list is unchanged", async () => {
    const before = await readTypes();
    const token = await adminToken();
    const duplicate = [...before.types, { ...before.types[0] }];
    const tooMany = Array.from({ length: 41 }, (_, index) => newType(`type-${index}`));
    for (const [what, value] of [["duplicate", duplicate], ["41 types", tooMany]] as const) {
      const reply = await putTypes(token, value, before.version);
      expect([reply.status, reply.body.field], `${what}: ${reply.text}`).toEqual([400, "value"]);
    }
    expect(await readTypes()).toEqual(before);
  });

  it("fr_026 a used code removed is 400 naming value, and the list is unchanged", async () => {
    const before = await readTypes();
    // "meeting" is held by seeded interactions, so a list without it drops a code in use.
    const usedRemoved = before.types.filter((type) => type.code !== "meeting");
    const reply = await putTypes(await adminToken(), usedRemoved, before.version);
    // If the door wrongly accepted it, put the list back so the cases after this one still mean what they say.
    if (reply.status === 200) await putTypes(await adminToken(), before.types, String(reply.body.version));
    expect([reply.status, reply.body.field], reply.text).toEqual([400, "value"]);
    expect((await readTypes()).types).toEqual(before.types);
  });
});

describe("TS-23 every other role is refused (FR-026, FS-ADM-02)", () => {
  it("fr_026 the setting and the topic list are 403 for each role set but the administrator, and nothing changes", async () => {
    const before = await readTypes();
    const topicsBefore = await allReferenceValues(system, await adminToken(), "topic", true);
    const others = oneUserPerRoleSet().filter((id) => !seededUsers().find((user) => user.hubUserId === id)!.roles.includes("hub_administrator"));
    expect(others.length).toBeGreaterThan(0);
    for (const id of others) {
      const token = await system.tokenFor(id);
      const type = await putTypes(token, [...before.types, newType(`refused-${tag()}`)], before.version);
      expect(type.status, `${id} setting: ${type.text}`).toBe(403);
      const topic = await registerWrites.addReferenceValue(system, token, "topic", { name: `Refused topic ${tag()}` });
      expect([topic.status, topic.body.type], `${id} topic: ${topic.text}`).toEqual([403, "urn:srih:problem:not_allowed"]);
    }
    expect(await readTypes()).toEqual(before);
    expect(await allReferenceValues(system, await adminToken(), "topic", true)).toEqual(topicsBefore);
  });
});

describe("TS-26 the topic list (FR-027, FS-DM-06, BRU-09)", () => {
  it("fr_027 the administrator adds a topic, it is listed and the next create may use it", async () => {
    const token = await adminToken();
    const name = `Added topic ${tag()}`;
    const added = await registerWrites.addReferenceValue(system, token, "topic", { name });
    expect(added.status, added.text).toBe(201);
    expect(added.body).toMatchObject({ list: "topic", name, active: true });
    expect((await allReferenceValues(system, token, "topic", false)).some((value) => value.id === added.body.id)).toBe(true);
    const user = aCreator();
    const created = await interactionWrites.create(system, await system.tokenFor(user), newInteractionBody(user, { topics: [added.body.id] }));
    expect(created.status, created.text).toBe(201);
  });

  it("fr_027 a retired topic leaves the default list, stays with includeRetired, is refused on a new choice and is still shown where held", async () => {
    const token = await adminToken();
    const added = (await registerWrites.addReferenceValue(system, token, "topic", { name: `To retire ${tag()}` })).body;
    const user = aCreator();
    const userToken = await system.tokenFor(user);
    const held = await interactionWrites.create(system, userToken, newInteractionBody(user, { topics: [added.id] }));
    expect(held.status, held.text).toBe(201);

    const retired = await registerWrites.changeReferenceValue(system, token, "topic", added.id, { active: false }, { version: added.version });
    expect(retired.status, retired.text).toBe(200);
    expect((await allReferenceValues(system, token, "topic", false)).some((value) => value.id === added.id)).toBe(false);
    expect((await allReferenceValues(system, token, "topic", true)).find((value) => value.id === added.id)?.active).toBe(false);

    const refusedNow = await interactionWrites.create(system, userToken, newInteractionBody(user, { topics: [added.id] }));
    expect([refusedNow.status, refusedNow.body.field]).toEqual([400, "topics"]);
    const page = await interactionWrites.get(system, userToken, String(held.body.id));
    expect(page.body.topics).toEqual([{ id: added.id, name: added.name, retired: true }]);
  });

  it("fr_027 a value of another list is not a topic: the same 404 as a missing one", async () => {
    const token = await adminToken();
    const role = (await registerWrites.addReferenceValue(system, token, "role", { name: `Not a topic ${tag()}` })).body;
    const wrong = await registerWrites.changeReferenceValue(system, token, "topic", role.id, { name: "x" }, { version: role.version });
    expect(wrong.status).toBe(404);
  });
});

// ----- T048: a retired role or topic already held is no new choice (FR-015, FR-027, Story 9 scenario 2) -----

/** Adds a value to a reference list, as the administrator does. A role added here is stakeholder side. */
async function addedValue(list: "role" | "topic"): Promise<{ id: string; version: string }> {
  const added = await registerWrites.addReferenceValue(system, await adminToken(), list, { name: `Held ${list} ${tag()}` });
  expect(added.status, added.text).toBe(201);
  return { id: String(added.body.id), version: String(added.body.version) };
}

async function retire(list: "role" | "topic", value: { id: string; version: string }) {
  const retired = await registerWrites.changeReferenceValue(system, await adminToken(), list, value.id, { active: false }, { version: value.version });
  expect(retired.status, retired.text).toBe(200);
}

describe("T048 an interaction that holds a retired role or topic can still be changed (FR-015, FR-027)", () => {
  it("fr_027 a new list of topics keeps the retired one held, and takes no retired one that is newly chosen", async () => {
    const held = await addedValue("topic");
    const other = await addedValue("topic");
    const user = aCreator();
    const token = await system.tokenFor(user);
    const created = await interactionWrites.create(system, token, newInteractionBody(user, { topics: [held.id] }));
    expect(created.status, created.text).toBe(201);
    const id = String(created.body.id);
    const version = String(created.body.version);
    await retire("topic", held);
    await retire("topic", other);

    const refusedNew = await interactionWrites.update(system, token, id, { topics: [held.id, other.id] }, { version });
    expect([refusedNew.status, refusedNew.body.field], refusedNew.text).toEqual([400, "topics"]);

    const added = await addedValue("topic");
    const changed = await interactionWrites.update(system, token, id, { topics: [held.id, added.id] }, { version });
    expect(changed.status, changed.text).toBe(200);
    const page = await interactionWrites.get(system, token, id);
    expect((page.body.topics as Array<{ id: string }>).map((topic) => topic.id).sort()).toEqual([held.id, added.id].sort());
  });

  it("fr_015 a new list of people keeps the retired role held, and gives it to nobody new", async () => {
    const role = await addedValue("role");
    const user = aCreator();
    const token = await system.tokenFor(user);
    const first = externalPersonOf(user);
    const second = externalPersonOf(user, [first.id]);
    const [, internal] = newInteractionBody(user).people as Array<{ person: string; role: string }>;
    const held = { person: first.id, role: role.id };
    const created = await interactionWrites.create(system, token, newInteractionBody(user, { people: [held, internal] }));
    expect(created.status, created.text).toBe(201);
    const id = String(created.body.id);
    const version = String(created.body.version);
    await retire("role", role);

    const toAnother = await interactionWrites.update(system, token, id, { people: [held, internal, { person: second.id, role: role.id }] }, { version });
    expect([toAnother.status, toAnother.body.field], toAnother.text).toEqual([400, "people"]);

    const people = [held, internal, { person: second.id, role: activeRole("stakeholder").id }];
    const changed = await interactionWrites.update(system, token, id, { people }, { version });
    expect(changed.status, changed.text).toBe(200);
    const holders = storedLinksOf(system, id).filter((link) => link.state !== "archived" && link.role === role.id).map((link) => link.person);
    expect(holders).toEqual([first.id]);
  });
});
