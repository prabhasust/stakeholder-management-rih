// RFC 9457 problem details, as the job-control contract names them (API-06).
import { randomUUID } from "node:crypto";

export type ProblemKind =
  | "invalid-input" | "unauthenticated" | "caller-kind-not-allowed" | "not-hub-administrator" | "elevation-required"
  | "not-found" | "run-active" | "item-not-held-aside" | "reason-required" | "throttled" | "dependency-unavailable";

export interface ProblemBody {
  type: string;
  title: string;
  status: number;
  detail?: string;
  correlationId: string;
  auditRecordRef?: string;
  activeRunRef?: string;
}

export interface ApiResponse {
  status: number;
  body?: unknown;
  headers?: Record<string, string>;
}

/** Builds a problem reply. The detail is for the caller and never holds content or a person's details (BE-20). */
export function problem(
  status: number,
  kind: ProblemKind,
  title: string,
  extra: { detail?: string; auditRecordRef?: string; activeRunRef?: string; headers?: Record<string, string> } = {},
): ApiResponse {
  const body: ProblemBody = {
    type: `urn:srih:problem:${kind}`,
    title,
    status,
    ...(extra.detail === undefined ? {} : { detail: extra.detail }),
    correlationId: randomUUID(),
    ...(extra.auditRecordRef === undefined ? {} : { auditRecordRef: extra.auditRecordRef }),
    ...(extra.activeRunRef === undefined ? {} : { activeRunRef: extra.activeRunRef }),
  };
  return { status, body, headers: extra.headers };
}

export const unauthenticated = (): ApiResponse => problem(401, "unauthenticated", "Sign-in is required");
export const callerKindNotAllowed = (): ApiResponse => problem(403, "caller-kind-not-allowed", "This kind of caller may not use this operation");
export const notFound = (what: string): ApiResponse => problem(404, "not-found", `No such ${what}`);
export const invalidInput = (detail: string): ApiResponse => problem(400, "invalid-input", "The input does not match the contract", { detail });
export const dependencyUnavailable = (): ApiResponse => problem(503, "dependency-unavailable", "A dependency this action must record to is unavailable");
