// F-024 T022 (FR-005; ADR-F024-06, research R-05): the id of one upload. It is the Document record's id and the prefix
// of the stored file's name (F-007), so a retry names the same file and the same record and nothing is stored twice,
// even after the backend restarts and has forgotten its kept replies.
import { createHash } from "node:crypto";
import { uuidVersion5 } from "../assistant/document-log-id";

/**
 * The F-024 upload namespace. Fixed for good: changing it would give every earlier upload a new id, and a retry would
 * store a second copy. A random uuid with no meaning of its own.
 */
export const UPLOAD_ID_NAMESPACE = "9d2c4f60-5b7e-4a1d-8c36-e0a4b71f2d58";

export interface UploadIdInput {
  /** The signed-in user's object id, never a value from the request body. */
  userObjectId: string;
  parentTable: string;
  parentRecord: string;
  title: string;
  content: Buffer;
}

/**
 * UUID version 5 of "user | parent kind | parent record | title | SHA-256 of the bytes". The bytes enter as a hash of
 * fixed length, so a "|" inside a title or in the content cannot make two different uploads read as one. Type, date and
 * topics are left out on purpose: the same file sent again with other values is the same upload (FR-005).
 */
export function uploadIdOf(input: UploadIdInput): string {
  const contentHash = createHash("sha256").update(input.content).digest("hex");
  const name = [input.userObjectId, input.parentTable, input.parentRecord, input.title, contentHash].join("|");
  return uuidVersion5(UPLOAD_ID_NAMESPACE, name);
}
