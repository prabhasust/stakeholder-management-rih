// The two portal faults that change a reply's content (portal-mock.md "Fault modes"). `down`, `slow` and
// `throttled` are shared with the feeds mock (mocks/shared/public-source-faults.ts). Both apply to `lodgeSubmission`
// and `getSubmissionReceipt` only, never to a test control.
import type { FaultMode } from "../shared/fault-modes";
import type { SourceReply } from "../shared/public-source-http";

/** `duplicate`: a lodging reaches the portal twice with the same `Idempotency-Key`, and the portal keeps one receipt (PP-06). */
export const deliveriesOf = (mode: FaultMode): number => (mode === "duplicate" ? 2 : 1);

/**
 * `bad_data`: the success status stays, and the body is valid JSON that is not a receipt: the unfinished JSON text of
 * FAULT-SYS-023-MALFORMED, carried as a JSON string. A lodging is still recorded once (it was made before the reply).
 */
export function withBadData(reply: SourceReply, mode: FaultMode, payload: string): SourceReply {
  return mode === "bad_data" ? { ...reply, body: payload } : reply;
}
