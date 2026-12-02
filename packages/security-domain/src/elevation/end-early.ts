// The requester ends their own elevation before its approved end (FR-006).
// The hub's record decides: from the step written here, the hub's check answers no (FR-005).
// Asking the tool to remove the access comes second, and if it fails that is recorded, not hidden.
import type { PrivilegedAccessPort } from "../ports";
import { deriveElevationView } from "./derive-view";
import { type ElevationDependencies, HUB_SERVICE, recordStep } from "./elevation-events";

/** `not_found` covers a request that does not exist and one that belongs to someone else, so neither can be probed. */
export type EndEarlyOutcome = { kind: "ended" } | { kind: "not_active" } | { kind: "not_found" };

export async function endElevationEarly(
  deps: ElevationDependencies,
  port: PrivilegedAccessPort,
  requestId: string,
  callerId: string,
): Promise<EndEarlyOutcome> {
  const request = await deps.store.readRequest(requestId);
  if (!request || request.requesterId !== callerId) return { kind: "not_found" };

  const steps = await deps.store.readSteps(requestId);
  const now = deps.clock.now();
  const view = deriveElevationView(request, steps, now);
  if (view.outcome !== "approved" || view.actualEnd !== undefined) return { kind: "not_active" };

  await recordStep(deps, request, { step: "ended_early", actorId: callerId });

  const toolRequestId = steps.find((step) => step.toolRequestId)?.toolRequestId;
  try {
    if (!toolRequestId) throw new Error("The tool never accepted this request");
    await port.endElevation(toolRequestId);
  } catch {
    await recordStep(deps, request, { step: "removal_failed", actorId: HUB_SERVICE, detailCode: "end_early_failed" });
  }
  return { kind: "ended" };
}
