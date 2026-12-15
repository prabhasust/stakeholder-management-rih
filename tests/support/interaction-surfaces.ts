// F-016 T051 (TS-07, TS-15, TS-25): every surface those scenarios name, read as one user, about records made for the test:
// a new organisation, a new person in it, and a role and a topic nothing else holds. Because nothing else points at them,
// a surface that changes after an interaction is added to them has shown or counted that interaction.
// A reply is kept whole, with its status, so a refusal or a failure is compared like any other reply and is never taken
// to mean "absent". Test-only: nothing here is loaded by the hub or a mock.
import { randomUUID } from "node:crypto";
import { expect } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend, listDoor, recordDoor, searchDoor, type DoorReply } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { interactionDoors, problemWithoutRequestId, timelinePages } from "./interaction-doors";
import { activeRole, creators, internalPersonOf, interactionWrites, newInteractionBody } from "./interaction-writes";
import {
  mayDo, newOrganisationBody, newPersonBody, organisationUserMayOpen, proposedFacts, registerWrites,
} from "./register-writes";

/** The records an interaction is added to, and the values only that interaction holds. */
export interface SurfaceWorld {
  /** Logs the interactions: may read the opinion fields and may link a sensitive person. */
  owner: string;
  organisation: string;
  /** A general person of the organisation, open to everyone who may open it. */
  person: { id: string; familyName: string };
  /** A sensitive person of the same organisation, hidden from users not cleared to that level. */
  hidden: { id: string; familyName: string };
  role: string;
  hiddenRole: string;
  topic: string;
}

const inNetwork = (hubUserId: string) => seededUsers().find((user) => user.hubUserId === hubUserId)!.scopes.includes("network");
const holdsColumnProfile = (hubUserId: string) => seededUsers().find((user) => user.hubUserId === hubUserId)!.holdsColumnProfile;

async function created(reply: Promise<DoorReply>): Promise<string> {
  const done = await reply;
  expect(done.status, done.text).toBe(201);
  return String(done.body.id);
}

export async function newSurfaceWorld(system: StartedSystem): Promise<SurfaceWorld> {
  const owner = creators().find((user) => inNetwork(user) && holdsColumnProfile(user) && mayDo(user, "create", proposedFacts("person", "network", "sensitive", user)))!;
  const maker = seededUsers().map((user) => user.hubUserId).find((user) => inNetwork(user) && mayDo(user, "create", proposedFacts("organisation", "network", "general", user)))!;
  const administrator = seededUsers().find((user) => user.roles.includes("hub_administrator"))!.hubUserId;
  const ownerToken = await system.tokenFor(owner);
  const adminToken = await system.tokenFor(administrator);
  const organisation = await created(registerWrites.createOrganisation(system, await system.tokenFor(maker), newOrganisationBody(organisationUserMayOpen(maker, "network")!, "network", "general")));
  const addPerson = async (sensitivity: string) => {
    const body = newPersonBody(organisation, "network", sensitivity);
    return { id: await created(registerWrites.createPerson(system, ownerToken, body)), familyName: String(body.familyName) };
  };
  const addValue = (list: "role" | "topic") => created(registerWrites.addReferenceValue(system, adminToken, list, { name: `Surface ${list} ${randomUUID().slice(0, 8)}` }));
  return {
    owner, organisation, person: await addPerson("general"), hidden: await addPerson("sensitive"),
    role: await addValue("role"), hiddenRole: await addValue("role"), topic: await addValue("topic"),
  };
}

/** A subject no interaction has yet, chosen first so the search by it can be read before the interaction exists. */
export const newSubject = (): string => `Surface ${randomUUID().slice(0, 8)}`;

/** A draft by the world's owner about the world's person, with the given subject and text fields. */
export async function newSurfaceInteraction(
  system: StartedSystem, world: SurfaceWorld,
  { subject, fields, withHiddenPerson }: { subject: string; fields?: Record<string, string>; withHiddenPerson?: boolean },
): Promise<{ id: string; version: string }> {
  const people = [
    { person: world.person.id, role: world.role },
    { person: internalPersonOf(world.owner).id, role: activeRole("client").id },
    ...(withHiddenPerson ? [{ person: world.hidden.id, role: world.hiddenRole }] : []),
  ];
  const body = newInteractionBody(world.owner, { subject, people, topics: [world.topic], scope: "network", ...(fields ? { fields } : {}) });
  const reply = await interactionWrites.create(system, await system.tokenFor(world.owner), body);
  expect(reply.status, reply.text).toBe(201);
  return { id: String(reply.body.id), version: String(reply.body.version) };
}

/** What is compared of a reply: the status and the body, without what differs between two identical reads. */
export interface KeptReply {
  status: number;
  body: Record<string, unknown>;
}
const kept = (reply: DoorReply): KeptReply => {
  // A throttled or failed read would look the same before and after, and so would prove nothing.
  expect(reply.status === 429 || reply.status >= 500, reply.text).toBe(false);
  return { status: reply.status, body: { ...(problemWithoutRequestId(reply) as Record<string, unknown>), nextCursor: undefined } };
};

/** Every page of the interaction record list, archived records asked for, with the given fields. */
async function interactionList(system: StartedSystem, token: string, fields: string[]): Promise<KeptReply> {
  const records: unknown[] = [];
  let cursor: string | undefined;
  let reply: DoorReply;
  do {
    reply = await listDoor(system, token, "interaction", { fields, includeArchived: true, pageSize: 100, cursor });
    records.push(...((reply.body?.records as unknown[] | undefined) ?? []));
    cursor = reply.body?.nextCursor as string | undefined;
  } while (reply.status === 200 && cursor !== undefined);
  return reply.status === 200 ? { status: 200, body: { records, nextCursor: undefined } } : kept(reply);
}

/**
 * The ids the interaction record list gives the user. Only a refusal (403) counts as an empty list; any other failure
 * fails the test.
 */
export async function listedInteractionIds(system: StartedSystem, token: string): Promise<string[]> {
  const reply = await interactionList(system, token, ["subject"]);
  expect([200, 403], JSON.stringify(reply)).toContain(reply.status);
  return reply.status === 200 ? (reply.body as { records: Array<{ id: string }> }).records.map((row) => row.id) : [];
}

/**
 * The ids on a person's timeline for the user. Only "no such person for you" (404) and "no access" (403) count as an
 * empty timeline; any other failure fails the test.
 */
export async function timelineIdsOf(system: StartedSystem, token: string, personId: string): Promise<string[]> {
  const subject = { recordType: "person" as const, recordId: personId };
  const first = await interactionDoors.getTimeline(system, token, subject);
  expect([200, 403, 404], first.text).toContain(first.status);
  if (first.status !== 200) return [];
  return (await timelinePages(system, token, subject, 100)).flat().map((entry) => entry.id);
}

/** The lists, timelines and register pages: what one user is shown about the world, by surface name. */
export async function surfacesOf(system: StartedSystem, token: string, world: SurfaceWorld, subject: string): Promise<Record<string, KeptReply>> {
  const person = { recordType: "person", recordId: world.person.id };
  const organisation = { recordType: "organisation", recordId: world.organisation };
  const get = async (path: string) => kept(await callBackend(system, token, "GET", path, {}));
  return {
    "person timeline": kept(await interactionDoors.getTimeline(system, token, person)),
    "organisation timeline": kept(await interactionDoors.getTimeline(system, token, organisation)),
    // The other person on the interaction is one of our staff. The topic filter keeps their seeded entries out.
    "internal person timeline": kept(await interactionDoors.getTimeline(system, token, {
      recordType: "person", recordId: internalPersonOf(world.owner).id, filters: { topic: world.topic },
    })),
    "person filter choices": kept(await interactionDoors.getFilterChoices(system, token, person)),
    "organisation filter choices": kept(await interactionDoors.getFilterChoices(system, token, organisation)),
    "record list": await interactionList(system, token, ["subject"]),
    "record search": kept(await searchDoor(system, token, "interaction", { keyword: subject, fields: ["subject"] })),
    // The record doors serve no link table, so a link of the interaction has no list to be on.
    "link list": await get("/api/v1/records/link?fields=role"),
    "person page (Roles seen, linked lists)": await get(`/api/v1/register/people/${world.person.id}`),
    "organisation page (last contact, linked lists)": await get(`/api/v1/register/organisations/${world.organisation}`),
    "organisation people": await get(`/api/v1/register/organisations/${world.organisation}/people`),
    "stakeholder cards (last contact)": kept(await callBackend(system, token, "POST", "/api/v1/register/stakeholders/search", { body: { keyword: world.person.familyName } })),
  };
}

/** The three ways straight to one interaction by its id: its page, the record door and its source. */
export async function directReads(system: StartedSystem, token: string, id: string): Promise<Record<string, KeptReply>> {
  return {
    "interaction page": kept(await interactionWrites.get(system, token, id)),
    "record door": kept(await recordDoor(system, token, "interaction", id, ["subject"])),
    "view source": kept(await callBackend(system, token, "GET", `/api/v1/interactions/${id}/source`, {})),
  };
}

const NO_SUCH_ID = "00000000-0000-4000-8000-00000000dead";

/** Asserts the user is shown exactly what they were shown before, and that the direct link is a missing record's. */
export async function expectAsIfNeverAdded(
  system: StartedSystem, user: string, world: SurfaceWorld,
  added: { id: string; subject: string; before: Record<string, KeptReply> },
): Promise<void> {
  const token = await system.tokenFor(user);
  const now = await surfacesOf(system, token, world, added.subject);
  for (const [surface, reply] of Object.entries(now)) expect(reply, `${user} ${surface}`).toEqual(added.before[surface]);
  expect(await directReads(system, token, added.id), `${user} direct link`).toEqual(await directReads(system, token, NO_SUCH_ID));
}
