// Runs the scripted calls of `sys-024` against the BFF's app-action door as named users (APC-01, APC-02, APC-04).
// A call is one GET with a Power App user token and a request id. The reply is judged against the BFF contract, and only
// its status, held-back reason and field names and classes are kept (APC-03).
import { randomUUID } from "node:crypto";
import { request as httpsRequest } from "node:https";
import type { OpenApiContract } from "../../connectors/shared/openapi-contract";
import { NO_FIELDS, receivedFieldsOf } from "./received-fields";

export interface ScriptedCall {
  callId: string;
  actionId: string;
  userAlias: string;
  query: Record<string, string | number>;
}

export interface CallOutcome {
  callId: string;
  userAlias: string;
  actionId: string;
  requestId: string;
  /** 0 when the call got no reply at all. */
  status: number;
  heldBack: string | null;
  itemCount: number;
  fieldNames: string[];
  dataClasses: string[];
  /** A 200 whose body fits AppActionReply, or another status whose body fits Problem. */
  replyFitsContract: boolean;
}

export interface BffTarget {
  url: string;
  certificatePem: string;
}

export interface ScriptOptions {
  /** Only `bad_data` and `duplicate` change the script: a caller has no service to take down or slow (A-03). */
  faultMode: string;
  /** The Power App user token of the named user (APC-01). */
  tokenFor(userAlias: string): Promise<string>;
  bff: BffTarget;
  contract: OpenApiContract;
  classOf(fieldName: string): string;
  /** The call the duplicate fault sends twice, from the seed's duplicate fixture. */
  duplicateCallId: string;
}

function get(target: BffTarget, path: string, token: string, requestId: string): Promise<{ status: number; text: string }> {
  return new Promise((resolve, reject) => {
    const outgoing = httpsRequest(`${target.url}${path}`, { method: "GET", ca: target.certificatePem, headers: { authorization: `Bearer ${token}`, "x-request-id": requestId } }, (response) => {
      const chunks: Buffer[] = [];
      response.on("data", (chunk: Buffer) => chunks.push(chunk));
      response.on("end", () => resolve({ status: response.statusCode ?? 0, text: Buffer.concat(chunks).toString("utf8") }));
    });
    outgoing.on("error", reject);
    outgoing.end();
  });
}

function parsed(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

async function sendCall(call: ScriptedCall, extraQuery: Record<string, string>, options: ScriptOptions): Promise<CallOutcome> {
  const query = new URLSearchParams({ ...Object.fromEntries(Object.entries(call.query).map(([name, value]) => [name, String(value)])), ...extraQuery });
  const requestId = randomUUID();
  const sent = await get(options.bff, `/api/v1/app-actions/${call.actionId}?${query.toString()}`, await options.tokenFor(call.userAlias), requestId);
  const body = parsed(sent.text);
  const allowed = sent.status === 200;
  const fits = body !== undefined && options.contract.validate(allowed ? "AppActionReply" : "Problem", body).length === 0;
  const fields = allowed && fits ? receivedFieldsOf(body, options.classOf) : NO_FIELDS;
  const heldBack = allowed && fits ? (body as { heldBack: string | null }).heldBack : null;
  return { callId: call.callId, userAlias: call.userAlias, actionId: call.actionId, requestId, status: sent.status, heldBack, ...fields, replyFitsContract: fits };
}

/** APC-02 and APC-04: the calls in order; bad data malforms the first, duplicate sends one twice. */
export async function runScript(calls: readonly ScriptedCall[], options: ScriptOptions): Promise<CallOutcome[]> {
  const outcomes: CallOutcome[] = [];
  for (const [index, call] of calls.entries()) {
    // The unknown parameter is the malformed call (spec §5); the door must answer 400, never serve it.
    const malformed: Record<string, string> = options.faultMode === "bad_data" && index === 0 ? { unexpected: "1" } : {};
    outcomes.push(await sendCall(call, malformed, options));
    if (options.faultMode === "duplicate" && call.callId === options.duplicateCallId) outcomes.push(await sendCall(call, {}, options));
  }
  return outcomes;
}
