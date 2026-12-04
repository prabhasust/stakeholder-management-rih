// applyDirectoryChange (identity mock 1.1.0; FR-014, FR-027; SIM 5.16; contracts/identity-mock-directory-changes.openapi.yaml):
// applies one joiner, mover or leaver step to a seeded user during a run. Mock-control only: the bearer must be this
// run's `MOCK-TOKEN-` credential, so neither a user's token nor a Graph application token can change the directory
// (threat T-17). Every change is in the run's request log and a reset undoes it. Test code only (NFR-INT-10).
import type { MockRunManager } from "../shared/run-manager";
import type { DirectoryChange } from "./identity-run-state";
import type { RequestContext } from "./request-context";

const MAX_BODY_BYTES = 1024;
const OBJECT_ID = /^[0-9a-fA-F-]{36}$/;
const CHANGES = ["enable_account", "disable_account", "add_membership", "remove_membership"] as const;
const NEEDS_GROUP: ReadonlySet<string> = new Set(["add_membership", "remove_membership"]);

type ProblemName = "bad_request" | "not_signed_in" | "not_allowed" | "unknown_user" | "unknown_group" | "too_large";

const PROBLEM_TITLES: Record<ProblemName, { status: number; title: string }> = {
  bad_request: { status: 400, title: "The change does not match the contract." },
  not_signed_in: { status: 401, title: "A mock-control credential is needed." },
  not_allowed: { status: 403, title: "The credential is for another run." },
  unknown_user: { status: 404, title: "The user is not in this run." },
  unknown_group: { status: 404, title: "The group is not in this run." },
  too_large: { status: 413, title: "The change is larger than 1024 bytes." },
};

/** The contract's ControlProblem body. It never repeats what was sent. */
export function sendControlProblem(context: RequestContext, name: ProblemName | "no_planned_change", status?: number, title?: string): void {
  const known = name === "no_planned_change" ? undefined : PROBLEM_TITLES[name];
  const replyStatus = status ?? known?.status ?? 422;
  context.record(name);
  const body = { type: `urn:srih:mock:${name}`, title: title ?? known?.title ?? "No planned change matches.", status: replyStatus };
  context.send(replyStatus, JSON.stringify(body), "application/problem+json");
}

/** Reads the body against the contract's DirectoryChange: no other property, a group exactly when a membership changes. */
export function parseDirectoryChange(text: string): DirectoryChange | undefined {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return undefined;
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) return undefined;
  const value = body as Record<string, unknown>;
  if (Object.keys(value).some((name) => !["directoryObjectId", "change", "groupId"].includes(name))) return undefined;
  const { directoryObjectId, change, groupId } = value;
  if (typeof directoryObjectId !== "string" || !OBJECT_ID.test(directoryObjectId)) return undefined;
  if (typeof change !== "string" || !(CHANGES as readonly string[]).includes(change)) return undefined;
  if (NEEDS_GROUP.has(change) !== (groupId !== undefined)) return undefined;
  if (groupId !== undefined && (typeof groupId !== "string" || !OBJECT_ID.test(groupId))) return undefined;
  return { directoryObjectId, change: change as DirectoryChange["change"], ...(groupId !== undefined ? { groupId: groupId as string } : {}) };
}

/** Only this run's mock-control credential may change the directory. */
function isControlCredential(context: RequestContext, manager: MockRunManager): boolean {
  const credential = context.bearerToken();
  if (!credential || !credential.startsWith("MOCK-TOKEN-")) {
    sendControlProblem(context, "not_signed_in");
    return false;
  }
  if (!manager.isCredentialAccepted(context.runId, credential)) {
    sendControlProblem(context, "not_allowed");
    return false;
  }
  return true;
}

export async function applyDirectoryChangeRoute(context: RequestContext, manager: MockRunManager): Promise<void> {
  if (!isControlCredential(context, manager)) return;
  // readBody gives undefined above its own 8192-byte limit; the contract's limit is 1024.
  const text = await context.readBody();
  if (text === undefined || Buffer.byteLength(text) > MAX_BODY_BYTES) return sendControlProblem(context, "too_large");
  const change = parseDirectoryChange(text);
  if (!change) return sendControlProblem(context, "bad_request");

  const result = context.state.applyDirectoryChange(change);
  if (result.kind === "unknown_user" || result.kind === "unknown_group") return sendControlProblem(context, result.kind);
  context.record(result.value.applied ? "applied" : "already_in_effect");
  context.json(200, result.value);
}
