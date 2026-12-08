// F-023 T074 (TS-18; FR-015, FS-DM-01, FS-DM-04, BRU-09): linking people to a risk, and ending a link, through the
// started system.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { RiskRecordView } from "../../apps/web/src/features/risks/risk-client";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { laidRisk, riskContractErrors, riskLayout } from "../support/risk-doors";
import { addTo, bodyOf, endOn, fieldOf, peopleOf, rolesFor } from "../support/risk-linking";
import { pageOf, storedState, users } from "../support/risk-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => system.records.reset());

const viewOf = async (profile: string, riskId: string) => pageOf(system, await system.tokenFor(users()[profile]), riskId);

describe("TS-18 adding a person (FR-015)", () => {
  it("fr_015 a role of the matching side is saved, for an external and an internal person", async () => {
    const risk = laidRisk("RSK-OWN-ENGAGER");
    const people = peopleOf(system);
    const roles = await rolesFor(system);
    for (const [person, role] of [[people.external, roles.stakeholder], [people.internal, roles.client]] as const) {
      const reply = await addTo(system, "engagerOwner", risk.id, "/people", { person, role: role.id });
      expect(reply.status, reply.text).toBe(201);
      expect(riskContractErrors("RiskRecordView", reply.body)).toEqual([]);
      const added = (reply.body as unknown as RiskRecordView).people.find((link) => link.person.id === person);
      expect(added?.role.id).toBe(role.id);
    }
  });

  it("fs_dm_04 a role of the other side, or a retired role, is refused", async () => {
    const risk = laidRisk("RSK-OWN-ENGAGER");
    const people = peopleOf(system);
    const roles = await rolesFor(system);
    expect(roles.retired, "the pack's retired role").toBeDefined();
    const before = storedState(system);
    expect(fieldOf(await addTo(system, "lead", risk.id, "/people", { person: people.external, role: roles.client.id }))).toEqual([400, "role"]);
    expect(fieldOf(await addTo(system, "lead", risk.id, "/people", { person: people.internal, role: roles.stakeholder.id }))).toEqual([400, "role"]);
    expect(fieldOf(await addTo(system, "lead", risk.id, "/people", { person: people.external, role: roles.retired!.id }))).toEqual([400, "role"]);
    expect(storedState(system)).toBe(before);
  });

  it("bru_09 an old link in a retired role still shows", async () => {
    const roles = await rolesFor(system);
    const risk = riskLayout().risks.find((candidate) => candidate.links.some((link) => link.roleId === roles.retired!.id))!;
    const view = await viewOf("lead", risk.id);
    expect(view.people.some((link) => link.role.id === roles.retired!.id && link.role.retired)).toBe(true);
  });

  it("fr_019 a hidden person and a missing one are refused with one body", async () => {
    const risk = laidRisk("RSK-OWN-ENGAGER");
    const role = (await rolesFor(system)).stakeholder.id;
    const hidden = await addTo(system, "engagerOwner", risk.id, "/people", { person: peopleOf(system).retail, role });
    const missing = await addTo(system, "engagerOwner", risk.id, "/people", { person: randomUUID(), role });
    expect(fieldOf(hidden)).toEqual([400, "person"]);
    expect(bodyOf(hidden)).toEqual(bodyOf(missing));
  });

  it("fr_015 the same person in the same role is not linked twice", async () => {
    const risk = laidRisk("RSK-OWN-ENGAGER");
    const body = { person: peopleOf(system).external, role: (await rolesFor(system)).stakeholder.id };
    expect((await addTo(system, "lead", risk.id, "/people", body)).status).toBe(201);
    const before = storedState(system);
    expect(fieldOf(await addTo(system, "lead", risk.id, "/people", body))).toEqual([400, "link"]);
    expect(storedState(system)).toBe(before);
  });
});

describe("TS-18 who may, and ending (FR-015)", () => {
  async function addedByLead(riskId: string) {
    const person = peopleOf(system).external;
    const reply = await addTo(system, "lead", riskId, "/people", { person, role: (await rolesFor(system)).stakeholder.id });
    expect(reply.status, reply.text).toBe(201);
    return (reply.body as unknown as RiskRecordView).people.find((link) => link.person.id === person)!;
  }

  it("fr_015 the engager who owns the risk ends a link, which is kept as archived", async () => {
    const risk = laidRisk("RSK-OWN-ENGAGER");
    const link = await addedByLead(risk.id);
    const stored = system.records.readRows("srih_stakeholderlinks").length;
    const reply = await endOn(system, "engagerOwner", risk.id, `/people/${link.linkId}`, link.version);
    expect(reply.status, reply.text).toBe(200);
    expect((reply.body as unknown as RiskRecordView).people.map((each) => each.linkId)).not.toContain(link.linkId);
    expect(system.records.readRows("srih_stakeholderlinks")).toHaveLength(stored);
  });

  it("fr_015 an engager who is not the owner may neither add nor end", async () => {
    const risk = laidRisk("RSK-OWN-ENGAGER");
    const link = await addedByLead(risk.id);
    const role = (await rolesFor(system)).stakeholder.id;
    const before = storedState(system);
    expect((await addTo(system, "relOwner", risk.id, "/people", { person: peopleOf(system).external, role })).status).toBe(403);
    expect((await endOn(system, "relOwner", risk.id, `/people/${link.linkId}`, link.version)).status).toBe(403);
    expect(storedState(system)).toBe(before);
  });

  it("fr_009 an archived risk takes no link change", async () => {
    const risk = laidRisk("RSK-ARCHIVED");
    const role = (await rolesFor(system)).stakeholder.id;
    const before = storedState(system);
    expect(fieldOf(await addTo(system, "lead", risk.id, "/people", { person: peopleOf(system).external, role }))).toEqual([400, "state"]);
    expect(fieldOf(await endOn(system, "lead", risk.id, `/people/${randomUUID()}`, "1"))).toEqual([400, "state"]);
    expect(storedState(system)).toBe(before);
  });

  it("fr_015 another record's link is not ended through this risk, and a stale version is refused", async () => {
    const link = await addedByLead(laidRisk("RSK-OWN-ENGAGER").id);
    const other = laidRisk("RSK-OWN-SELEAD");
    const before = storedState(system);
    expect((await endOn(system, "lead", other.id, `/people/${link.linkId}`, link.version)).status).toBe(404);
    expect((await endOn(system, "lead", laidRisk("RSK-OWN-ENGAGER").id, `/people/${link.linkId}`, "999999")).status).toBe(412);
    expect(storedState(system)).toBe(before);
  });
});
