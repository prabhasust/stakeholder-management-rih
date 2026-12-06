// F-014 T025 (TS-24; FR-020, FS-ACC-03, FS-ACC-04, T-03, T-19): a hidden organisation level is never shown.
// The case is the pack's REG-3-2: a user who may open Economic Policy Branch but not the organisation above it.
// - The tree, the parent field, the people list, the unit's page, the stakeholder list's organisation filter and
//   F-013's getRecord, listRecords and searchRecords show exactly what they show with the hidden level taken out, and
//   no hidden id is in any body.
//   ASSUMPTION: the records mock loads one generated seed (sys-006 is not to change), so a second system on a seed copy
//   cannot be started. "The hidden level removed" is made in the same run instead: every child of the hidden level is
//   moved to the hidden level's own parent through CON-08, so the level is out of every chain. The user's replies before
//   and after must be the same, apart from record versions and list cursors, which a store change always renews.
// - A hidden unit named as `organisation` (person) or `parentOrganisation` (organisation) on create and update gives a
//   400 naming the field, byte-identical (after the request id) to a random unknown id, and nothing is written.
// - The `organisation` filter with a hidden id gives the same empty page as an unknown id.
// - Non-simulated check: with the register store outside simulated mode (the hierarchy queries unavailable), the tree,
//   the duplicate check, the organisation page, the people list and the organisation filter answer 503 with the
//   standard body; a hidden and a missing id still give the same 404 on the organisation page and the people list; the filter gives the same
//   503 for a visible, hidden and unknown id; and no hierarchy query reaches the store.
//   ASSUMPTION: the hub cannot be started outside simulated mode without a tenant, so the check starts it in simulated
//   mode with the register store (CON-08's F-014 additions) made in sandbox mode, the one part whose mode decides the
//   hierarchy queries. CON-08 in sandbox sends no hierarchy request (tests/contract/record-store-hierarchy.test.ts); here
//   each hierarchy call is counted, and each must have failed `unavailable` before reaching the store.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RecordStoreConnector } from "../../connectors/record-store/record-store-connector";
import type { RegisterStorePort } from "../../connectors/record-store/port";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";
import { createSimulatedAccessServices } from "../../scripts/simulated-access-services";
import type { BackendAccessServices } from "../../services/bff/src/api/me-access-route";
import { listDoor, recordDoor, searchDoor, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { allCards, keyEntries, registerDoors, seedTable, userMayOpen, type SeedRow } from "../support/register-doors";
import { editorOf, getOrganisationTree, organisationNamed } from "../support/register-hierarchy";
import { connectorOf, userContextOf } from "../support/register-owners";
import { newOrganisationBody, newPersonBody, registerWrites, storeWrites } from "../support/register-writes";

const HIDDEN_CASE = "REG-3-2";
const accounts = () => seedTable("accounts");
const byId = (id: string) => accounts().find((row) => row.id === id);
const parentIdOf = (row: SeedRow) => String(row.row._parentaccountid_value);

/** The case's unit, the user who may open it but not the level above it, and that hidden level. */
function hiddenCase(): { unit: SeedRow; user: string; hidden: SeedRow } {
  const unit = organisationNamed("Economic Policy Branch");
  const hidden = byId(parentIdOf(unit))!;
  const entry = keyEntries().find((candidate) => candidate.caseId === HIDDEN_CASE && userMayOpen(candidate.seededUser, unit) && !userMayOpen(candidate.seededUser, hidden));
  if (!entry) throw new Error(`${HIDDEN_CASE} names no user who may open the unit but not the level above it.`);
  return { unit, user: entry.seededUser, hidden };
}

/** A reply body with what any store change renews taken out: record versions, list cursors and the request id. */
function comparable(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(comparable);
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).filter(([key]) => !["version", "nextCursor", "requestId"].includes(key)).map(([key, inner]) => [key, comparable(inner)]));
}

const withoutRequestId = (reply: DoorReply) => comparable(reply.body);

describe("TS-24 a hidden level shows as if it were not there (FR-020)", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  /** Every view of the case, as the case's user. */
  async function viewsOf(user: string, unit: SeedRow, top: string): Promise<Record<string, unknown>> {
    const token = await system.tokenFor(user);
    const people = seedTable("contacts").filter((row) => row.row._parentcustomerid_value === unit.id && userMayOpen(user, row));
    const unitName = String(unit.row.name);
    const views: Record<string, DoorReply | unknown> = {
      treeFromUnit: await getOrganisationTree(system, token, unit.id),
      treeFromTop: await getOrganisationTree(system, token, top),
      unitPage: await registerDoors.getOrganisationRecord(system, token, unit.id),
      peopleOfTop: await registerDoors.listOrganisationPeople(system, token, top, { pageSize: 100 }),
      listByTop: await allCards(system, token, { organisation: top }),
      listOrganisations: await allCards(system, token, { kind: "organisation" }),
      recordsGet: await recordDoor(system, token, "organisation", unit.id, ["name", "parentOrganisation"]),
      recordsList: await listDoor(system, token, "organisation", { fields: ["name", "parentOrganisation"], pageSize: 100 }),
      recordsSearch: await searchDoor(system, token, "organisation", { keyword: unitName, fields: ["name", "parentOrganisation"] }),
    };
    for (const person of people) views[`person ${person.id}`] = await registerDoors.getPersonRecord(system, token, person.id);
    return Object.fromEntries(Object.entries(views).map(([name, reply]) => [name, reply !== null && typeof reply === "object" && "status" in (reply as object)
      ? { status: (reply as DoorReply).status, body: comparable((reply as DoorReply).body) } : comparable(reply)]));
  }

  it("fs_acc_03 every view equals the same view with the hidden level taken out, and holds no hidden id", async () => {
    const { unit, user, hidden } = hiddenCase();
    // The top the user sees: the highest visible organisation above the unit.
    const above: string[] = [];
    for (let parent: string | undefined = parentIdOf(unit); byId(parent ?? "") !== undefined; parent = byId(parent!)!.row._parentaccountid_value as string | undefined) {
      if (userMayOpen(user, byId(parent!)!)) above.push(parent!);
    }
    const top = above.at(-1) ?? unit.id;
    const before = await viewsOf(user, unit, top);
    for (const [name, view] of Object.entries(before)) expect(JSON.stringify(view), `a hidden id in ${name}`).not.toContain(hidden.id);
    for (const [name, view] of Object.entries(before)) {
      if (typeof view === "object" && view !== null && "status" in view) expect((view as { status: number }).status, name).toBe(200);
    }

    // Take the hidden level out of every chain: its children move to its own parent.
    const editor = editorOf(hidden)!;
    expect(editor, "a seeded user who may edit the hidden level's children").toBeDefined();
    const connector = connectorOf(system);
    for (const child of accounts().filter((row) => row.row._parentaccountid_value === hidden.id)) {
      const childEditor = editorOf(child)!;
      const read = await connector.readRecord(userContextOf(system, childEditor), "organisation", child.id, ["name"]);
      if (read.status !== "success") throw new Error(`The child ${child.id} could not be read: ${read.error.category}.`);
      const moved = await connector.updateRecord(userContextOf(system, childEditor), "organisation", child.id, read.value.version, { parentOrganisation: hidden.row._parentaccountid_value ?? null } as never);
      if (moved.status !== "success") throw new Error(`The child ${child.id} could not be moved: ${moved.error.category}.`);
    }
    const after = await viewsOf(user, unit, top);
    expect(Object.keys(after).sort()).toEqual(Object.keys(before).sort());
    for (const name of Object.keys(before)) expect(after[name], `${name} with the hidden level taken out`).toEqual(before[name]);
    system.records.reset();
  }, 300_000);

  it("fs_acc_04 a hidden unit on create and update is the same 400 as an unknown id, naming the field, and nothing is written", async () => {
    const { unit, user, hidden } = hiddenCase();
    const token = await system.tokenFor(user);
    const scope = String(unit.record.scope);
    const person = seedTable("contacts").find((row) => userMayOpen(user, row) && row.row.statecode !== 1 && row.row.srih_persontype !== "internal")!;
    const personPage = await registerDoors.getPersonRecord(system, token, person.id);
    const unitPage = await registerDoors.getOrganisationRecord(system, token, unit.id);
    const attempts: Array<[string, (id: string, requestId: string) => Promise<DoorReply>, string]> = [
      ["createPerson", (id, requestId) => registerWrites.createPerson(system, token, newPersonBody(id, scope, "general"), { requestId }), "organisation"],
      ["updatePerson", (id, requestId) => registerWrites.updatePerson(system, token, person.id, { organisation: id }, { version: personPage.body.version, requestId }), "organisation"],
      ["createOrganisation", (id, requestId) => registerWrites.createOrganisation(system, token, newOrganisationBody(unit, scope, "general", { parentOrganisation: id }), { requestId }), "parentOrganisation"],
      ["updateOrganisation", (id, requestId) => registerWrites.updateOrganisation(system, token, unit.id, { parentOrganisation: id }, { version: unitPage.body.version, requestId }), "parentOrganisation"],
    ];
    for (const [door, call, field] of attempts) {
      const hiddenId = randomUUID();
      const unknownId = randomUUID();
      const hiddenReply = await call(hidden.id, hiddenId);
      const unknownReply = await call(randomUUID(), unknownId);
      expect(hiddenReply.status, `${door}: ${hiddenReply.text}`).toBe(400);
      expect(hiddenReply.body.field, door).toBe(field);
      expect(withoutRequestId(hiddenReply), door).toEqual(withoutRequestId(unknownReply));
      expect(storeWrites(system, [hiddenId, unknownId]), `${door} wrote`).toHaveLength(0);
    }
  });

  it("fs_acc_04 the organisation filter with a hidden id gives the same empty page as an unknown id", async () => {
    const { user, hidden } = hiddenCase();
    const token = await system.tokenFor(user);
    const hiddenReply = await registerDoors.listStakeholders(system, token, { organisation: hidden.id });
    const unknownReply = await registerDoors.listStakeholders(system, token, { organisation: randomUUID() });
    expect(hiddenReply.status).toBe(200);
    expect(hiddenReply.body.cards).toEqual([]);
    expect(withoutRequestId(hiddenReply)).toEqual(withoutRequestId(unknownReply));
  });
});

describe("TS-24 non-simulated check: without the hierarchy queries, no partial answer (FR-020, A-04)", () => {
  let system: StartedSystem;
  const hierarchyCalls: Array<{ operation: string; outcome: string }> = [];
  beforeAll(async () => {
    // The backend reads its access services when a request comes, so they can be made once the records mock is up.
    const holder: { access?: BackendAccessServices } = {};
    // A spread of the services (`{ ...access }`) must see them too, so the proxy answers for the keys as well.
    const held = () => (holder.access ?? {}) as unknown as Record<PropertyKey, unknown>;
    const access = new Proxy({} as BackendAccessServices, {
      get: (_target, property) => held()[property],
      has: (_target, property) => property in held(),
      ownKeys: () => Reflect.ownKeys(held()),
      getOwnPropertyDescriptor: (_target, property) => (property in held() ? { configurable: true, enumerable: true, writable: true, value: held()[property] } : undefined),
    });
    system = await startSystem({ write: () => undefined, backendExtras: { access } });
    const simulated = createSimulatedAccessServices("simulated", system.recordsMock)!;
    const sandbox = new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, mode: "sandbox", baseUrl: system.recordsMock.baseUrl, caCertificatePem: system.recordsMock.certificatePem });
    const counted: RegisterStorePort = {
      applyChangeSet: (context, writes) => sandbox.applyChangeSet(context, writes),
      writeInternalPerson: (context, person) => sandbox.writeInternalPerson(context, person),
      listAbove: async (context, table, id, fields) => {
        const result = await sandbox.listAbove(context, table, id, fields);
        hierarchyCalls.push({ operation: "listAbove", outcome: result.status === "success" ? "success" : result.error.category });
        return result;
      },
      listUnder: async (context, table, id, query) => {
        const result = await sandbox.listUnder(context, table, id, query);
        hierarchyCalls.push({ operation: "listUnder", outcome: result.status === "success" ? "success" : result.error.category });
        return result;
      },
    };
    holder.access = { ...simulated, registerStore: counted };
  }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  const expectUnavailable = (reply: DoorReply, label: string) => {
    expect(reply.status, `${label}: ${reply.text}`).toBe(503);
    expect(reply.body.type, label).toBe("urn:srih:problem:unavailable");
    expect(Object.keys(reply.body).sort(), `${label} standard body only`).toEqual(expect.arrayContaining(["type", "title", "status"]));
    for (const partial of ["cards", "focus", "descendants", "details", "matches"]) expect(Object.hasOwn(reply.body, partial), `${label} ${partial}`).toBe(false);
  };

  it("fr_020 the tree, the duplicate check, the organisation page, the people list and the organisation filter answer 503", async () => {
    const { unit, user } = hiddenCase();
    const token = await system.tokenFor(user);
    expectUnavailable(await getOrganisationTree(system, token, unit.id), "getOrganisationTree");
    expectUnavailable(await registerWrites.checkDuplicates(system, token, { kind: "organisation", name: String(unit.row.name) }), "checkDuplicates");
    expectUnavailable(await registerDoors.getOrganisationRecord(system, token, unit.id), "getOrganisationRecord");
    expectUnavailable(await registerDoors.listOrganisationPeople(system, token, unit.id), "listOrganisationPeople");
    expectUnavailable(await registerDoors.listStakeholders(system, token, { organisation: unit.id }), "listStakeholders organisation");
    expect(hierarchyCalls.length, "the doors asked for the hierarchy").toBeGreaterThan(0);
    expect(hierarchyCalls.filter((call) => call.outcome !== "unavailable"), "a hierarchy query reached the store").toEqual([]);
  });

  it("fs_acc_04 a hidden and a missing id give the same 404 on the organisation page and the people list", async () => {
    const { user, hidden } = hiddenCase();
    const token = await system.tokenFor(user);
    const hiddenOrganisation = await registerDoors.getOrganisationRecord(system, token, hidden.id);
    const missingOrganisation = await registerDoors.getOrganisationRecord(system, token, randomUUID());
    expect(hiddenOrganisation.status).toBe(404);
    expect(withoutRequestId(hiddenOrganisation)).toEqual(withoutRequestId(missingOrganisation));
    const hiddenPeople = await registerDoors.listOrganisationPeople(system, token, hidden.id);
    const missingPeople = await registerDoors.listOrganisationPeople(system, token, randomUUID());
    expect(hiddenPeople.status).toBe(404);
    expect(withoutRequestId(hiddenPeople)).toEqual(withoutRequestId(missingPeople));
  });

  it("fs_acc_04 the organisation filter gives the same 503 for a visible, a hidden and an unknown id", async () => {
    const { unit, user, hidden } = hiddenCase();
    const token = await system.tokenFor(user);
    const replies = [
      await registerDoors.listStakeholders(system, token, { organisation: unit.id }),
      await registerDoors.listStakeholders(system, token, { organisation: hidden.id }),
      await registerDoors.listStakeholders(system, token, { organisation: randomUUID() }),
    ];
    for (const reply of replies) expectUnavailable(reply, "organisation filter");
    expect(withoutRequestId(replies[1])).toEqual(withoutRequestId(replies[0]));
    expect(withoutRequestId(replies[2])).toEqual(withoutRequestId(replies[0]));
  });
});
