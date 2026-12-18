// Test support for F-035's change to the record store (CR-F035-01): the fields of a new entry, follow, mention and noted
// mark. The record is a person from the pack's records seed and the people are seeded hub users, so no test hand-writes a
// business record that the pack holds. Values here are test inputs, never expected results.
import { randomUUID } from "node:crypto";
import type { RecordFields } from "../../connectors/record-store/port";
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";
import { listSeededUsers } from "../../mocks/shared/persona";
import { LEAD, seededExternalPerson, type RegisterStoreHarness } from "./register-store-harness";

export const NOW = "2026-12-10T01:00:00.000Z";

/** The hub user id of a seeded persona: who a row names as its writer. */
export const hubUserOf = (personaId: string): string => resolveSeededUserId(personaId) as string;

/** The seeded person every business persona of the network scope can read; the four tables hang from it. */
export const recordPersonId = (): string => seededExternalPerson().mockSeedForm.contactid as string;

export function newActivityFields(writer: string = LEAD, overrides: RecordFields = {}): RecordFields {
  return {
    recordTable: "person", record: recordPersonId(), change: "created", occurredOn: NOW,
    actor: hubUserOf(writer), actorName: "Synthetic Writer", ...overrides,
  };
}

export function newFollowFields(writer: string = LEAD, overrides: RecordFields = {}): RecordFields {
  return { follower: hubUserOf(writer), recordTable: "person", record: recordPersonId(), following: true, since: NOW, stoppedOn: null, ...overrides };
}

export function newMentionFields(writer: string, recipientPersona: string, overrides: RecordFields = {}): RecordFields {
  return {
    mentionKey: randomUUID(), author: hubUserOf(writer), authorName: "Synthetic Writer", recipient: hubUserOf(recipientPersona),
    recordTable: "person", record: recordPersonId(), sentOn: NOW, ...overrides,
  };
}

export function newNotedMarkFields(writer: string, itemAuthorPersona: string | null, overrides: RecordFields = {}): RecordFields {
  return {
    notedBy: hubUserOf(writer), itemAuthor: itemAuthorPersona === null ? null : hubUserOf(itemAuthorPersona), itemKind: "change", itemId: randomUUID(),
    recordTable: "person", record: recordPersonId(), noted: true, notedOn: NOW, ...overrides,
  };
}

/** A seeded persona other than the lead who can read the record; the party who is not the writer. Throws when none can. */
export async function otherReader(store: RegisterStoreHarness, not: string[] = [LEAD]): Promise<string> {
  for (const user of listSeededUsers()) {
    if (not.includes(user.personaId)) continue;
    const read = await store.connector.readRecord(store.as(user.personaId), "person", recordPersonId(), ["familyName"]);
    if (read.status === "success") return user.personaId;
  }
  throw new Error("No other seeded user can read the seeded person.");
}
