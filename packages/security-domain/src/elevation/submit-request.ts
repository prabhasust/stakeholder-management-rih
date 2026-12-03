// Submission rules for an elevation request (FR-002, FR-004; sequence S-1).
// A request with a missing or malformed item is answered and records nothing. A request that is well formed
// but not allowed (role not on the list, over the maximum) is recorded and refused, so the access report shows it.
// A request that passes is passed to the privileged access tool and waits for a client approver. Nothing here gives access.
import type { PrivilegedAccessPort, SensitivityLevel, SubmissionRefusal } from "../ports";
import type { SupportRole } from "../settings";
import { type ElevationDependencies, HUB_SERVICE, recordStep } from "./elevation-events";

/** The two settings the submission rules read. */
export interface SubmitSettings {
  /** Absent: no request is accepted (FR-004). */
  maxElevationMinutes: number | undefined;
  /** Empty: no request is accepted (FR-002). */
  supportRoles: readonly SupportRole[];
}

export type RequestItem = "role" | "reason" | "minutes";

export type SubmitOutcome =
  /** An item is missing or malformed: nothing was recorded. */
  | { kind: "invalid"; field: RequestItem }
  /** Recorded and refused at submission. `maximumMinutes` is given for `over_maximum` so the caller can be told. */
  | { kind: "refused"; requestId: string; refusalCode: Exclude<SubmissionRefusal, "tool_unavailable">; maximumMinutes?: number }
  /** Recorded and waiting for approval. */
  | { kind: "accepted"; requestId: string }
  /** Recorded, but the tool could not be reached, so there is no request to approve and no access. */
  | { kind: "tool_unavailable"; requestId: string };

const ROLE_PATTERN = /^[A-Za-z0-9._-]{1,64}$/;
const MAX_REASON_LENGTH = 500;

interface CheckedBody {
  role: string;
  reason: string;
  minutes: number;
}

/** The first missing or malformed item, in the order role, reason, minutes. */
function checkBody(body: unknown): CheckedBody | RequestItem {
  const fields = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  const { role, reason, minutes } = fields;

  if (typeof role !== "string" || !ROLE_PATTERN.test(role)) return "role";
  const trimmedReason = typeof reason === "string" ? reason.trim() : "";
  if (trimmedReason.length < 1 || trimmedReason.length > MAX_REASON_LENGTH) return "reason";
  if (typeof minutes !== "number" || !Number.isInteger(minutes) || minutes < 1) return "minutes";
  return { role, reason: trimmedReason, minutes };
}

/** Does this failure mean the tool could not be reached, rather than a fault in what we sent? */
function toolWasNotReached(thrown: unknown): boolean {
  const category = (thrown as { category?: unknown } | null)?.category;
  return category === "unavailable" || category === "timeout" || category === "throttled";
}

export async function submitElevationRequest(
  deps: ElevationDependencies,
  settings: SubmitSettings,
  port: PrivilegedAccessPort,
  requesterId: string,
  body: unknown,
): Promise<SubmitOutcome> {
  const checked = checkBody(body);
  if (typeof checked === "string") return { kind: "invalid", field: checked };

  const role = settings.supportRoles.find((candidate) => candidate.roleId === checked.role);
  const maximum = settings.maxElevationMinutes;
  const refusal: Exclude<SubmissionRefusal, "tool_unavailable"> | undefined =
    role === undefined ? "role_not_on_list" : maximum === undefined || checked.minutes > maximum ? "over_maximum" : undefined;

  // The scopes and levels are copied now, so the report shows what this request opened even if the setting changes later.
  const request = {
    requestId: deps.newId(),
    requesterId,
    role: checked.role,
    scopesOpened: role === undefined ? [] : [...role.scopes],
    levelsOpened: role === undefined ? [] : ([...role.levels] as SensitivityLevel[]),
    reason: checked.reason,
    requestedMinutes: checked.minutes,
    submittedAt: deps.clock.now().toISOString(),
  };
  await deps.store.appendRequest(request);

  if (refusal !== undefined) {
    await recordStep(deps, request, { step: "refused_at_submission", actorId: requesterId, detailCode: refusal });
    return refusal === "over_maximum" && maximum !== undefined
      ? { kind: "refused", requestId: request.requestId, refusalCode: refusal, maximumMinutes: maximum }
      : { kind: "refused", requestId: request.requestId, refusalCode: refusal };
  }

  await recordStep(deps, request, { step: "requested", actorId: requesterId });
  try {
    // The hub's request id is the idempotency key, so a repeated call cannot make a second request in the tool.
    const { toolRequestId } = await port.createRequest(
      { user: requesterId, role: checked.role, reason: checked.reason, minutes: checked.minutes },
      request.requestId,
    );
    await recordStep(deps, request, { step: "tool_accepted", actorId: HUB_SERVICE, toolRequestId });
    return { kind: "accepted", requestId: request.requestId };
  } catch (thrown) {
    if (!toolWasNotReached(thrown)) throw thrown;
    await recordStep(deps, request, { step: "refused_at_submission", actorId: requesterId, detailCode: "tool_unavailable" });
    return { kind: "tool_unavailable", requestId: request.requestId };
  }
}
