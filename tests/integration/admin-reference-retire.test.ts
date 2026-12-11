// F-034 T019 (T-ARET-01 to -07; FR-005, FR-006, FR-007, US2-s1 to s7): retiring and reinstating reference values on the
// started system. A retired value leaves every pick list, stays on the records that hold it (marked retired), is refused
// on a new record, and is never deleted. Written before the doors change (T020), so each case fails first. The names
// added here are invented test data. The mock's own no-delete rule (RS-25) is tested in admin-records-mock-rules.test.ts.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callBackend } from "../helpers/record-doors";
import { adminDoors, listAsAdministrator, usersWithRole } from "../support/admin-doors";
import { creators, interactionWrites, newInteractionBody } from "../support/interaction-writes";
import { keyEntries, registerDoors, seedTable } from "../support/register-doors";
import { newOrganisationBody, registerWrites } from "../support/register-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const tag = () => randomUUID().slice(0, 8);
const adminToken = () => system.tokenFor(usersWithRole("hub_administrator")[0]);
const engagerToken = () => system.tokenFor(usersWithRole("engager")[0]);

/** Adds a value as the administrator and returns it, so a case retires its own value and never another case's. */
async function addValue(list: string, body: Record<string, unknown> = {}) {
  const reply = await registerWrites.addReferenceValue(system, await adminToken(), list, { name: `Retire me ${tag()}`, ...body });
  expect(reply.status, reply.text).toBe(201);
  return reply.body as { id: string; name: string; version: string; code?: string };
}

async function retire(list: string, value: { id: string; version: string | number }) {
  const reply = await registerWrites.changeReferenceValue(system, await adminToken(), list, value.id, { active: false }, { version: String(value.version) });
  expect(reply.status, reply.text).toBe(200);
  return reply.body as { id: string; version: string; active: boolean };
}

describe("T-ARET-01 a retired value leaves every pick list and stays shown on what holds it", () => {
  it("us2_s1 a retired role is not in the administrator's or an engager's pick list", async () => {
    const role = await addValue("role", { side: "stakeholder" });
    await retire("role", role);
    for (const token of [await adminToken(), await engagerToken()]) {
      const reply = await adminDoors.listReferenceValues(system, token, "role", "pageSize=100");
      expect((reply.body.values as Array<{ id: string }>).some((value) => value.id === role.id)).toBe(false);
    }
    const all = await listAsAdministrator(system, await adminToken(), "role");
    expect(all.find((value) => value.id === role.id)?.active).toBe(false);
  });

  it("us2_s1 the seeded retired role is marked retired on the person who holds it", async () => {
    // The register's own answer key names a person whose retired role a seeded user sees (F-014 FR-030 item 11).
    const entry = keyEntries().find((candidate) => candidate.rolesSeen?.roles.some((role) => role.retired))!;
    const retiredRole = entry.rolesSeen!.roles.find((role) => role.retired)!;
    const page = await registerDoors.getPersonRecord(system, await system.tokenFor(entry.seededUser), entry.rolesSeen!.person);
    expect(page.status, page.text).toBe(200);
    const seen = (page.body.rolesSeen ?? []) as Array<{ roleId: string; retired: boolean }>;
    expect(seen.find((role) => role.roleId === retiredRole.roleId)).toMatchObject({ retired: true });
    // And the retired role is still in the administrator's full list, marked retired.
    const all = await listAsAdministrator(system, await adminToken(), "role");
    expect(all.find((value) => value.id === retiredRole.roleId)?.active).toBe(false);
  });
});

describe("T-ARET-02 a retired value is refused on a new record, and nothing is stored", () => {
  it("us2_s2 a stakeholder group, an organisation type and an organisation status are 400 naming the field", async () => {
    const steward = await system.tokenFor(usersWithRole("data_steward")[0]);
    const template = seedTable("accounts").find((row) => row.row.statecode !== 1 && row.record.scope === "network")!;
    const group = await addValue("stakeholder-group");
    const type = await addValue("organisation-type");
    const status = await addValue("organisation-status");
    await Promise.all([retire("stakeholder-group", group), retire("organisation-type", type), retire("organisation-status", status)]);
    const before = system.records.readRows("srih_accounts").length;
    for (const [field, id] of [["group", group.id], ["organisationType", type.id], ["organisationStatus", status.id]] as const) {
      const reply = await registerWrites.createOrganisation(system, steward, newOrganisationBody(template, "network", "general", { [field]: id }));
      expect([reply.status, reply.body.field], `${field}: ${reply.text}`).toEqual([400, field]);
    }
    expect(system.records.readRows("srih_accounts").length).toBe(before);
  });

  it("us2_s2 a retired interaction type and a retired topic are 400 on a new interaction; nothing is stored", async () => {
    const type = await addValue("interaction-type");
    const topic = await addValue("topic");
    await Promise.all([retire("interaction-type", type), retire("topic", topic)]);
    const user = creators()[0];
    const token = await system.tokenFor(user);
    const before = system.records.readRows("srih_interactions").length;
    const byType = await interactionWrites.create(system, token, newInteractionBody(user, { type: type.code }));
    const byTopic = await interactionWrites.create(system, token, newInteractionBody(user, { topics: [topic.id] }));
    expect([byType.status, byType.body.field], byType.text).toEqual([400, "type"]);
    expect([byTopic.status, byTopic.body.field], byTopic.text).toEqual([400, "topics"]);
    expect(system.records.readRows("srih_interactions").length).toBe(before);
  }, 60_000);

  it("us2_s2 a retired sentiment is refused on a new interaction (RS-26)", async () => {
    const sentiment = (await listAsAdministrator(system, await adminToken(), "sentiment")).find((value) => value.active)!;
    const retired = await retire("sentiment", sentiment);
    const code = String((await adminDoors.listReferenceValues(system, await adminToken(), "sentiment", "includeRetired=true")).body.values.find((value: { id: string }) => value.id === sentiment.id).code);
    const user = creators()[0];
    const reply = await interactionWrites.create(system, await system.tokenFor(user), newInteractionBody(user, { sentiment: code }));
    expect(reply.status, reply.text).toBe(400);
    // Put the scale back so the cases after this one meet the seeded scale.
    const back = await registerWrites.changeReferenceValue(system, await adminToken(), "sentiment", sentiment.id, { active: true }, { version: retired.version });
    expect(back.status, back.text).toBe(200);
  }, 60_000);
});

describe("T-ARET-03 a record that holds a retired value keeps it when another field changes", () => {
  it("us2_s3 an interaction of a retired type can change its subject and keeps the type", async () => {
    const type = await addValue("interaction-type");
    const user = creators()[0];
    const token = await system.tokenFor(user);
    const created = await interactionWrites.create(system, token, newInteractionBody(user, { type: type.code }));
    expect(created.status, created.text).toBe(201);
    await retire("interaction-type", type);
    const read = await interactionWrites.get(system, token, String(created.body.id));
    const changed = await interactionWrites.update(system, token, String(created.body.id), { subject: `Changed ${tag()}` }, { version: String(read.body.version) });
    expect(changed.status, changed.text).toBe(200);
    expect((await interactionWrites.get(system, token, String(created.body.id))).body.type).toMatchObject({ code: type.code, retired: true });
  }, 60_000);
});

describe("T-ARET-04 reinstate", () => {
  it("us2_s4 a reinstated topic is back in the pick list, and the log holds one entry with active false then true", async () => {
    const topic = await addValue("topic");
    const retired = await retire("topic", topic);
    const back = await registerWrites.changeReferenceValue(system, await adminToken(), "topic", topic.id, { active: true }, { version: retired.version });
    expect(back.status, back.text).toBe(200);
    const pick = await adminDoors.listReferenceValues(system, await engagerToken(), "topic", "pageSize=100");
    expect((pick.body.values as Array<{ id: string }>).some((value) => value.id === topic.id)).toBe(true);
    const period = `from=${new Date(Date.now() - 86_400_000).toISOString()}&to=${new Date(Date.now() + 86_400_000).toISOString()}&pageSize=100`;
    const log = await callBackend(system, await system.tokenFor(usersWithRole("compliance_reviewer")[0]), "GET", `/api/v1/access-log/entries?${period}`);
    const entries = (log.body.entries as Array<Record<string, unknown>>).filter((entry) => (entry.recordIds as string[] | undefined)?.includes(topic.id) && entry.oldValue !== undefined);
    const reinstated = entries.find((entry) => String(entry.newValue).includes('"active":true'));
    expect(reinstated, JSON.stringify(entries)).toBeDefined();
    expect(String(reinstated!.oldValue)).toContain('"active":false');
  });
});

describe("T-ARET-05 nothing is deleted", () => {
  it("us2_s5 a DELETE on a value door is refused on every route and the value stays", async () => {
    const value = await addValue("topic");
    const token = await adminToken();
    for (const path of [`/api/v1/register/reference-values/topic/${value.id}`, "/api/v1/register/reference-values/topic"]) {
      const reply = await callBackend(system, token, "DELETE", path, {});
      expect([404, 405], `${path}: ${reply.status}`).toContain(reply.status);
    }
    expect(system.records.readRow("srih_topics", value.id)).toBeDefined();
  });

  it("us2_s5 the connector port declares no delete operation", () => {
    const port = readFileSync("connectors/record-store/port.ts", "utf8");
    expect(port).not.toMatch(/\bdeleteRecord\b|\bremoveRecord\b/);
  });
});

describe("T-ARET-06 the last active value and the last active role of a side", () => {
  it("us2_s6 retiring every organisation status but the last is allowed, the last is 400 naming active", async () => {
    const token = await adminToken();
    const values = (await listAsAdministrator(system, token, "organisation-status")).filter((value) => value.active);
    let version = new Map(values.map((value) => [value.id, String(value.version)]));
    let last: string | undefined;
    for (const [index, value] of values.entries()) {
      const reply = await registerWrites.changeReferenceValue(system, token, "organisation-status", value.id, { active: false }, { version: version.get(value.id)! });
      if (index < values.length - 1) {
        expect(reply.status, reply.text).toBe(200);
        version = new Map(version).set(value.id, String(reply.body.version));
      } else {
        last = value.id;
        expect([reply.status, reply.body.field], reply.text).toEqual([400, "active"]);
      }
    }
    expect((await listAsAdministrator(system, token, "organisation-status")).find((value) => value.id === last)?.active).toBe(true);
  });

  it("us2_s6 the last active stakeholder-side role cannot be retired, though client roles exist", async () => {
    const token = await adminToken();
    const roles = (await listAsAdministrator(system, token, "role")).filter((value) => value.active);
    const sides = new Map(((await adminDoors.listReferenceValues(system, token, "role", "includeRetired=true&pageSize=100")).body.values as Array<{ id: string; side: string }>).map((value) => [value.id, value.side]));
    const stakeholderRoles = roles.filter((value) => sides.get(value.id) === "stakeholder");
    let outcome: { status: number; field?: string } | undefined;
    for (const role of stakeholderRoles) {
      const reply = await registerWrites.changeReferenceValue(system, token, "role", role.id, { active: false }, { version: String(role.version) });
      outcome = { status: reply.status, field: reply.body?.field };
    }
    expect(outcome).toEqual({ status: 400, field: "active" });
  });
});

describe("T-ARET-07 a retired status rating", () => {
  it("us2_s7 retiring a status takes it out of the pick list; the assessments that hold it keep the code", async () => {
    const token = await adminToken();
    const strong = (await listAsAdministrator(system, token, "status-rating")).find((value) => value.name === "Strong")!;
    const heldBefore = system.records.readRows("srih_assessments").filter((row) => row.srih_statusrating === "strong").length;
    const retired = await retire("status-rating", strong);
    expect(retired.active).toBe(false);
    const pick = await adminDoors.listReferenceValues(system, await engagerToken(), "status-rating", "pageSize=100");
    expect((pick.body.values as Array<{ id: string }>).some((value) => value.id === strong.id)).toBe(false);
    expect(system.records.readRows("srih_assessments").filter((row) => row.srih_statusrating === "strong").length).toBe(heldBefore);
  });
});
