// pr feedback 1, item 1 (FR-007, FR-016, NFR-SEC-L03; data-model §5.2): how an AI query entry names a document source.
// F-006's access log keeps an id only in its uuid form (AM-15) and writes anything else as `invalid:<length>`, which
// would leave the audit trail unable to say which document an answer cited. A document has no hub uuid, so it is
// named by a uuid version 5 built from its location. The same location always gives the same uuid, so an auditor
// recomputes it from `<driveId>:<itemId>` to match an entry. F-006 and its contract are unchanged.
import { createHash } from "node:crypto";

/**
 * The SRIH document namespace. Fixed for good: changing it would change every logged document id, and entries
 * already written could no longer be matched to their documents. It is a random uuid with no meaning of its own.
 */
export const SRIH_DOCUMENT_NAMESPACE = "3f6b2c1e-8d4a-4e7b-9c25-71a0d5e4b9f3";

/**
 * F-020: the namespace of AI Suggestion log row ids. A row's id is the v5 uuid of `<itemId>:<requestId>:<index>`, so a
 * retried write of the same proposal names the same rows and never doubles them. Fixed for good, like the one above.
 */
export const SRIH_AI_SUGGESTION_NAMESPACE = "b7d1e4a2-5c39-4f86-a0d2-9e3c6f18b574";

/**
 * F-020 (ADR-F020-04): the namespace of the commitments an AI draft becomes. A commitment's id is the v5 uuid of `<itemId>:<row>`,
 * and the ids of its links and history rows are made from the commitment's id, so the second phase of confirm, run again, names
 * the same rows and never makes a second commitment. Fixed for good, like the others.
 */
export const SRIH_AI_COMMITMENT_NAMESPACE = "5a0e7c93-d2b8-4e61-9f47-3b8c1d6a02e5";

/** A name-based uuid, version 5 (RFC 4122 §4.3): SHA-1 over the namespace's 16 bytes and then the name in UTF-8. */
export function uuidVersion5(namespace: string, name: string): string {
  const hash = createHash("sha1")
    .update(Buffer.from(namespace.replace(/-/g, ""), "hex"))
    .update(name, "utf8")
    .digest();
  // Keep the first 16 bytes; set the version (5) in byte 6 and the RFC 4122 variant (10xx) in byte 8.
  hash[6] = (hash[6] & 0x0f) | 0x50;
  hash[8] = (hash[8] & 0x3f) | 0x80;
  const hex = hash.subarray(0, 16).toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** The id an AI query entry logs for a document source: the v5 uuid of "<driveId>:<itemId>". */
export function documentLogIdOf(driveId: string, itemId: string): string {
  return uuidVersion5(SRIH_DOCUMENT_NAMESPACE, `${driveId}:${itemId}`);
}
