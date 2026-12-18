// What a read door tells the caller when the store or the access rules say no (F-013 FR-030, FR-034; research R-10).
// One mapping from a connector failure to F-006's problem types, so the three doors answer alike. The reply names a
// field only when the request is at fault (a filter or sort on a field the caller may not see); it never says why a
// record is missing, and never passes on a store detail.
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import type { ProblemKind } from "./problem";

export interface DoorProblem {
  kind: ProblemKind;
  /** The parameter or field at fault (400 only), never its value. */
  field?: string;
  /** A fixed sentence that replaces the problem's usual `detail`, never a value (F-016's confirm rule). */
  detail?: string;
  /** For `throttled`: how long the caller should wait, 1 to 60 seconds. */
  retryAfterSeconds?: number;
  /** F-022, for `refused` (409): which business rule refused the change, one of the contract's reasons. Never a value. */
  reason?: string;
  /** F-022, for `refused` with the reason `change_in_progress` only: an S&E Lead may set the hidden draft aside. */
  discardPossible?: true;
  /** F-045 (CR-F045-03), for `refused` only: who decided (a role name), what was decided, and the title of another consultation. */
  decidedByRole?: string;
  decidedOutcome?: "accepted" | "rejected";
  receiptConsultationTitle?: string;
}

/** A door that returns one record, or one that returns many (list and search). */
export type DoorShape = "one" | "many";

const MIN_RETRY_AFTER_SECONDS = 1;
const MAX_RETRY_AFTER_SECONDS = 60;

function retryAfterOf(failure: ConnectorFailureResult): number {
  const seconds = Math.ceil((failure.error.retryAfterMilliseconds ?? 30_000) / 1000);
  return Math.min(MAX_RETRY_AFTER_SECONDS, Math.max(MIN_RETRY_AFTER_SECONDS, seconds));
}

/** The problem reply for one failed read. */
export function problemOfFailure(failure: ConnectorFailureResult, shape: DoorShape): DoorProblem {
  const { category, fieldName } = failure.error;
  switch (category) {
    // F-006 answers a read the role step refuses as missing. One record: the same 404 as a missing record (FS-ACC-04).
    // Many records: there is no record to be missing, so it is the role refusal it is (403, contract NotAllowed).
    case "not_found":
      return { kind: shape === "one" ? "not_found" : "not_allowed" };
    // A user with no hub role at all (AM-01), or a store that refuses the caller outright.
    case "not_allowed":
      return { kind: "not_allowed" };
    case "forbidden":
      return { kind: shape === "one" ? "not_found" : "not_allowed" };
    case "unauthorised":
      return { kind: "not_signed_in" };
    // F-022: a business rule of the store refused the change, and says which (409 `refused`, data-model section 6).
    case "refused":
      return { kind: "refused", ...(failure.error.reason === undefined ? {} : { reason: failure.error.reason }) };
    case "log_unavailable":
      return { kind: "log_unavailable" };
    case "throttled":
      return { kind: "throttled", retryAfterSeconds: retryAfterOf(failure) };
    // A field named by the store or by F-006 is the caller's filter or sort on a field it may not see (FR-010).
    // Bad data with no field is the store's reply failing its contract: nothing partial is shown.
    case "bad_data":
      return fieldName === undefined ? { kind: "unavailable" } : { kind: "bad_request", field: fieldName };
    default:
      // timeout, unavailable, conflict, duplicate: the store could not give a usable answer.
      return { kind: "unavailable" };
  }
}
