// One reconcile pass over the hub's elevations (FR-001, FR-004, FR-005, FR-007; decisions D-APR, D-LAPSE, D-CLK).
// The tool only ever holds what a person decided there. Everything that gives or ends access is decided here,
// on the hub's clock: this pass reads the tool, applies the hub's own check, and appends the steps.
// Safe to run again at once: a request with a deciding step is not looked at again.
import type { ElevationRequestRecord, ElevationStepRecord, PrivilegedAccessPort, ToolRequest } from "../ports";
import { type ApprovalGroups, checkApproval, elevationWindow } from "./approval-check";
import { deriveElevationView } from "./derive-view";
import { type ElevationDependencies, HUB_SERVICE, recordStep } from "./elevation-events";

export interface ReconcileSummary {
  approved: number;
  refused: number;
  lapsed: number;
  ended: number;
  /** Tool reads that failed. The request is tried again on the next pass. */
  toolFailures: number;
}

const MILLISECONDS_PER_MINUTE = 60_000;

const toolRequestIdOf = (steps: readonly ElevationStepRecord[]): string | undefined =>
  steps.find((step) => step.toolRequestId !== undefined)?.toolRequestId;

/** Reads every request once and moves each one on as far as the hub's own rules allow. */
export async function reconcileElevations(
  deps: ElevationDependencies,
  port: PrivilegedAccessPort,
  groups: ApprovalGroups,
): Promise<ReconcileSummary> {
  const summary: ReconcileSummary = { approved: 0, refused: 0, lapsed: 0, ended: 0, toolFailures: 0 };
  for (const request of await deps.store.listRequests()) {
    const steps = await deps.store.readSteps(request.requestId);
    const view = deriveElevationView(request, steps, deps.clock.now());
    if (view.outcome === "awaiting_approval") {
      await settleAwaiting(deps, port, groups, request, steps, summary);
    } else if (view.outcome === "approved" && !steps.some((step) => step.step === "ended" || step.step === "ended_early")) {
      await endIfDue(deps, port, request, steps, summary);
    }
  }
  return summary;
}

async function settleAwaiting(
  deps: ElevationDependencies,
  port: PrivilegedAccessPort,
  groups: ApprovalGroups,
  request: ElevationRequestRecord,
  steps: ElevationStepRecord[],
  summary: ReconcileSummary,
): Promise<void> {
  const toolRequestId = toolRequestIdOf(steps);
  if (toolRequestId === undefined) return; // The tool never accepted it, so there is nothing to read.

  let fromTool: ToolRequest;
  try {
    fromTool = await port.readRequest(toolRequestId);
  } catch {
    summary.toolFailures += 1;
    return;
  }
  const now = deps.clock.now();

  if (fromTool.state === "approved" && fromTool.approverId !== undefined) {
    const approverId = fromTool.approverId;
    const evidence = fromTool.decidedAt === undefined ? {} : { toolDecidedAt: fromTool.decidedAt };
    const result = checkApproval(
      {
        requesterId: request.requesterId,
        approverId,
        approverGroups: fromTool.approverGroups ?? [],
        submittedAt: new Date(request.submittedAt),
        requestedMinutes: request.requestedMinutes,
        ...evidence,
      },
      groups,
      now,
    );
    if (!result.ok) {
      await recordStep(deps, request, { step: "approval_refused_by_hub", actorId: approverId, detailCode: result.refusal, ...evidence });
      summary.refused += 1;
      return;
    }
    // Access starts when the hub reads the approval (D-CLK), and the approved end follows from that.
    const { start } = elevationWindow(now, request.requestedMinutes);
    await recordStep(deps, request, { step: "approved", actorId: approverId, at: start, ...evidence });
    await recordStep(deps, request, { step: "started", actorId: HUB_SERVICE, at: start });
    summary.approved += 1;
    return;
  }

  if (fromTool.state === "denied") {
    const evidence = fromTool.decidedAt === undefined ? {} : { toolDecidedAt: fromTool.decidedAt };
    await recordStep(deps, request, { step: "refused", actorId: fromTool.approverId ?? HUB_SERVICE, ...evidence });
    summary.refused += 1;
    return;
  }

  const lapsesAt = Date.parse(request.submittedAt) + request.requestedMinutes * MILLISECONDS_PER_MINUTE;
  if (now.getTime() >= lapsesAt) {
    await recordStep(deps, request, { step: "lapsed", actorId: HUB_SERVICE });
    summary.lapsed += 1;
  }
}

/** At the approved end the hub writes `ended`, then asks the tool whether it removed the access. */
async function endIfDue(
  deps: ElevationDependencies,
  port: PrivilegedAccessPort,
  request: ElevationRequestRecord,
  steps: ElevationStepRecord[],
  summary: ReconcileSummary,
): Promise<void> {
  const approved = steps.find((step) => step.step === "approved");
  if (!approved) return;
  const { end } = elevationWindow(new Date(approved.at), request.requestedMinutes);
  if (deps.clock.now() < end) return;

  await recordStep(deps, request, { step: "ended", actorId: HUB_SERVICE, at: end });
  summary.ended += 1;

  const toolRequestId = toolRequestIdOf(steps);
  if (toolRequestId === undefined) return;
  try {
    if ((await port.readRequest(toolRequestId)).removal === "failed") {
      await recordStep(deps, request, { step: "removal_failed", actorId: HUB_SERVICE });
    }
  } catch {
    // The hub's check already answers no. The failed removal cannot be confirmed now, so it is not recorded.
    summary.toolFailures += 1;
  }
}
