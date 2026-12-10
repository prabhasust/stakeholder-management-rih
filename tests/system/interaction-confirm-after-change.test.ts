// F-016 T045 (FR-010, FR-019, FR-021, Story 4 sc. 6): a confirmed interaction keeps to the confirm rule after every
// change, and an editor's change never loses a person they may not open.
// - A change of type alone is checked again.
// - An archived person, and a person the editor may not open, still count; neither is named in any reply.
// - Their links are kept when the editor sends a new list of people, and move with the interaction's date.
// - A link the editor may not read at all is left as it is and never lets the rule be broken.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { decideAction } from "../../packages/access-model";
import { factsOf } from "../../services/bff/src/access/record-facts";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionPlan } from "../support/interaction-pack";
import {
  activeRole, creators, externalPersonOf, interactionScopeOf, interactionWrites, internalPersonOf, newInteractionBody, storedInteraction, storedLinksOf,
  versionSeenBy,
} from "../support/interaction-writes";
import { isArchived, registerDoors, seedTable, sweepProfilePath, userMayOpen } from "../support/register-doors";
import { accessOfSeeded, registerWrites } from "../support/register-writes";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const owner = () => creators()[0];
const internalOnly = () => interactionPlan()!.types.find((type) => type.internalOnly && type.active)!.code;
const staff = () => ({ person: internalPersonOf(owner()).id, role: activeRole("client").id });
const outsider = (id = externalPersonOf(owner()).id) => ({ person: id, role: activeRole("stakeholder").id });
const activeLinks = (id: string) => storedLinksOf(system, id).filter((link) => link.state !== "archived");
const activePeople = (id: string) => activeLinks(id).map((link) => String(link.person)).sort();
const linkDateOf = (id: string, person: string) => String(activeLinks(id).find((link) => link.person === person)!.linkDate).slice(0, 10);

async function confirmedBy(user: string, extra: Record<string, unknown> = {}): Promise<string> {
  const token = await system.tokenFor(user);
  const created = await interactionWrites.create(system, token, newInteractionBody(user, extra));
  expect(created.status, created.text).toBe(201);
  const id = String(created.body.id);
  const reply = await interactionWrites.confirm(system, token, id, { version: String(created.body.version) });
  expect(reply.status, reply.text).toBe(200);
  return id;
}

async function change(editor: string, id: string, body: Record<string, unknown>) {
  return interactionWrites.update(system, await system.tokenFor(editor), id, body, { version: await versionSeenBy(system, editor, id) });
}

/** Whether F-006 lets the user change a confirmed interaction of this scope and level that someone else owns. */
const mayChange = (user: string, facts: { scope: string; sensitivity: string }, ownedBy: string) =>
  decideAction(accessOfSeeded(user), "edit", factsOf("interaction", { ...facts, status: "confirmed", responsiblePerson: ownedBy })).allowed;

/**
 * A seeded confirmed interaction that an editor may change while one of its external people is hidden from them, though
 * the link itself is not (FR-031 item 6). The editor sees at least one of our staff on it.
 */
function seededWithHiddenPerson() {
  const people = new Map(seedTable("contacts").map((row) => [row.id, row]));
  for (const interaction of seedTable("srih_interactions")) {
    const row = storedInteraction(system, interaction.id)!;
    if (row.status !== "confirmed" || row.state === "archived") continue;
    const links = activeLinks(interaction.id);
    for (const { hubUserId } of seededUsers()) {
      const facts = { scope: String(row.scope), sensitivity: String(row.sensitivity) };
      if (!userMayOpen(hubUserId, interaction) || !mayChange(hubUserId, facts, String(row.responsiblePerson))) continue;
      const hidden = links.filter((link) => !userMayOpen(hubUserId, people.get(String(link.person))!)).map((link) => String(link.person));
      const seenStaff = links.filter((link) => people.get(String(link.person))!.row.srih_persontype === "internal");
      if (hidden.length > 0 && seenStaff.length > 0) {
        return { id: interaction.id, editor: hubUserId, hidden, seenStaff: seenStaff.map((link) => ({ person: String(link.person), role: String(link.role) })) };
      }
    }
  }
  throw new Error("The seed holds no confirmed interaction with a person hidden from a user who may change it.");
}

/** A restricted or sensitive external person, a creator who may open them, and an editor in the same scope who may not. */
function personAboveAnEditor() {
  for (const person of seedTable("contacts").filter((row) => !isArchived(row) && row.row.srih_persontype !== "internal")) {
    for (const creator of creators().filter((user) => userMayOpen(user, person))) {
      const facts = interactionScopeOf(creator);
      const editor = seededUsers().map((user) => user.hubUserId).find((user) => !userMayOpen(user, person) && mayChange(user, facts, creator));
      if (editor !== undefined) return { person: person.id, creator, editor };
    }
  }
  throw new Error("The seed holds no person above a user who may change an interaction they are on.");
}

describe("FR-021 the rule is checked again on a change of type", () => {
  it("fr_021 a change of type alone from internal only, with no external person, is refused and changes nothing", async () => {
    const id = await confirmedBy(owner(), { type: internalOnly(), people: [staff()] });
    const reply = await change(owner(), id, { type: "meeting" });
    expect([reply.status, reply.body.field], reply.text).toEqual([400, "people"]);
    expect(storedInteraction(system, id)!.interactionType).toBe(internalOnly());
  }, 60_000);

  it("fr_021 a change of type alone that the people still meet is saved", async () => {
    const id = await confirmedBy(owner());
    const reply = await change(owner(), id, { type: "call" });
    expect(reply.status, reply.text).toBe(200);
  }, 60_000);
});

describe("FR-021 an archived person still counts", () => {
  it("fr_021 counts for the rule, and can stay on the list that is sent back; they cannot be newly added", async () => {
    const person = externalPersonOf(owner(), [externalPersonOf(owner()).id]).id;
    const id = await confirmedBy(owner(), { people: [staff(), outsider(person)] });
    const lead = seededUsers().find((user) => user.roles.includes("se_lead") && userMayOpen(user.hubUserId, seedTable("contacts").find((row) => row.id === person)!))!.hubUserId;
    const token = await system.tokenFor(lead);
    const page = await registerDoors.getPersonRecord(system, token, person);
    const archived = await registerWrites.archiveStakeholder(system, token, "people", person, { version: String(page.body.version) });
    expect(archived.status, archived.text).toBe(200);

    const typeOnly = await change(owner(), id, { type: "call" });
    expect(typeOnly.status, typeOnly.text).toBe(200);
    const sameList = await change(owner(), id, { people: [staff(), outsider(person)] });
    expect(sameList.status, sameList.text).toBe(200);
    const other = await confirmedBy(owner());
    const added = await change(owner(), other, { people: [staff(), outsider(), outsider(person)] });
    expect([added.status, added.body.field], added.text).toEqual([400, "people"]);
  }, 90_000);
});

describe("FR-010 a person the editor may not open, on a link the editor may read", () => {
  it("fr_021 counts for the rule, stays on the interaction through a new list, and is named in no reply", async () => {
    const found = seededWithHiddenPerson();
    // The editor sends back only the staff they see: the hidden external person is then what meets the rule.
    const reply = await change(found.editor, found.id, { people: found.seenStaff });
    expect(reply.status, reply.text).toBe(200);
    expect(activePeople(found.id)).toEqual(expect.arrayContaining(found.hidden));
    const page = await interactionWrites.get(system, await system.tokenFor(found.editor), found.id);
    for (const hidden of found.hidden) expect(`${reply.text}${page.text}`).not.toContain(hidden);
  }, 60_000);

  it("fr_019 their link moves with the interaction's date, with or without a new list", async () => {
    system.records.reset();
    const found = seededWithHiddenPerson();
    expect((await change(found.editor, found.id, { occurredAt: "2026-11-02T01:00:00Z" })).status).toBe(200);
    expect(linkDateOf(found.id, found.hidden[0])).toBe("2026-11-02");
    const reply = await change(found.editor, found.id, { occurredAt: "2026-11-03T01:00:00Z", people: found.seenStaff });
    expect(reply.status, reply.text).toBe(200);
    expect(linkDateOf(found.id, found.hidden[0])).toBe("2026-11-03");
  }, 60_000);
});

describe("FR-010 a link the editor may not read at all", () => {
  it("fr_021 is left as it is through a new list, is named in no reply, and never lets the rule be broken", async () => {
    const found = personAboveAnEditor();
    const id = await confirmedBy(found.creator, { people: [staff(), outsider(found.person)] });
    const kept = await change(found.editor, id, { subject: "Changed by someone who sees one person" });
    expect(kept.status, kept.text).toBe(200);
    // The only external person is on the unread link, so the hub cannot count them and refuses (fails closed).
    const reply = await change(found.editor, id, { type: "call" });
    expect([reply.status, reply.body.field], reply.text).toEqual([400, "people"]);
    const newList = await change(found.editor, id, { people: [staff(), outsider(externalPersonOf(found.editor, [found.person]).id)] });
    expect(newList.status, newList.text).toBe(200);
    expect(activePeople(id)).toContain(found.person);
    expect(`${kept.text}${reply.text}${newList.text}`).not.toContain(found.person);
  }, 90_000);
});
