// The current state of an elevation, worked out from the steps appended to its request (FR-005, FR-008, decision D-STO).
// Nothing here is stored. A step is never rewritten: a later happening is a new step, and this reads them all.
import type { ElevationRequestRecord, ElevationStepRecord, SensitivityLevel } from "../ports";

export type RequestOutcome =
  | "refused_at_submission"
  | "awaiting_approval"
  | "approved"
  | "refused"
  | "approval_refused_by_hub"
  | "lapsed";

export type RemovalOutcome = "not_due" | "done" | "failed";
export type EndReason = "expired" | "ended_early";

/** One elevation request as the access report and the BFF show it (contracts/elevation-api.openapi.yaml, ElevationRequestView). */
export interface ElevationView {
  requestId: string;
  requesterId: string;
  approverId?: string;
  role: string;
  scopesOpened: string[];
  levelsOpened: SensitivityLevel[];
  reason: string;
  requestedMinutes: number;
  submittedAt: string;
  outcome: RequestOutcome;
  refusalCode?: string;
  actualStart?: string;
  approvedEnd?: string;
  actualEnd?: string;
  endReason?: EndReason;
  removalOutcome?: RemovalOutcome;
}

/** The steps that settle the outcome. The first of these in time order wins. */
const TERMINAL_STEPS = ["refused_at_submission", "approved", "refused", "approval_refused_by_hub", "lapsed"] as const;
type TerminalStep = (typeof TERMINAL_STEPS)[number];

/** Steps that name the person who decided. */
const DECISION_STEPS = ["approved", "refused", "approval_refused_by_hub"];
/** Steps that carry a refusal code worth showing. */
const CODED_STEPS = ["refused_at_submission", "approval_refused_by_hub"];

const MILLISECONDS_PER_MINUTE = 60_000;

function isTerminal(step: string): step is TerminalStep {
  return (TERMINAL_STEPS as readonly string[]).includes(step);
}

/** Steps in time order; steps at the same time keep the order they were appended. */
function inTimeOrder(steps: readonly ElevationStepRecord[]): ElevationStepRecord[] {
  return steps
    .map((step, position) => ({ step, position }))
    .sort((a, b) => Date.parse(a.step.at) - Date.parse(b.step.at) || a.position - b.position)
    .map((entry) => entry.step);
}

/**
 * Works out the outcome and the times. `now` decides only whether an approved end has been reached yet.
 * A request with no terminal step is awaiting approval, whether or not the tool has accepted it, and gives no access.
 */
export function deriveElevationView(
  request: ElevationRequestRecord,
  steps: readonly ElevationStepRecord[],
  now: Date,
): ElevationView {
  const ordered = inTimeOrder(steps);
  const deciding = ordered.find((step) => isTerminal(step.step));
  const outcome: RequestOutcome = deciding ? (deciding.step as TerminalStep) : "awaiting_approval";

  const view: ElevationView = {
    requestId: request.requestId,
    requesterId: request.requesterId,
    role: request.role,
    scopesOpened: [...request.scopesOpened],
    levelsOpened: [...request.levelsOpened],
    reason: request.reason,
    requestedMinutes: request.requestedMinutes,
    submittedAt: request.submittedAt,
    outcome,
  };
  if (deciding && DECISION_STEPS.includes(deciding.step)) view.approverId = deciding.actorId;
  if (deciding && CODED_STEPS.includes(deciding.step) && deciding.detailCode) view.refusalCode = deciding.detailCode;
  if (deciding?.step === "approved") addElevationTimes(view, deciding, ordered, now);
  return view;
}

function addElevationTimes(view: ElevationView, approved: ElevationStepRecord, ordered: ElevationStepRecord[], now: Date): void {
  const start = Date.parse(approved.at);
  const approvedEnd = start + view.requestedMinutes * MILLISECONDS_PER_MINUTE;
  view.actualStart = approved.at;
  view.approvedEnd = new Date(approvedEnd).toISOString();

  const endedEarly = ordered.find((step) => step.step === "ended_early");
  if (endedEarly) {
    view.actualEnd = endedEarly.at;
    view.endReason = "ended_early";
  } else if (now.getTime() >= approvedEnd) {
    // The hub treats the elevation as ended from this time, whatever the tool managed to do (FR-005).
    view.actualEnd = view.approvedEnd;
    view.endReason = "expired";
  }

  const ended = view.actualEnd !== undefined;
  const removalFailed = ordered.some((step) => step.step === "removal_failed");
  view.removalOutcome = removalFailed ? "failed" : ended ? "done" : "not_due";
}
