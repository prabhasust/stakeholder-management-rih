// What F-018's door tests do on a started system as one seeded user: save a reference, open the item, confirm it, and
// look at what the store and the mocks hold afterwards. The users, references and expected values come from the capture
// answer key (support/capture-pack-seeds.ts). Test code only.
import { randomUUID } from "node:crypto";
import { PLACEHOLDER_CLIENT_ROLE_ID, POLICY_SETTER_ROLE_ID } from "../../data/synthetic/hub-records";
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

  /**
   * Confirms an opened item as the review proposes it: each matched person with a role, the first team, `general`.
   * `keep` says which attachments to keep, by name.
   */
  function confirm(review: DoorReply, keep: readonly string[] = []): Promise<DoorReply> {
    type Person = { personId?: string; personType?: string };
    const matched = (review.body.people as Person[]).filter((person) => person.personId !== undefined);
    const attachments = (review.body.attachments as Array<{ attachmentKey: string; name: string; storable: boolean }>)
      .filter((file) => file.storable).map((file) => ({ attachmentKey: file.attachmentKey, keep: keep.includes(file.name) }));
    const body = {
      type: review.body.interactionType, occurredAt: review.body.occurredAt, subject: review.body.title,
      people: matched.map((person) => ({
        person: person.personId, role: person.personType === "internal" ? PLACEHOLDER_CLIENT_ROLE_ID : POLICY_SETTER_ROLE_ID,
      })),
      scope: review.body.scopeChoices[0], sensitivity: "general", attachments,
    };
    return post(`/items/${review.body.id}/confirm`, body, { "idempotency-key": randomUUID(), "if-match": review.body.version });
  }

  return { userId, token, post, save, open, saveAndOpen, confirm };
}

/** Every stored capture item of one user, as the store holds it. */
export const storedItemsOf = (system: StartedSystem, userId: string) =>
  system.records.readRows("srih_captureitems").filter((row) => row._srih_user_value === userId);

export const mailRequests = (system: StartedSystem) => system.outlook.mail.mock.requestLog(system.outlook.mail.runId);
export const calendarRequests = (system: StartedSystem) => system.outlook.calendar.mock.requestLog(system.outlook.calendar.runId);
