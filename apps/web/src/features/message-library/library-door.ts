// F-022 (NFR-INT-06, FR-025): the one way the issue and library screens call their backend-for-frontend doors. It sends the
// user's token and a new request id, and turns a failure into a `LibraryProblemError`. Unlike F-013's door sender it keeps
// the `reason` of a refused change (and `discardPossible`), because those choose the words of the screen (UI-05).
import { newRequestId } from "../../shared/request-id";
import { problemFromReply, RecordsProblem } from "../../shared/records/records-client";
import type { BackendDoorOptions } from "../../shared/records/backend-door";
import type { LibraryProblem } from "./library-messages";

/** A door's failure as a screen needs it. */
export class LibraryProblemError extends Error {
  public constructor(public readonly problem: LibraryProblem) {
    super(problem.kind);
  }
}

/** The problem of any thrown value: the door's own, F-013's, or "unavailable" for anything else. */
export function problemOfFailure(failure: unknown): LibraryProblem {
  if (failure instanceof LibraryProblemError) return failure.problem;
  if (failure instanceof RecordsProblem) return { kind: failure.kind, field: failure.field };
  return { kind: "unavailable" };
}

/** A read's failure as F-013's `RecordsProblem`, so the shared read hook and `ReadStateView` show their usual words. */
export async function asRead<T>(read: Promise<T>): Promise<T> {
  try {
    return await read;
  } catch (failure) {
    const { problem } = failure instanceof LibraryProblemError ? failure : new LibraryProblemError({ kind: "unavailable" });
    throw new RecordsProblem(problem.kind === "refused" ? "unavailable" : problem.kind, problem.field);
  }
}

export interface LibraryRequest {
  method: string;
  headers?: Record<string, string>;
  body?: unknown;
}

export type SendToLibraryDoor = (path: string, request: LibraryRequest) => Promise<unknown>;

/** The sender of the doors under `base` (for example `/api/v1/issues`). */
export function libraryDoor(base: string, options: BackendDoorOptions): SendToLibraryDoor {
  const doFetch = options.fetchImpl ?? fetch;
  return async (path, request) => {
    const token = await options.getToken();
    const headers: Record<string, string> = { ...request.headers, Authorization: `Bearer ${token}`, "X-Request-Id": newRequestId() };
    if (request.body !== undefined) headers["Content-Type"] = "application/json";
    let reply: Response;
    try {
      reply = await doFetch(`${base}${path}`, { method: request.method, headers, body: request.body === undefined ? undefined : JSON.stringify(request.body) });
    } catch {
      throw new LibraryProblemError({ kind: "no_answer" });
    }
    if (reply.ok) {
      if (reply.status === 204) return undefined;
      return reply.json().catch(() => { throw new LibraryProblemError({ kind: "unavailable" }); });
    }
    // A 409 `refused` is read here so its reason is kept; every other failure is F-013's.
    if (reply.status === 409) {
      const body = await reply.clone().json().catch(() => undefined) as { type?: unknown; reason?: unknown; discardPossible?: unknown } | undefined;
      if (typeof body?.type === "string" && body.type.endsWith(":refused")) {
        throw new LibraryProblemError({
          kind: "refused",
          reason: typeof body.reason === "string" ? body.reason : undefined,
          ...(body.discardPossible === true ? { discardPossible: true } : {}),
        });
      }
    }
    const problem = await problemFromReply(reply);
    if (problem.kind === "not_signed_in") options.onNotSignedIn?.();
    throw new LibraryProblemError({ kind: problem.kind, field: problem.field });
  };
}
