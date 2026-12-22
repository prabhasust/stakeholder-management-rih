// Event keys and the once-only row id (FR-008, FR-043, data-model sections 2 and 4). A row's id is made from its event
// and its recipient, so raising the same event twice, or naming one person twice, gives the same id and the store's
// "second create is refused" rule keeps one row. A key never holds a title, name or date other than a day.
import { createHash } from "node:crypto";

/** Fixed namespace for notification row ids. Any fixed UUID works; this one is only for F-032 (data-model section 2). */
export const NOTIFICATION_NAMESPACE = "6f1c2a9e-4b7d-5c3a-8e21-0d9f5a7b3c14";

export type PositionOutcome = "submitted" | "approved" | "returned";

/** A key part may not hold the separator, or two different events could share one key. */
function part(value: string | number): string {
  const text = String(value);
  if (text === "" || text.includes(":")) throw new Error(`An event key part cannot be empty or hold ":" (got "${text}").`);
  return text;
}

export function reminderEventKey(commitmentId: string, day: string): string {
  return `reminder:${part(commitmentId)}:${part(day)}`;
}

export function positionEventKey(positionId: string, versionId: string, outcome: PositionOutcome, submissionNumber: number): string {
  return `position:${part(positionId)}:${part(versionId)}:${outcome}:${part(submissionNumber)}`;
}

export function escalationEventKey(escalationEventId: string): string {
  return `escalation:${part(escalationEventId)}`;
}

/**
 * `stakeholderVersion` is the stakeholder's version the change is made on (the If-Match the user sent): a second change must be made on a later
 * version, so it is a new event, and a repeat of the same send is the same event. It is text because the store's versions are opaque.
 */
export function ownerChangeEventKey(stakeholderId: string, stakeholderVersion: number | string): string {
  return `owner-change:${part(stakeholderId)}:${part(stakeholderVersion)}`;
}

/** UUID version 5 (RFC 4122 section 4.3): SHA-1 of the namespace bytes then the name, with version and variant bits set. */
export function uuidV5(name: string, namespace: string): string {
  const namespaceBytes = Buffer.from(namespace.replaceAll("-", ""), "hex");
  const hash = createHash("sha1").update(namespaceBytes).update(name, "utf8").digest();
  const bytes = Buffer.from(hash.subarray(0, 16));
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function notificationRowId(eventKey: string, recipient: string): string {
  return uuidV5(`${eventKey}:${recipient}`, NOTIFICATION_NAMESPACE);
}
