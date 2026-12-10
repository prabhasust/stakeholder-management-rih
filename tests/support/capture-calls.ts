// What F-018's door tests do on a started system as one seeded user: save a reference, open the item, confirm it, and
// look at what the store and the mocks hold afterwards. The users, references and expected values come from the capture
// answer key (support/capture-pack-seeds.ts). Test code only.
import { randomUUID } from "node:crypto";
import { PLACEHOLDER_CLIENT_ROLE_ID, POLICY_SETTER_ROLE_ID } from "../../data/synthetic/hub-records";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { ROLE_RIGHTS } from "../../packages/access-model/role-rights";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import type { StartedSystem } from "../helpers/started-system";
import { caseOf } from "./capture-pack-seeds";

/** The case's first user and first source reference, as most cases have one of each. */
export function firstOf(caseId: string): { userId: string; reference: string } {
  const found = caseOf(caseId);
  return { userId: found.users[0].userId, reference: String(found.sourceRefs?.[0]) };
}

export async function captureUserOn(system: StartedSystem, userId: string) {
  const token = await system.tokenFor(userId);
  const post = (path: string, body: unknown, headers: Record<string, string> = {}, requestId?: string): Promise<DoorReply> =>
    callBackend(system, token, "POST", `/api/v1/capture${path}`, { body, headers, requestId });

  const save = (reference: string, sourceType = "email", options: { key?: string; requestId?: string } = {}) =>
    post("/saves", { sourceType, reference }, { "idempotency-key": options.key ?? randomUUID() }, options.requestId);
  const open = (itemId: string) => post(`/items/${itemId}/review`, undefined);

  /** Saves a reference and opens the item it made or found. */
  async function saveAndOpen(reference: string, sourceType = "email"): Promise<DoorReply> {
    const saved = await save(reference, sourceType);
    if (typeof saved.body?.itemId !== "string") throw new Error(`The save made no item: ${saved.status} ${saved.text}`);
    return open(saved.body.itemId);
  }

  const get = (path: string, requestId?: string): Promise<DoorReply> =>
    callBackend(system, token, "GET", `/api/v1/capture${path}`, { requestId });

  /** The two headers of a change to an item: a key (new unless given) and the version the user read. */
  const changeHeaders = (version: string, key: string = randomUUID()) => ({ "idempotency-key": key, "if-match": version });
  const confirmWith = (itemId: string, version: string, body: unknown, key?: string): Promise<DoorReply> =>
    post(`/items/${itemId}/confirm`, body, changeHeaders(version, key));
  const dismiss = (itemId: string, version: string, key?: string): Promise<DoorReply> =>
    post(`/items/${itemId}/dismiss`, undefined, changeHeaders(version, key));

  /** Confirms an opened item as the review proposes it. `keep` says which attachments to keep, by name. */
  const confirm = (review: DoorReply, keep: readonly string[] = []): Promise<DoorReply> =>
    confirmWith(review.body.id, review.body.version, confirmBodyOf(review, keep));

  return { userId, token, post, get, save, open, saveAndOpen, confirm, confirmWith, dismiss };
}

/**
 * The confirm request of an opened item as the review proposes it: each matched person with a role, the first team,
 * `general`, and a choice for every file that can be stored.
 */
export function confirmBodyOf(review: DoorReply, keep: readonly string[] = []) {
  type Person = { personId?: string; personType?: string };
  const matched = (review.body.people as Person[]).filter((person) => person.personId !== undefined);
  const attachments = (review.body.attachments as Array<{ attachmentKey: string; name: string; storable: boolean }>)
    .filter((file) => file.storable).map((file) => ({ attachmentKey: file.attachmentKey, keep: keep.includes(file.name) }));
  return {
    type: review.body.interactionType as string, occurredAt: review.body.occurredAt as string, subject: review.body.title as string,
    people: matched.map((person) => ({
      person: String(person.personId), role: person.personType === "internal" ? PLACEHOLDER_CLIENT_ROLE_ID : POLICY_SETTER_ROLE_ID,
    })),
    scope: review.body.scopeChoices[0] as string, sensitivity: "general", attachments,
  };
}

/** Runs `work` while no role of the user holds the create right, the way a changed rule would take it away. */
export async function withoutCreateRight(userId: string, work: () => Promise<void>): Promise<void> {
  const roles = seededUsers().find((seeded) => seeded.hubUserId === userId)!.roles;
  const rights = roles.map((role) => ROLE_RIGHTS[role as keyof typeof ROLE_RIGHTS] as { create: unknown });
  const held = rights.map((right) => right.create);
  rights.forEach((right) => { right.create = []; });
  try {
    await work();
  } finally {
    rights.forEach((right, index) => { right.create = held[index]; });
  }
}

/** The values of an item that confirm, close and dismiss empty, as the store holds them (empty is "" or no value). */
export const keptValuesOf = (row: Record<string, unknown>): unknown[] =>
  [row.srih_proposedmatches, row.srih_proposedsummaryandfields, row.srih_notetext, row.srih_sharedidentity]
    .filter((value) => value !== undefined && value !== null && value !== "");

export const storedItem = (system: StartedSystem, itemId: string): Record<string, unknown> =>
  system.records.readRows("srih_captureitems").find((row) => row.srih_captureitemid === itemId)!;

/** Every stored capture item of one user, as the store holds it. */
export const storedItemsOf = (system: StartedSystem, userId: string) =>
  system.records.readRows("srih_captureitems").filter((row) => row._srih_user_value === userId);

export const mailRequests = (system: StartedSystem) => system.outlook.mail.mock.requestLog(system.outlook.mail.runId);
export const calendarRequests = (system: StartedSystem) => system.outlook.calendar.mock.requestLog(system.outlook.calendar.runId);
