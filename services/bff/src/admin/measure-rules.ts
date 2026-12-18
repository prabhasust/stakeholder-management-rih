// F-034 T034 (FR-025 to FR-028; data-model section 6): the status rules of the six success measures, as plain functions with no
// store in them, so each rule can be read and tested on its own. The one rule behind most of them: no data is never "Met"
// (FR-026). An empty counted set, no pilot user and no manual result are each "Not measured yet", with its reason.

export type MeasureStatus = "met" | "not-met" | "not-measured-yet";
export type StatusReason = "not-merged" | "no-data" | "no-result";

/** A manual result as the store holds it (`srih_measureresult`), with the time the store made it. */
export interface StoredMeasureResult {
  id: string;
  measure: "six-week-question" | "ai-trust-permission-tests";
  met: boolean;
  checkedOn: string;
  checkedBy: string;
  note?: string;
  createdOn: string;
}

/** A manual result as the contract shows it (ManualResult). */
export interface ManualResultView {
  id: string; measure: StoredMeasureResult["measure"]; met: boolean; checkedOn: string; checkedBy: string; note?: string; enteredOn: string;
}

/** What a rule decides: the status, why it is not measured, and the value and period it was worked out for. */
export interface MeasureOutcome {
  status: MeasureStatus;
  statusReason?: StatusReason;
  periodFrom?: string;
  periodTo?: string;
  /** The features that will measure it, when the feature that defines it is not merged. */
  measuredBy?: string[];
  value?: Record<string, unknown>;
}

export interface MeasurePartOutcome extends MeasureOutcome { id: "ai-lines" | "permission-tests" }

const statusOf = (reached: boolean): MeasureStatus => (reached ? "met" : "not-met");

/** Commitments with an owner and a due date, as a whole percentage (rounded down) of the counted set (data-model section 6). */
export function commitmentsMeasure(figures: { counted: number; complete: number }, target: number): MeasureOutcome {
  if (figures.counted === 0) return { status: "not-measured-yet", statusReason: "no-data" };
  const percentage = Math.floor((figures.complete * 100) / figures.counted);
  return { status: statusOf(percentage >= target), value: { percentage, counted: figures.counted } };
}

/** "N of M pilot users active" for the last full week: met only when M is above zero and N equals M (FR-025). The target stays 100. */
export function useMeasure(figures: { activeUsers: number; pilotUsers: number }, _target: number): MeasureOutcome {
  if (figures.pilotUsers === 0) return { status: "not-measured-yet", statusReason: "no-data" };
  return { status: statusOf(figures.activeUsers === figures.pilotUsers), value: { activeUsers: figures.activeUsers, pilotUsers: figures.pilotUsers } };
}

/** The latest result is the one with the latest `checkedOn`, then the latest `createdOn` (data-model section 6). */
export function latestResultOf(results: readonly StoredMeasureResult[]): StoredMeasureResult | undefined {
  return results.reduce<StoredMeasureResult | undefined>((latest, result) => {
    if (latest === undefined) return result;
    const later = result.checkedOn !== latest.checkedOn ? result.checkedOn > latest.checkedOn : result.createdOn > latest.createdOn;
    return later ? result : latest;
  }, undefined);
}

export function manualResultView(result: StoredMeasureResult): ManualResultView {
  return {
    id: result.id, measure: result.measure, met: result.met, checkedOn: result.checkedOn, checkedBy: result.checkedBy,
    ...(result.note === undefined || result.note === "" ? {} : { note: result.note }), enteredOn: result.createdOn,
  };
}

/** A measure that is only a manual result (the six-week question): met when the latest result is met. */
export function manualResultMeasure(latest: StoredMeasureResult | undefined): MeasureOutcome {
  if (latest === undefined) return { status: "not-measured-yet", statusReason: "no-result" };
  return { status: statusOf(latest.met), periodFrom: latest.checkedOn, periodTo: latest.checkedOn, value: { manualResult: manualResultView(latest) } };
}

/** The features whose published definition would measure the AI lines; neither publishes one yet (Observed, data-model section 6). */
const AI_LINES_MEASURED_BY = ["F-028", "F-030"];

/** AI trust has two parts and is met only when both are met; a part not measured keeps the whole not measured (FR-026). */
export function aiTrustMeasure(latestPermissionResult: StoredMeasureResult | undefined): MeasureOutcome & { parts: MeasurePartOutcome[] } {
  const lines: MeasurePartOutcome = { id: "ai-lines", status: "not-measured-yet", statusReason: "not-merged", measuredBy: AI_LINES_MEASURED_BY };
  // A part names no period of its own (contract MeasurePart): the result carries its own date.
  const { periodFrom: _from, periodTo: _to, ...result } = manualResultMeasure(latestPermissionResult);
  const tests: MeasurePartOutcome = { id: "permission-tests", ...result };
  const parts = [lines, tests];
  const unmeasured = parts.find((part) => part.status === "not-measured-yet");
  if (unmeasured !== undefined) {
    return { status: "not-measured-yet", statusReason: unmeasured.statusReason, ...(unmeasured.measuredBy === undefined ? {} : { measuredBy: unmeasured.measuredBy }), parts };
  }
  return { status: statusOf(parts.every((part) => part.status === "met")), parts };
}
