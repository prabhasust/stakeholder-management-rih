// Expectation checkers (FR-013, SIM 7.3, PD-14). A kind with no registered checker is "not checked", never passed:
// the features that own capture and the security monitor register theirs later.
import type {
  EventType, Expectation, ExpectationKind, ExpectationResult, ProbeResult, RunLogEntry,
} from "./types";

export interface StepFacts {
  id?: string;
  /** 1-based position in the file. */
  index: number;
  eventType: EventType;
  simulatedMs: number;
}

export interface CheckContext {
  steps: StepFacts[];
  /** One entry per step, in file order, including steps that were not played. */
  events: RunLogEntry[];
  probe?: { result: ProbeResult; probeReportId: string };
  /** What each `direct-call` step received, by step id. */
  directCallReplies: Map<string, { status: number; retryAfter: boolean }>;
  state: "finished" | "abandoned" | "stopped";
}

export type CheckerReply =
  | { outcome: "pass" | "fail"; actual: string }
  | { notChecked: "checker-not-present" | "source-not-in-run" };

export type Checker = (value: unknown, context: CheckContext) => CheckerReply;

export class ExpectationCheckers {
  private readonly byKind = new Map<string, Checker>();

  public register(kind: ExpectationKind, checker: Checker): void {
    this.byKind.set(kind, checker);
  }

  public get(kind: string): Checker | undefined {
    return this.byKind.get(kind);
  }
}

function stepNamed(context: CheckContext, id: unknown): StepFacts | undefined {
  return context.steps.find((step) => step.id === id);
}

const checkTargetReceived: Checker = (value, context) => {
  const { step: id, event } = value as { step: string; event: string };
  const step = stepNamed(context, id);
  const entry = step && context.events[step.index - 1];
  if (!step || !entry) return { notChecked: "source-not-in-run" };
  // Only a refusal proves the target did not receive it. Not present, errored or not played cannot be told either way.
  if (entry.outcome === "target-refused") return { outcome: "fail", actual: entry.outcome };
  if (entry.outcome !== "played") return { notChecked: "source-not-in-run" };
  return { outcome: step.eventType === event ? "pass" : "fail", actual: `played ${step.eventType}` };
};

const checkEventOutcome: Checker = (value, context) => {
  const { step: id, outcome } = value as { step: string; outcome: string };
  const step = stepNamed(context, id);
  const entry = step && context.events[step.index - 1];
  if (!entry) return { notChecked: "source-not-in-run" };
  return { outcome: entry.outcome === outcome ? "pass" : "fail", actual: entry.outcome };
};

const checkProbeResult: Checker = (value, context) => {
  if (!context.probe) return { notChecked: "source-not-in-run" };
  return { outcome: context.probe.result === value ? "pass" : "fail", actual: context.probe.result };
};

const checkDirectCallReply: Checker = (value, context) => {
  const { step: id, status, retry_after: retryAfter } = value as { step: string; status: number; retry_after?: boolean };
  const reply = context.directCallReplies.get(id);
  if (!reply) return { notChecked: "source-not-in-run" };
  const matches = reply.status === status && (retryAfter === undefined || retryAfter === reply.retryAfter);
  return { outcome: matches ? "pass" : "fail", actual: `${reply.status}${reply.retryAfter ? " with a retry time" : ""}` };
};

/** The four checkers F-043 owns; capture_item_for, no_capture_item_for and siem_event belong to later features. */
export const sharedExpectationCheckers = new ExpectationCheckers();
sharedExpectationCheckers.register("target_received", checkTargetReceived);
sharedExpectationCheckers.register("event_outcome", checkEventOutcome);
sharedExpectationCheckers.register("probe_result", checkProbeResult);
sharedExpectationCheckers.register("direct_call_reply", checkDirectCallReply);

const OPTION_KEYS = ["within_minutes", "after_step"];

/** The step an expectation points at, for the kinds that point at one. */
function checkedStep(kind: string, value: unknown, context: CheckContext): StepFacts | undefined {
  if (!["target_received", "event_outcome", "direct_call_reply"].includes(kind)) return undefined;
  return stepNamed(context, (value as { step?: string }).step);
}

/** The step `within_minutes` counts from: `after_step`, else the last step by simulated time (PD-14). */
function referenceStep(expectation: Expectation, context: CheckContext): StepFacts | undefined {
  if (typeof expectation.after_step === "string") return stepNamed(context, expectation.after_step);
  return [...context.steps].sort((first, second) => second.simulatedMs - first.simulatedMs || second.index - first.index)[0];
}

type Window = "ok" | "late" | "not-elapsed";

function checkWindow(expectation: Expectation, step: StepFacts | undefined, context: CheckContext): Window {
  const minutes = expectation.within_minutes;
  if (typeof minutes !== "number" || !step) return "ok";
  const unplayed = context.events[step.index - 1]?.outcome === "not-played";
  if (unplayed && context.state !== "finished") return "not-elapsed";
  const reference = referenceStep(expectation, context);
  return reference && step.simulatedMs - reference.simulatedMs > minutes * 60 * 1000 ? "late" : "ok";
}

function checkOne(expectation: Expectation, index: number, context: CheckContext, checkers: ExpectationCheckers): ExpectationResult {
  const kind = Object.keys(expectation).find((key) => !OPTION_KEYS.includes(key)) as ExpectationKind;
  const value = expectation[kind];
  const expected = `${kind}: ${JSON.stringify(value)}${typeof expectation.within_minutes === "number" ? ` within ${expectation.within_minutes} minutes` : ""}`.slice(0, 300);
  const base = { index, kind, expected };
  const checker = checkers.get(kind);
  if (!checker) return { ...base, outcome: "not-checked", reason: "checker-not-present" };
  const window = checkWindow(expectation, checkedStep(kind, value, context), context);
  if (window === "not-elapsed") return { ...base, outcome: "not-checked", reason: "window-not-elapsed" };
  const reply = checker(value, context);
  if ("notChecked" in reply) return { ...base, outcome: "not-checked", reason: reply.notChecked };
  return { ...base, actual: reply.actual, outcome: window === "late" ? "fail" : reply.outcome };
}

/** One result per expectation, in file order. */
export function checkExpectations(
  expectations: readonly Expectation[], context: CheckContext, checkers: ExpectationCheckers = sharedExpectationCheckers,
): ExpectationResult[] {
  return expectations.map((expectation, position) => checkOne(expectation, position + 1, context, checkers));
}
