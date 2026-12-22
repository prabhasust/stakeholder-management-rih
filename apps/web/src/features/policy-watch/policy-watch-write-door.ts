// F-045 T065 (FR-007, FR-008; NFR-INT-06): the way the Policy watch screens send a change to the backend-for-frontend. It sends the user's token,
// a new request id, the Idempotency-Key of the user's action and, for a removal, the link's version. A failure becomes a `WatchProblem`
// that keeps what the screen needs to choose its words: the status, the field at fault, the reason of a refused change and the two facts of
// `already_decided`. It never keeps the reply's free text, so nothing the user typed can come back into a message.
import type { BackendDoorOptions } from "../../shared/records/backend-door";
import { newRequestId } from "../../shared/request-id";

export interface WatchProblem {
  /** The status of the reply; 0 when no reply came. */
  status: number;
  field?: string;
  reason?: string;
  decidedByRole?: string;
  decidedOutcome?: "accepted" | "rejected";
  receiptConsultationTitle?: string;
}

export class WatchProblemError extends Error {
  public constructor(public readonly problem: WatchProblem) {
    super(`policy-watch ${problem.status}`);
  }
}

export interface WatchWriteRequest {
  method: "POST" | "DELETE";
  idempotencyKey: string;
  ifMatch?: string;
  body?: unknown;
}

export type SendWatchWrite = (path: string, request: WatchWriteRequest) => Promise<unknown>;

const text = (value: unknown): string | undefined => (typeof value === "string" ? value : undefined);

/** The problem a failed reply stands for. Only the named properties are read from its body. */
async function problemOf(reply: Response): Promise<WatchProblem> {
  const body = await reply.json().catch(() => undefined) as Record<string, unknown> | undefined;
  const outcome = body?.decidedOutcome;
  return {
    status: reply.status,
    ...(text(body?.field) === undefined ? {} : { field: text(body?.field) }),
    ...(text(body?.reason) === undefined ? {} : { reason: text(body?.reason) }),
    ...(text(body?.decidedByRole) === undefined ? {} : { decidedByRole: text(body?.decidedByRole) }),
    ...(outcome === "accepted" || outcome === "rejected" ? { decidedOutcome: outcome } : {}),
    ...(text(body?.receiptConsultationTitle) === undefined ? {} : { receiptConsultationTitle: text(body?.receiptConsultationTitle) }),
  };
}

/** The sender of the write doors under `/api/v1/policy-watch`. */
export function watchWriteDoor(options: BackendDoorOptions): SendWatchWrite {
  const doFetch = options.fetchImpl ?? fetch;
  return async (path, request) => {
    const token = await options.getToken();
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`, "X-Request-Id": newRequestId(), "Idempotency-Key": request.idempotencyKey,
      ...(request.ifMatch === undefined ? {} : { "If-Match": request.ifMatch }),
      ...(request.body === undefined ? {} : { "Content-Type": "application/json" }),
    };
    let reply: Response;
    try {
      reply = await doFetch(`/api/v1/policy-watch${path}`, { method: request.method, headers, body: request.body === undefined ? undefined : JSON.stringify(request.body) });
    } catch {
      throw new WatchProblemError({ status: 0 });
    }
    if (!reply.ok) throw new WatchProblemError(await problemOf(reply));
    return reply.json().catch(() => { throw new WatchProblemError({ status: 503 }); });
  };
}
