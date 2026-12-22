// Problem replies (RFC 9457) with fixed plain-English titles and the five problem types (FR-005, FR-011, FR-017).
// The reply never says why a request was refused beyond the type: the reason goes to the log only (BE-12).
import type { ServerResponse } from "node:http";

// F-006 adds not_found, unavailable, log_unavailable, conflict and incomplete_settings
// (contracts/access-bff.openapi.yaml, Problem).
// F-009 adds token_predates_change: the contract's not_signed_in, with one more word in its header (ADR-004).
// F-019 adds timeout, bad_data and auto_not_available (CR-F019-04), so the caller is told which of them happened.
export type ProblemKind = "not_signed_in" | "not_allowed" | "bad_request" | "throttled" | "identity_unavailable"
  | "not_found" | "unavailable" | "log_unavailable" | "conflict" | "incomplete_settings" | "outcome_unknown"
  | "token_predates_change" | "timeout" | "bad_data" | "auto_not_available" | "count_limit_reached"
  // F-020 (CR-F020-02 c): sentiment suggestions cannot be switched on outside a simulation in this build.
  | "privacy_sign_off_required"
  // F-041 (CR-F041-03): a send that sent nothing, and the webhook entry point's two input refusals.
  | "not_sent" | "payload_too_large" | "unsupported_media_type"
  // F-018: Outlook throttled the hub. The contract's `throttled` type, but 503: the caller did not send too much.
  | "source_throttled"
  // F-030 (contracts/briefing-bff.openapi.yaml, Problem): the briefing seal and export refusals, each with its own type.
  | "export_not_allowed" | "seal_not_valid" | "seal_not_yours" | "not_ready" | "not_reviewed" | "too_large"
  // F-022 (CR-F022-01 G): a business rule refused the change; the optional `reason` says which.
  | "refused";

interface ProblemText {
  status: 400 | 401 | 403 | 404 | 409 | 413 | 415 | 422 | 429 | 502 | 503 | 504;
  title: string;
  detail: string;
  /** The contract's problem type, when it is not the kind itself. */
  type?: ProblemKind;
}

const PROBLEMS: Record<ProblemKind, ProblemText> = {
  // F-006 T077: a scope change that timed out or was throttled may or may not have been applied by the store, which is
  // never asked twice. It has its own type (CR-F013-02 part B) so the web app recognises it by type, never by title.
  outcome_unknown: {
    status: 503, title: "The hub could not confirm the change: the outcome is unknown.",
    detail: "Open the record again to see whether it changed before you try again.",
  },
  refused: { status: 409, title: "The change was not made.", detail: "Nothing was changed." },
  conflict: { status: 409, title: "Someone changed this first.", detail: "Nothing was changed. Reload and try again." },
  // The change would leave the access settings unusable (AM-08); `field` names the setting key, never its value.
  incomplete_settings: { status: 422, title: "The access settings would be incomplete.", detail: "Nothing was changed." },
  // One body for a record that does not exist and one the user may not see (AM-04).
  not_found: { status: 404, title: "The record was not found.", detail: "It may have been removed, or the address may be wrong." },
  unavailable: { status: 503, title: "The hub is not available right now.", detail: "Please try again later." },
  // Nothing was done: the hub does not act when it cannot record the action (FR-017).
  log_unavailable: { status: 503, title: "The hub could not record this request.", detail: "Nothing was changed. Please try again later." },
  not_signed_in: { status: 401, title: "You are not signed in.", detail: "Please sign in again." },
  // F-009 (FR-004): the token is older than a group the directory has since added. The body is not_signed_in's; only
  // the WWW-Authenticate header says so, and the web app then asks for a new token once (contracts/bff-access-change).
  token_predates_change: { status: 401, type: "not_signed_in", title: "You are not signed in.", detail: "Please sign in again." },
  not_allowed: { status: 403, title: "Your account does not have access.", detail: "Ask your administrator if you need access to the hub." },
  bad_request: { status: 400, title: "The request could not be understood.", detail: "Please try again." },
  throttled: { status: 429, title: "There are too many requests.", detail: "Please wait a moment and try again." },
  source_throttled: { status: 503, type: "throttled", title: "Outlook is busy right now.", detail: "Please try again in a minute." },
  // F-009 (CR-F009-01, product owner): one text for every backend 503 identity_unavailable, whether the issuer's keys
  // or the directory membership could not be confirmed.
  identity_unavailable: { status: 503, title: "We can't confirm your access right now.", detail: "Try again in a few minutes." },
  // F-019 (CR-F019-04): no complete answer inside the time budget. F-041 (CR-F041-03) made these two titles neutral,
  // because the SaaS routes give them too.
  timeout: { status: 504, title: "The service took too long to answer.", detail: "Nothing was shown. Please try again later." },
  // F-019 (CR-F019-04): the reply could not be read, so nothing from it is shown.
  bad_data: { status: 502, title: "The answer could not be read.", detail: "Nothing was shown. Please try again later." },
  // F-041: the reason is in the log only.
  not_sent: { status: 422, title: "The record was not sent.", detail: "Nothing left the hub." },
  payload_too_large: { status: 413, title: "The request is too large.", detail: "Nothing was kept." },
  unsupported_media_type: { status: 415, title: "The request is not in a format the hub reads.", detail: "Nothing was kept." },
  // F-019 (CR-F019-04; manifest decision 1): the Auto field mode is held as a value but never set in this build.
  auto_not_available: { status: 422, title: "This mode cannot be set.", detail: "Auto is not available in this build." },
  // F-020 (CR-F020-02 c; data-model SM-03): the words of the contract, which say nothing of what the caller entered.
  privacy_sign_off_required: {
    status: 422, title: "The privacy review must be signed before sentiment suggestions can be switched on.", detail: "Nothing was changed.",
  },
  // F-030: plain words that name no person, record or line. The export one is the contract's own sentence.
  export_not_allowed: {
    status: 403, title: "This briefing uses records your role does not let you export. You can still read it here.", detail: "Nothing was exported.",
  },
  seal_not_valid: { status: 409, title: "This briefing is out of date.", detail: "Make the briefing again." },
  seal_not_yours: { status: 403, title: "This briefing was made for someone else.", detail: "Make the briefing again." },
  not_ready: { status: 409, title: "This briefing is not ready.", detail: "Nothing was changed." },
  not_reviewed: { status: 409, title: "This briefing has not been marked reviewed.", detail: "Mark it reviewed first." },
  too_large: { status: 413, title: "The request is too large.", detail: "Nothing was kept." },
  // F-051 (CR-F051-04): more records than the count read walks, so no count is given rather than a partial one.
  count_limit_reached: { status: 503, title: "There are too many records to count.", detail: "Open the list to see them." },
};

/** The status code a problem kind is sent with. */
export function statusOf(kind: ProblemKind): number {
  return PROBLEMS[kind].status;
}

/** What a caller may change in a problem's usual reply. */
export interface ProblemOptions {
  /** The register contract's status for a stale If-Match (F-014); F-006's routes keep 409. The body is the same. */
  conflictStatus?: 412;
  /** A fixed sentence in place of the usual `detail` (F-016 CR-F016-07). Never a value or anything a caller sent. */
  detail?: string;
  /** F-022: why a `refused` change was refused, one of the contract's reasons. Never a value or anything a caller sent. */
  reason?: string;
  /** F-022: only ever true, and only with the reason `change_in_progress`. */
  discardPossible?: true;
  /** F-045 (CR-F045-03), `already_decided`: the role of whoever decided, as a role name. Never a person's name. */
  decidedByRole?: string;
  /** F-045 (CR-F045-03), `already_decided`: what was decided. */
  decidedOutcome?: "accepted" | "rejected";
  /** F-045 (CR-F045-03), `receipt_other_consultation`: the public title of the consultation the receipt belongs to. Never the receipt id. */
  receiptConsultationTitle?: string;
}

/**
 * Writes the problem body with its headers. `retryAfterSeconds` is for `throttled` only; `field` names the
 * parameter or setting key at fault (400 and 422 only), never its value.
 */
export function sendProblem(response: ServerResponse, kind: ProblemKind, requestId: string, retryAfterSeconds?: number, field?: string, options: ProblemOptions = {}): void {
  const { title, type } = PROBLEMS[kind];
  const detail = options.detail ?? PROBLEMS[kind].detail;
  const status = kind === "conflict" && options.conflictStatus !== undefined ? options.conflictStatus : PROBLEMS[kind].status;
  response.statusCode = status;
  response.setHeader("content-type", "application/problem+json");
  response.setHeader("x-request-id", requestId);
  // A 401 tells a client to sign in; it carries no reason (the reason is only in the log).
  if (kind === "not_signed_in") response.setHeader("www-authenticate", 'Bearer error="invalid_token"');
  if (kind === "token_predates_change") response.setHeader("www-authenticate", 'Bearer error="invalid_token", error_description="token_predates_change"');
  if (retryAfterSeconds !== undefined) response.setHeader("retry-after", String(retryAfterSeconds));
  const body: Record<string, unknown> = { type: `urn:srih:problem:${type ?? kind}`, title, status, detail, requestId };
  if (field !== undefined) body.field = field;
  // F-022 CR-F022-01 G: a refusal names its reason, and an S&E Lead who may set a hidden Draft aside is told so. Nothing else.
  if (kind === "refused" && options.reason !== undefined) body.reason = options.reason;
  if (kind === "refused" && options.discardPossible === true) body.discardPossible = true;
  // F-045 CR-F045-03: three optional facts, only with `refused`, as the contract says.
  if (kind === "refused" && options.decidedByRole !== undefined) body.decidedByRole = options.decidedByRole;
  if (kind === "refused" && options.decidedOutcome !== undefined) body.decidedOutcome = options.decidedOutcome;
  if (kind === "refused" && options.receiptConsultationTitle !== undefined) body.receiptConsultationTitle = options.receiptConsultationTitle;
  response.end(JSON.stringify(body));
}
