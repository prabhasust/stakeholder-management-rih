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
