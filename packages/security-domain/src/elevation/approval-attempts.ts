// Two things only the tool can tell the hub, both sent as events and neither changing anyone's access (FR-003, FR-007):
//  - an elevation made straight in the tool, which the hub never asked for (`step=unmatched`);
//  - an approval the tool itself refused (`access.denied`, `action=approve_elevation`), so it is on record
//    even though no elevation followed (P-16).
// Each is queued under a key made from the tool's own identifiers, so reading the same item twice sends it once.
import { enqueueSecurityEvent } from "../events/outbox";
import type { ApprovalAttempt, ToolRequest } from "../ports";
import { ELEVATION_TABLE, type ElevationDependencies } from "./elevation-events";

/** The hub request behind each tool request id the hub knows, from the steps of every request. */
export type KnownToolRequests = ReadonlyMap<string, string>;

export async function knownToolRequests(deps: ElevationDependencies): Promise<KnownToolRequests> {
  const known = new Map<string, string>();
  for (const request of await deps.store.listRequests()) {
    for (const step of await deps.store.readSteps(request.requestId)) {
      if (step.toolRequestId !== undefined) known.set(step.toolRequestId, request.requestId);
    }
  }
  return known;
}

/** Queues an event for a tool request the hub did not make. Returns true when it was new. */
export async function reportUnmatched(deps: ElevationDependencies, known: KnownToolRequests, item: ToolRequest): Promise<boolean> {
  if (known.has(item.id)) return false;
  const queued = await enqueueSecurityEvent(deps.outbox, deps.clock, `unmatched:${item.id}`, {
    time: deps.clock.now().toISOString(),
    source: "srih-hub",
    type: "privilege.elevated",
    user: item.user,
    scope: "hub",
    sensitivity: "general",
    record: { table: "pam_request", id: item.id },
    result: "allowed",
    detail: "step=unmatched",
  });
  return queued === "inserted";
}

/** Queues an event for an approval the tool refused. An attempt the tool accepted is ignored here: reconcile handles it. */
export async function reportRefusedAttempt(deps: ElevationDependencies, known: KnownToolRequests, attempt: ApprovalAttempt): Promise<boolean> {
  if (attempt.accepted) return false;
  const refusal = attempt.refusal ? `;refusal=${attempt.refusal}` : "";
  // The attempt names the tool's request. If the hub made it, the event points at the hub's record; if not, at the tool's.
  const hubRequestId = known.get(attempt.requestId);
  const record = hubRequestId ? { table: ELEVATION_TABLE, id: hubRequestId } : { table: "pam_request", id: attempt.requestId };
  const queued = await enqueueSecurityEvent(deps.outbox, deps.clock, `approval-attempt:${attempt.requestId}:${attempt.attemptId}`, {
    time: attempt.at,
    source: "srih-hub",
    type: "access.denied",
    user: attempt.approverId,
    scope: "hub",
    sensitivity: "general",
    record,
    result: "denied",
    detail: `action=approve_elevation${refusal}`,
  });
  return queued === "inserted";
}
