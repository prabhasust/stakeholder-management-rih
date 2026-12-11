// F-033 T051 (FR-015, US2-s8; data-model §1.4): signing off a loaded batch. This file holds the rule and the stored fields; the door
// (migration-doors.ts) reads the rows, asks the rule, and writes. After sign-off every act, check, load and sign-off answers 409
// `batch_closed` and nothing changes (FR-015).
import type { RecordFields } from "../../../../connectors/record-store/port";
import type { ReconciliationReport } from "./reconcile";

/** Why a batch cannot be signed off now, or undefined when it can. The codes are the contract's `StateConflict` details. */
export function signOffRefusal(status: unknown, report: ReconciliationReport): "batch_closed" | "wrong_status" | "not_balanced" | undefined {
  if (status === "signed-off") return "batch_closed";
  if (status !== "loaded") return "wrong_status";
  return report.balanced ? undefined : "not_balanced";
}

/** The batch's stored fields at sign-off: who, when, and the report as it stood (a snapshot, so a later read cannot differ). */
export function signOffFields(report: ReconciliationReport, stewardId: string, now: Date): RecordFields {
  return { status: "signed-off", signedOffBy: stewardId, signedOffAt: now.toISOString(), reconciliation: JSON.stringify(report) };
}
