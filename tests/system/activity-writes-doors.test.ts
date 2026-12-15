// F-035 T034 (TS-14; FR-003, FR-009, FR-010, SC-005, Story 6 sc. 3, 4; CR-F035-03): the doors that change a person, an
// organisation or a commitment write the activity entry of data-model.md section 2 in the SAME change set as the change.
// This file holds the register, owner and commitment-archive doors (T037); the interaction part is below (T038).
// The key for each assertion is the data model's entry, never the code's own list.
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { fromRow } from "../../connectors/record-store/mapping";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { randomUUID } from "node:crypto";
import { allFeedPages } from "../support/activity-doors";
import { captureUserOn, confirmBodyOf, firstOf } from "../support/capture-calls";
import { commitmentDoors, laidCommitment } from "../support/commitment-doors";
import { activeRole, creators, interactionWrites, internalPersonOf, newInteractionBody, storedInteraction, storedLinksOf, versionSeenBy } from "../support/interaction-writes";
import { users as commitmentUsers, versionOfCommitment } from "../support/commitment-writes";
import { isArchived, seedTable, sweepProfilePath, userMayOpen, type SeedRow } from "../support/register-doors";
import { ownerDoors, ownersWhoMayOpen, pageOf, pathOf, tableOf, usersWithRoles } from "../support/register-owners";
import {
  creationScopeOf, factsOfSeed, mayDo, newOrganisationBody, newPersonBody, organisationUserMayOpen, registerWrites, storeWrites,
} from "../support/register-writes";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined, calendarMatchingTestSwitch: true }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
afterEach(() => { system.records.reset(); });

/** The activity entries now stored for one record, in canonical field names. */
function entriesOf(record: string): Array<Record<string, unknown>> {
  return system.records.readRows("srih_activities").map((row) => fromRow("activity", row) as Record<string, unknown>).filter((entry) => entry.record === record);
}
const changesOf = (record: string): string[] => entriesOf(record).map((entry) => String(entry.change)).sort();

/** A user who may create people in their own scope, an organisation there they may open, and that scope. */
function aCreator(): { user: string; organisation: string; scope: "network" | "retail-facing" } {
  for (const user of usersWithRoles(["relationship_owner"]).concat(usersWithRoles(["se_lead"]), usersWithRoles(["data_steward"]))) {
    const { scope, sensitivity } = creationScopeOf(user);
    const organisation = organisationUserMayOpen(user, scope);
    if (organisation && mayDo(user, "create", { table: "contact", kindClass: "business", scope, sensitivity, responsiblePerson: user, hasParent: false, isLink: false, personType: "external" })) {
      return { user, organisation: organisation.id, scope };
    }
  }
  throw new Error("No seeded user may create a person.");
}

const external = (row: SeedRow) => row.entitySet !== "contacts" || row.row.srih_persontype !== "internal";
/** An active external stakeholder that this user may open and change. */
function aStakeholderToChange(user: string, kind: "contacts" | "accounts"): SeedRow {
  const row = seedTable(kind).find((candidate) => !isArchived(candidate) && external(candidate) && userMayOpen(user, candidate) && mayDo(user, "edit", factsOfSeed(candidate)));
  if (!row) throw new Error(`No ${kind} row that ${user} may change.`);
  return row;
}

describe("TS-14 register doors write one entry with the change", () => {
  it("fr_003 createPerson writes `created` for the new person, with the caller as actor, in the one change set", async () => {
    const { user, organisation, scope } = aCreator();
    const token = await system.tokenFor(user);
    const reply = await registerWrites.createPerson(system, token, newPersonBody(organisation, scope, "general"));
    expect(reply.status, reply.text).toBe(201);
    const entries = entriesOf(reply.body.id);
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ recordTable: "person", change: "created", actor: user });
    expect(Number.isNaN(Date.parse(String(entries[0].occurredOn)))).toBe(false);
    // One change set holds the record, its owner's assignment and the entry (nothing is written apart from it).
    expect(storeWrites(system, [reply.requestId])).toHaveLength(1);
  });

  it("fr_003 createOrganisation writes `created` for the new organisation", async () => {
    const { user, scope } = aCreator();
    const template = organisationUserMayOpen(user, scope)!;
    const reply = await registerWrites.createOrganisation(system, await system.tokenFor(user), newOrganisationBody(template, scope, "general"));
    expect(reply.status, reply.text).toBe(201);
    expect(changesOf(reply.body.id)).toEqual(["created"]);
    expect(entriesOf(reply.body.id)[0]).toMatchObject({ recordTable: "organisation", actor: user });
  });

  it("fr_003 updatePerson writes `details-updated` naming the fields sent and no value", async () => {
    const user = usersWithRoles(["se_lead"])[0];
    const token = await system.tokenFor(user);
    const row = aStakeholderToChange(user, "contacts");
    const page = await pageOf(system, token, row);
    const reply = await registerWrites.updatePerson(system, token, row.id, { positionTitle: "Test position changed", branch: "Test branch" }, { version: page.body.version });
    expect(reply.status, reply.text).toBe(200);
    const [entry] = entriesOf(row.id).filter((candidate) => candidate.change === "details-updated");
    expect(entry).toBeDefined();
    expect(String(entry.fieldNames).split(",").sort()).toEqual(["branch", "positionTitle"]);
    expect(JSON.stringify(entry)).not.toContain("Test position changed");
    expect(entry.actor).toBe(user);
  });

  it("fr_003 updatePerson that moves the person to another organisation writes `moved-organisation` naming the organisation", async () => {
    const user = usersWithRoles(["se_lead"])[0];
    const token = await system.tokenFor(user);
    const row = aStakeholderToChange(user, "contacts");
    const page = await pageOf(system, token, row);
    const current = fromRow("person", row.row).organisation;
    const target = seedTable("accounts").find((candidate) => candidate.id !== current && !isArchived(candidate) && userMayOpen(user, candidate))!;
    const reply = await registerWrites.updatePerson(system, token, row.id, { organisation: target.id }, { version: page.body.version });
    expect(reply.status, reply.text).toBe(200);
    const moved = entriesOf(row.id).filter((candidate) => candidate.change === "moved-organisation");
    expect(moved).toHaveLength(1);
    expect(moved[0]).toMatchObject({ relatedTable: "organisation", related: target.id });
  });

  it("fr_003 updateOrganisation writes `details-updated`; archiveStakeholder writes `archived`", async () => {
    const user = usersWithRoles(["data_steward"])[0];
    const token = await system.tokenFor(user);
    const row = aStakeholderToChange(user, "accounts");
    const page = await pageOf(system, token, row);
    const updated = await registerWrites.updateOrganisation(system, token, row.id, { website: "https://example.invalid/test" }, { version: page.body.version }).catch(() => undefined);
    // The organisation contract may not take every field; the rename is always allowed.
    if (updated === undefined || updated.status !== 200) {
      const retry = await registerWrites.updateOrganisation(system, token, row.id, { name: `Renamed ${Date.now()}` }, { version: page.body.version });
      expect(retry.status, retry.text).toBe(200);
    }
    expect(changesOf(row.id)).toContain("details-updated");
    const after = await pageOf(system, token, row);
    const archived = await registerWrites.archiveStakeholder(system, token, pathOf(row), row.id, { version: after.body.version });
    expect(archived.status, archived.text).toBe(200);
    expect(changesOf(row.id)).toContain("archived");
  });

  it("fr_003 changePrimaryOwner gives one `owner-removed` and one `owner-added`, both `primary`", async () => {
    const changer = usersWithRoles(["se_lead"])[0];
    const token = await system.tokenFor(changer);
    const row = seedTable("contacts").concat(seedTable("accounts")).filter((candidate) => !isArchived(candidate) && external(candidate) && userMayOpen(changer, candidate))[0];
    const page = await pageOf(system, token, row);
    const earlier = page.body.owners.primary?.user.id as string | undefined;
    const newOwner = ownersWhoMayOpen(row, earlier ? [earlier] : [])[0];
    const reply = await ownerDoors.changePrimaryOwner(system, token, pathOf(row), row.id, newOwner, { version: page.body.version });
    expect(reply.status, reply.text).toBe(200);
    const owners = entriesOf(row.id).filter((entry) => String(entry.change).startsWith("owner-"));
    expect(owners.filter((entry) => entry.change === "owner-added")).toEqual([expect.objectContaining({ person: newOwner, ownerRole: "primary" })]);
    if (earlier) expect(owners.filter((entry) => entry.change === "owner-removed")).toEqual([expect.objectContaining({ person: earlier, ownerRole: "primary" })]);
  });

  it("fr_003 addSecondaryOwner and endSecondaryOwner write `owner-added` and `owner-removed`, both `secondary`", async () => {
    const user = usersWithRoles(["se_lead"])[0];
    const token = await system.tokenFor(user);
    const row = aStakeholderToChange(user, "contacts");
    const page = await pageOf(system, token, row);
    const taken = [page.body.owners.primary?.user.id, ...page.body.owners.secondary.map((owner: { user: { id: string } }) => owner.user.id)].filter(Boolean) as string[];
    const colleague = ownersWhoMayOpen(row, taken)[0];
    const added = await ownerDoors.addSecondaryOwner(system, token, pathOf(row), row.id, colleague);
    expect(added.status, added.text).toBe(200);
    expect(entriesOf(row.id).filter((entry) => entry.change === "owner-added")).toEqual([expect.objectContaining({ person: colleague, ownerRole: "secondary" })]);
    const assignment = added.body.owners.secondary.find((owner: { user: { id: string } }) => owner.user.id === colleague);
    const ended = await ownerDoors.endSecondaryOwner(system, token, pathOf(row), row.id, assignment.assignmentId, { version: assignment.version });
    expect(ended.status, ended.text).toBe(200);
    expect(entriesOf(row.id).filter((entry) => entry.change === "owner-removed")).toEqual([expect.objectContaining({ person: colleague, ownerRole: "secondary" })]);
  });

  it("fr_003 removeCommitment `archived` writes an `archived` entry for the commitment; `soft-deleted` writes none (FR-009)", async () => {
    const target = laidCommitment("COM-OWN-STEWARD");
    const archived = await commitmentDoors.change(system, await system.tokenFor(commitmentUsers().steward), "POST", `/${target.id}/remove`, { removal: "archived" },
      { version: await versionOfCommitment(system, await system.tokenFor(commitmentUsers().lead), target.id) });
    expect([archived.status, archived.body.removal], archived.text).toEqual([200, "archived"]);
    expect(entriesOf(target.id)).toEqual([expect.objectContaining({ recordTable: "commitment", change: "archived", actor: commitmentUsers().steward })]);
    const restored = await commitmentDoors.change(system, await system.tokenFor(commitmentUsers().steward), "POST", `/${target.id}/restore`, undefined,
      { version: await versionOfCommitment(system, await system.tokenFor(commitmentUsers().steward), target.id) });
    expect(restored.status, restored.text).toBe(200);
    const soft = await commitmentDoors.change(system, await system.tokenFor(commitmentUsers().lead), "POST", `/${target.id}/remove`, { removal: "soft-deleted" },
      { version: await versionOfCommitment(system, await system.tokenFor(commitmentUsers().lead), target.id) });
    expect(soft.status, soft.text).toBe(200);
    expect(entriesOf(target.id), "the soft delete adds none").toHaveLength(1);
  });

  it("fr_010 a refused change writes no entry", async () => {
    const engager = usersWithRoles(["engager"])[0];
    const row = seedTable("contacts").find((candidate) => !isArchived(candidate) && external(candidate) && userMayOpen(engager, candidate) && !mayDo(engager, "delete", factsOfSeed(candidate)));
    if (!row) return;
    const token = await system.tokenFor(engager);
    const page = await pageOf(system, token, row);
    const reply = await registerWrites.archiveStakeholder(system, token, "people", row.id, { version: page.body.version });
    expect(reply.status).toBe(403);
    expect(entriesOf(row.id)).toEqual([]);
    expect(tableOf(row)).toBe("person");
  });
});

// ----- the interaction part (T038) -----

/**
 * `count` new external people, each in an organisation of their own, made through the register's doors by the user. The seed
 * holds too few organisations that one user may open to link 40 people from 40 organisations.
 */
async function manyLinkedPeople(user: string, token: string, scope: "network" | "retail-facing", count: number): Promise<Array<{ person: string; role: string }>> {
  const template = organisationUserMayOpen(user, scope)!;
  const people: Array<{ person: string; role: string }> = [];
  for (let n = 0; n < count; n += 1) {
    const organisation = await registerWrites.createOrganisation(system, token, newOrganisationBody(template, scope, "general"));
    expect(organisation.status, organisation.text).toBe(201);
    const person = await registerWrites.createPerson(system, token, newPersonBody(organisation.body.id, scope, "general"));
    expect(person.status, person.text).toBe(201);
    people.push({ person: person.body.id, role: activeRole("stakeholder").id });
  }
  return people;
}
const confirmedEntriesOf = (interaction: string) => system.records.readRows("srih_activities")
  .map((row) => fromRow("activity", row) as Record<string, unknown>).filter((entry) => entry.related === interaction);

describe("TS-14 confirming an interaction writes `interaction-confirmed` entries (DEC-F035-09 option a)", () => {
  it("fr_003 confirmInteraction: one entry per linked person and per distinct organisation, each naming the interaction", async () => {
    const user = creators()[0];
    const token = await system.tokenFor(user);
    const created = await interactionWrites.create(system, token, newInteractionBody(user));
    expect(created.status, created.text).toBe(201);
    const id = String(created.body.id);
    expect(confirmedEntriesOf(id), "a draft writes none (FR-009)").toEqual([]);
    const confirmed = await interactionWrites.confirm(system, token, id, { version: await versionSeenBy(system, user, id) });
    expect(confirmed.status, confirmed.text).toBe(200);
    const entries = confirmedEntriesOf(id);
    const linked = storedLinksOf(system, id).map((link) => String(link.person));
    expect(entries.filter((entry) => entry.recordTable === "person").map((entry) => entry.record).sort()).toEqual([...new Set(linked)].sort());
    const organisations = new Set(linked.map((person) => fromRow("person", system.records.readRow("contacts", person)!).organisation).filter(Boolean));
    expect(entries.filter((entry) => entry.recordTable === "organisation").map((entry) => entry.record).sort()).toEqual([...organisations].sort());
    for (const entry of entries) expect(entry).toMatchObject({ change: "interaction-confirmed", relatedTable: "interaction", actor: user });
  }, 120_000);

  it("fr_003 a confirm that fails saves neither the change nor an entry, and a later call leaves one set of entries", async () => {
    const user = creators()[0];
    const token = await system.tokenFor(user);
    const created = await interactionWrites.create(system, token, newInteractionBody(user));
    const id = String(created.body.id);
    const version = await versionSeenBy(system, user, id);
    system.records.setFault("down");
    const failed = await interactionWrites.confirm(system, token, id, { version });
    system.records.setFault("none");
    expect(failed.status, failed.text).toBeGreaterThanOrEqual(500);
    expect(storedInteraction(system, id)?.status).toBe("draft");
    expect(confirmedEntriesOf(id), "no entry before the interaction is confirmed").toEqual([]);
    const again = await interactionWrites.confirm(system, token, id, { version });
    expect(again.status, again.text).toBe(200);
    const once = confirmedEntriesOf(id).length;
    expect(once).toBeGreaterThan(0);
    const third = await interactionWrites.confirm(system, token, id, { version });
    expect(third.status, "a confirmed interaction is not confirmed again").not.toBe(200);
    expect(confirmedEntriesOf(id)).toHaveLength(once);
  }, 120_000);

  it("fr_003 a capture confirmation writes the same entries, and the same confirmation sent again writes nothing twice", async () => {
    await system.runInternalPeopleSync();
    const { userId, reference } = firstOf("CAP-C01");
    const user = await captureUserOn(system, userId);
    const review = await user.saveAndOpen(reference);
    const body = confirmBodyOf(review, []);
    const key = randomUUID();
    const reply = await user.confirmWith(review.body.id, review.body.version, body, key);
    expect(reply.status, reply.text).toBe(201);
    const interactionId = String(reply.body.interactionId);
    const entries = confirmedEntriesOf(interactionId);
    const people = new Set((body.people as Array<{ person: string }>).map((entry) => entry.person));
    expect(entries.filter((entry) => entry.recordTable === "person").map((entry) => entry.record).sort()).toEqual([...people].sort());
    for (const entry of entries) expect(entry).toMatchObject({ change: "interaction-confirmed", relatedTable: "interaction", actor: userId });
    const repeat = await user.confirmWith(review.body.id, review.body.version, body, key);
    expect(repeat.status, repeat.text).toBe(201);
    expect(confirmedEntriesOf(interactionId)).toHaveLength(entries.length);
  }, 120_000);

  it("fr_003 a draft with 40 links, each person in a different organisation, is confirmed in entry sets first and then its own set", async () => {
    const { user, scope } = aCreator();
    expect(creators(), "the user may also create an interaction").toContain(user);
    const token = await system.tokenFor(user);
    const people = await manyLinkedPeople(user, token, scope, 39);
    const body = newInteractionBody(user, { people: [...people, { person: internalPersonOf(user).id, role: activeRole("client").id }] });
    const created = await interactionWrites.create(system, token, body);
    expect(created.status, created.text).toBe(201);
    const id = String(created.body.id);
    const confirmed = await interactionWrites.confirm(system, token, id, { version: await versionSeenBy(system, user, id) });
    expect(confirmed.status, confirmed.text).toBe(200);
    // 40 people and 39 or more organisations: at least 79 entries, so sets of 60 and the rest, then the interaction's own set of 41.
    const entries = confirmedEntriesOf(id);
    expect(entries.length).toBeGreaterThanOrEqual(79);
    expect(storeWrites(system, [confirmed.requestId]).length, "entry sets first, then the interaction's own set").toBe(3);
    expect(new Set(entries.map((entry) => `${entry.recordTable} ${entry.record}`)).size, "one entry for each person and organisation").toBe(entries.length);
    // The caller owns the people and organisations they made, so each `interaction-confirmed` item is in their `owned` feed, once.
    const listed = (await allFeedPages(system, user, "owned")).flatMap((page) => (page.body.items as Array<{ id: string; change: string | null }>)).filter((item) => item.change === "interaction-confirmed");
    expect(new Set(listed.map((item) => item.id)).size, "no item repeated").toBe(listed.length);
    expect(listed.length, "the people and organisations the caller owns").toBeGreaterThanOrEqual(78);
  }, 300_000);
});
