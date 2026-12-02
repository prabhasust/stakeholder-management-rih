// Problem replies (RFC 9457) with fixed plain-English titles and the five problem types (FR-005, FR-011, FR-017).
// The reply never says why a request was refused beyond the type: the reason goes to the log only (BE-12).
import type { ServerResponse } from "node:http";

export type ProblemKind = "not_signed_in" | "not_allowed" | "bad_request" | "throttled" | "identity_unavailable";

const PROBLEMS: Record<ProblemKind, { status: 400 | 401 | 403 | 429 | 503; title: string; detail: string }> = {
  not_signed_in: { status: 401, title: "You are not signed in.", detail: "Please sign in again." },
  not_allowed: { status: 403, title: "Your account does not have access.", detail: "Ask your administrator if you need access to the hub." },
  bad_request: { status: 400, title: "The request could not be understood.", detail: "Please try again." },
  throttled: { status: 429, title: "There are too many requests.", detail: "Please wait a moment and try again." },
  identity_unavailable: { status: 503, title: "Sign-in is not available right now.", detail: "Please try again later." },
};

/** The status code a problem kind is sent with. */
export function statusOf(kind: ProblemKind): number {
  return PROBLEMS[kind].status;
}

/** Writes the problem body with its headers. `retryAfterSeconds` is for `throttled` only. */
export function sendProblem(response: ServerResponse, kind: ProblemKind, requestId: string, retryAfterSeconds?: number): void {
  const { status, title, detail } = PROBLEMS[kind];
  response.statusCode = status;
  response.setHeader("content-type", "application/problem+json");
  response.setHeader("x-request-id", requestId);
  // A 401 tells a client to sign in; it carries no reason (the reason is only in the log).
  if (kind === "not_signed_in") response.setHeader("www-authenticate", 'Bearer error="invalid_token"');
  if (retryAfterSeconds !== undefined) response.setHeader("retry-after", String(retryAfterSeconds));
  response.end(JSON.stringify({ type: `urn:srih:problem:${kind}`, title, status, detail, requestId }));
}
