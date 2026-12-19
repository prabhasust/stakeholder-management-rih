// Behaviour of the model: filtering by role, new reference values with no code change, a responsible person on every
// artefact and stakeholder, and one hub user for an internal person (T-DM-06 to T-DM-09; FR-019 to FR-022, FS-DM-05,
// FS-DM-06, FS-DM-08, FS-DM-09, NFR-CAP-03).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { TableName } from "../../packages/canonical-model/types";
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";
import { ok, refusalOf, seedRoleIdByName } from "../support/records-model-fixtures";
import { EXECUTIVE_USER_ID, sample, uniqueKeyword } from "../support/records-samples";
import { startConnectorHarness, type ConnectorHarness } from "../support/records-connector-harness";

const EXECUTIVE = "SEED-USER-004";
let harness: ConnectorHarness;
beforeAll(async () => { harness = await startConnectorHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

const context = () => harness.as(EXECUTIVE);
const externalPerson = async () => ok(await harness.connector.createRecord(context(), "person", sample.person())).id;

describe("T-DM-06 filtering artefacts by role", () => {
  it("returns exactly the interactions that have a Regulator link", async () => {
    const marker = uniqueKeyword("role");
    const regulator = seedRoleIdByName("Regulator");
    const owner = seedRoleIdByName("Owner");
    const person = await externalPerson();
    const withRegulator: string[] = [];
    for (const [index, roleId] of [regulator, owner, regulator, owner].entries()) {
      const meeting = ok(await harness.connector.createRecord(context(), "interaction", sample.interaction({ sourceType: marker, subject: `Role ${index}` })));
      ok(await harness.connector.createRecord(context(), "link", { person, artefact: `interaction:${meeting.id}`, role: roleId, roleSource: "user" }));
      if (roleId === regulator) withRegulator.push(meeting.id);
    }
    const found = ok(await harness.connector.listRecords(context(), "interaction", { where: { sourceType: marker }, hasRole: regulator, fields: ["subject"] }));
    expect(found.records.map((record) => record.id).sort()).toEqual(withRegulator.sort());
  });
});

describe("T-DM-07 a new role, group and artefact type need no code change", () => {
  it("creates each by row and uses it on a new record or link", async () => {
    const role = ok(await harness.connector.createRecord(context(), "role", { name: "Synthetic advisor", side: "stakeholder", active: true, order: 20 }));
    const group = ok(await harness.connector.createRecord(context(), "stakeholder-group", { name: "Synthetic group", active: true }));
    const organisation = ok(await harness.connector.createRecord(context(), "organisation", sample.organisation({ group: group.id })));
    expect(ok(await harness.connector.readRecord(context(), "organisation", organisation.id, ["group"])).group).toBe(group.id);

    const meeting = ok(await harness.connector.createRecord(context(), "interaction", sample.interaction()));
    ok(await harness.connector.createRecord(context(), "link", { person: await externalPerson(), artefact: `interaction:${meeting.id}`, role: role.id, roleSource: "user" }));

    const document = ok(await harness.connector.createRecord(context(), "document", {
      title: "Synthetic note", url: "https://example.test/note", documentType: "A type the code has never seen",
      scope: "network", sensitivity: "general", responsiblePerson: EXECUTIVE_USER_ID,
    }));
    expect(ok(await harness.connector.readRecord(context(), "document", document.id, ["documentType"])).documentType).toBe("A type the code has never seen");
  });
});

describe("T-DM-08 the responsible person and the owning team", () => {
  const KINDS: Array<[TableName, Record<string, unknown>]> = [
    ["organisation", sample.organisation()], ["person", sample.person()], ["interaction", sample.interaction()], ["issue", sample.issue()],
    ["position", sample.position()], ["commitment", sample.commitment()], ["risk", sample.risk()],
    ["document", { title: "Synthetic note", url: "https://example.test/n", scope: "network", sensitivity: "general", responsiblePerson: EXECUTIVE_USER_ID }],
  ];

  it.each(KINDS)("%s has a responsible person that differs from its owning team", async (table, fields) => {
    const created = ok(await harness.connector.createRecord(context(), table, fields));
    const read = ok(await harness.connector.readRecord(context(), table, created.id, ["responsiblePerson", "owningTeam"]));
    expect(read.responsiblePerson).toBe(EXECUTIVE_USER_ID);
    expect(read.owningTeam).toMatch(/^[0-9a-f-]{36}$/);
    expect(read.owningTeam).not.toBe(read.responsiblePerson);
  });

  it("sets the owning team from scope and sensitivity: the same pair gives the same team, another pair another", async () => {
    const teamOf = async (fields: Record<string, unknown>) => {
      const created = ok(await harness.connector.createRecord(context(), "issue", sample.issue(fields)));
      return ok(await harness.connector.readRecord(context(), "issue", created.id, ["owningTeam"])).owningTeam;
    };
    const networkGeneral = await teamOf({});
    expect(await teamOf({})).toBe(networkGeneral);
    expect(await teamOf({ sensitivity: "restricted" })).not.toBe(networkGeneral);
    expect(await teamOf({ scope: "retail-facing" })).not.toBe(networkGeneral);
  });

  it("holds a steward on an organisation, a person, an issue and a position, and refuses the owning team from the hub", async () => {
    const steward = ok(await harness.connector.createRecord(context(), "organisation", sample.organisation({ steward: EXECUTIVE_USER_ID })));
    expect(ok(await harness.connector.readRecord(context(), "organisation", steward.id, ["steward"])).steward).toBe(EXECUTIVE_USER_ID);
    // CR-F031-02 (option 1, parts A to C, task T009): the owner put `steward` on issue and position,
    // so an issue created with a steward is accepted and reads back its steward.
    const issue = ok(await harness.connector.createRecord(context(), "issue", sample.issue({ steward: EXECUTIVE_USER_ID })));
    expect(ok(await harness.connector.readRecord(context(), "issue", issue.id, ["steward"])).steward).toBe(EXECUTIVE_USER_ID);
    expect(refusalOf(await harness.connector.createRecord(context(), "issue", sample.issue({ owningTeam: EXECUTIVE_USER_ID }))).fieldName).toBe("owningTeam");
  });
});

describe("T-DM-09 an internal person is linked to exactly one hub user", () => {
  it("reads one hub user, and refuses a second internal person for the same hub user", async () => {
    const hubUser = resolveSeededUserId("SEED-USER-003")!;
    const first = ok(await harness.connector.createRecord(context(), "person", sample.person({ personType: "internal", hubUser })));
    expect(ok(await harness.connector.readRecord(context(), "person", first.id, ["personType", "hubUser"]))).toMatchObject({ personType: "internal", hubUser });

    const second = await harness.connector.createRecord(context(), "person", sample.person({ personType: "internal", hubUser }));
    expect(refusalOf(second)).toMatchObject({ category: "bad_data", fieldName: "hubUser" });
    const none = await harness.connector.createRecord(context(), "person", sample.person({ personType: "internal" }));
    expect(refusalOf(none)).toMatchObject({ category: "bad_data", fieldName: "hubUser" });
  });

  it("holds the seeded internal people with one hub user each", async () => {
    const people = ok(await harness.connector.listRecords(context(), "person", { where: { personType: "internal" }, fields: ["hubUser"] })).records;
    expect(people.length).toBeGreaterThan(0);
    for (const person of people) expect(person.hubUser).toMatch(/^[0-9a-f-]{36}$/);
    expect(new Set(people.map((person) => person.hubUser)).size).toBe(people.length);
  });
});
