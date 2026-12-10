// POST /api/v1/saas/send-requests: a named hub administrator asks for one record to be sent (FR-012, FR-013).
// The order matters: who is asking, then the input, then any reply kept for the Idempotency-Key, then the work. The
// kept replies neither compare bodies nor make a repeat wait, so this route does both.
import { requestSend } from "../../../../packages/saas-domain/send-requests";
import type { RequestRefusalDetail } from "../../../../packages/saas-domain/types";
import { hasOnlyProperties } from "../api/access-request-validation";
import { createIdempotentReplies } from "../api/idempotent-replies";
import type { ProblemKind } from "../api/problem";
import { refusalOfNonAdministrator, type AdministratorCheck, type SaasCaller } from "./administrator-only";
import type { SaasBackendServices } from "./settings";

const SOURCE_ITEM_REF = /^[A-Za-z0-9._-]{1,64}$/;
const REPLY_ROUTE = "POST /api/v1/saas/send-requests";

export type SendRouteOutcome =
  | { kind: "accepted"; body: { sendRequestId: string; state: "pending" } }
  /** `logReason` goes to the log only: the caller is not told why nothing was sent. */
  | { kind: "problem"; problem: ProblemKind; field?: string; logReason?: RequestRefusalDetail };

interface KeptSend {
  sourceItemRef: string;
  outcome: SendRouteOutcome;
}

/** One per server: the kept replies and the requests still being served, by caller and key. */
export function createSendReplies() {
  return { kept: createIdempotentReplies<KeptSend>(), inFlight: new Map<string, Promise<unknown>>() };
}

export type SendReplies = ReturnType<typeof createSendReplies>;

export interface SendCall extends SaasCaller {
  idempotencyKey: string | undefined;
  body: unknown;
}

const problem = (kind: ProblemKind, field?: string): SendRouteOutcome => ({ kind: "problem", problem: kind, field });

async function sendOnce(saas: SaasBackendServices, call: SendCall, sourceItemRef: string): Promise<SendRouteOutcome> {
  const answer = await requestSend(saas, {
    requestedBy: { userId: call.claims.oid }, requestIdentifier: call.requestId, sourceItemRef,
  });
  if (answer === "not_found") return problem("not_found");
  if (answer.state === "refused") return { kind: "problem", problem: "not_sent", logReason: answer.refusalDetail };
  return { kind: "accepted", body: { sendRequestId: answer.sendRequestId, state: "pending" } };
}

/** A repeat that arrives while the first is being served waits for it, then reads what the first one kept. */
async function serveRepeatSafely(
  replies: SendReplies, saas: SaasBackendServices, call: SendCall, key: string, sourceItemRef: string,
): Promise<SendRouteOutcome> {
  const slot = `${call.claims.oid} ${key.toLowerCase()}`;
  while (replies.inFlight.has(slot)) await replies.inFlight.get(slot);

  const kept = replies.kept.replayOf(call.claims.oid, REPLY_ROUTE, key);
  if (kept) return kept.sourceItemRef === sourceItemRef ? kept.outcome : problem("conflict");

  // The reply is kept before the slot is freed, so a waiting repeat always finds it. A failure keeps nothing.
  const serving = sendOnce(saas, call, sourceItemRef).then((outcome) => {
    replies.kept.keep(call.claims.oid, REPLY_ROUTE, key, { sourceItemRef, outcome });
    return outcome;
  });
  replies.inFlight.set(slot, serving.catch(() => undefined));
  try {
    return await serving;
  } finally {
    replies.inFlight.delete(slot);
  }
}

export async function requestSaasSend(
  check: AdministratorCheck, saas: SaasBackendServices, replies: SendReplies, call: SendCall,
): Promise<SendRouteOutcome> {
  const refused = await refusalOfNonAdministrator(check, call, "export");
  if (refused) return problem(refused);
  if (!replies.kept.isValidKey(call.idempotencyKey)) return problem("bad_request", "Idempotency-Key");
  const { body } = call;
  if (!hasOnlyProperties(body, ["sourceItemRef"]) || typeof body.sourceItemRef !== "string" || !SOURCE_ITEM_REF.test(body.sourceItemRef)) {
    return problem("bad_request", "sourceItemRef");
  }
  return serveRepeatSafely(replies, saas, call, call.idempotencyKey, body.sourceItemRef);
}
