// F-016 T029: the two gateways "View source" reads through, each already bound to the signed-in user. The backend is
// given these, never a connector, so a source is only ever read as the user (ADR-F016-06). There is none for a
// calendar event: until DEC-F016-09 is approved no event is read at all.
import type { VerifiedClaims } from "../auth/token-verifier";
import type { UserDocuments } from "../documents/documents-gateway";
import type { UserMail } from "../outlook/mail-gateway";

export interface SourceGateways {
  /** The user's own mailbox, for this request. */
  mailFor(claims: VerifiedClaims, requestId: string): UserMail;
  /** The document store as the user, for this request; undefined when the user has no token for it (fail closed). */
  documentsFor(claims: VerifiedClaims, requestId: string): UserDocuments | undefined;
}
