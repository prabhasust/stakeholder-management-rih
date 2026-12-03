// Every happening in an elevation goes through here: it is appended to the step table (FR-008) and, for the
// steps that are events, queued for the monitoring tool (FR-007). One door means no step is recorded without
// its event, and no event is sent without its step.
import { enqueueSecurityEvent } from "../events/outbox";
import type {
  Clock,
  ElevationRecordStore,
  ElevationRequestRecord,
  ElevationStep,
  ElevationStepRecord,
  EventResult,
  SecurityEventOutbox,
  StoreOnlyStep,
} from "../ports";

export interface ElevationDependencies {
  store: ElevationRecordStore;
  outbox: SecurityEventOutbox;
  clock: Clock;
  /** A new identifier (a UUID in production). A parameter so a test can name the rows. */
  newId(): string;
}

/** The step actor when the hub itself wrote the step (data-model.md section 2). */
export const HUB_SERVICE = "hub-service";

/** The table the event's record reference points at (data-model.md section 3, P-07). */
export const ELEVATION_TABLE = "srih_elevationrequest";

export interface NewStep {
  step: ElevationStep | StoreOnlyStep;
  actorId: string;
  /** The hub's clock when the step is recorded; defaults to now. */
  at?: Date;
  detailCode?: string;
  toolRequestId?: string;
  toolDecidedAt?: string;
}

/** Steps where no access was given or access did not happen as asked; the monitoring tool reads them as `denied`. */
const DENIED_STEPS: readonly ElevationStep[] = ["refused_at_submission", "refused", "approval_refused_by_hub", "lapsed"];

/** Steps that carry a refusal code in the event's detail. */
const REFUSAL_STEPS: readonly ElevationStep[] = ["refused_at_submission", "approval_refused_by_hub"];

function resultOf(step: ElevationStep): EventResult {
  if (step === "removal_failed") return "failed";
  return DENIED_STEPS.includes(step) ? "denied" : "allowed";
}

/** Writes the step, then queues its event. A store-only step (`tool_accepted`) queues nothing. */
export async function recordStep(
  deps: ElevationDependencies,
  request: ElevationRequestRecord,
  input: NewStep,
): Promise<ElevationStepRecord> {
  const at = (input.at ?? deps.clock.now()).toISOString();
  const record: ElevationStepRecord = {
    stepId: deps.newId(),
    requestId: request.requestId,
    step: input.step,
    at,
    actorId: input.actorId,
    detailCode: input.detailCode ?? null,
    ...(input.toolRequestId === undefined ? {} : { toolRequestId: input.toolRequestId }),
    ...(input.toolDecidedAt === undefined ? {} : { toolDecidedAt: input.toolDecidedAt }),
  };
  await deps.store.appendStep(record);

  if (input.step !== "tool_accepted") {
    const step = input.step;
    const detail = REFUSAL_STEPS.includes(step) && input.detailCode ? `step=${step};refusal=${input.detailCode}` : `step=${step}`;
    await enqueueSecurityEvent(deps.outbox, deps.clock, `elevation:${record.stepId}`, {
      time: at,
      source: "srih-hub",
      type: "privilege.elevated",
      // The person the step is about: the requester, or the approver for a decision the approver made.
      user: input.actorId === HUB_SERVICE ? request.requesterId : input.actorId,
      scope: "hub",
      sensitivity: "general",
      record: { table: ELEVATION_TABLE, id: request.requestId },
      result: resultOf(step),
      detail,
    });
  }
  return record;
}
