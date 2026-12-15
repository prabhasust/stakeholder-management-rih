// F-016 FR-017: what makes it safe to send an interaction write again after its outcome was lost.
// - The ids of a new interaction and its links come from the caller and the Idempotency-Key, so the same send can only
//   ever make the same records, even after the hub has restarted.
// - A write is noted before it is sent, so a repeat that finds the change already made can say so, in place of refusing
//   the change the user just made. The note is kept in memory for the same 24 hours as a kept reply.
import { createHash } from "node:crypto";
import type { VerifiedClaims } from "../auth/token-verifier";
import type { RegisterDoorServices } from "./register-door-call";

/** One send of one write, as the Idempotency-Key names it. */
export interface Send {
  claims: VerifiedClaims;
  operation: string;
  id?: string;
  key: string;
}

/** The id of one record that a send makes: the same caller, key and part always give the same uuid. */
export function idFromKey(send: Pick<Send, "claims" | "key">, part: string): string {
  const hex = createHash("sha256").update(`${send.claims.oid} ${send.key.toLowerCase()} ${part}`).digest("hex");
  // Shaped as a version 8 (custom) uuid.
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

const noteRoute = (send: Send): string => `sent ${send.operation} ${send.id ?? ""}`;

/** Whether this caller has already sent a write with this key to the store. */
export function wasSent(services: Pick<RegisterDoorServices, "replies">, send: Send): boolean {
  return services.replies!.kept.replayOf(send.claims.oid, noteRoute(send), send.key) !== undefined;
}

/** Notes that the write is about to be sent. */
export function noteSent(services: Pick<RegisterDoorServices, "replies">, send: Send): void {
  // The note holds no reply; only that it is there is read.
  services.replies!.kept.keep(send.claims.oid, noteRoute(send), send.key, { kind: "problem", problem: { kind: "outcome_unknown" } });
}
