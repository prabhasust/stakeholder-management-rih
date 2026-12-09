// F-017 test support: one HTTPS call to an Outlook mock, trusting only the local certificate, with the headers the
// connectors send (client-request-id, the immutable-id preference and the mock-only token kind).
import { randomUUID } from "node:crypto";
import { request } from "node:https";

export interface MockCall {
  method?: string;
  path: string;
  token?: string;
  /** The mock-only token kind header; `null` sends none. */
  tokenKind?: string | null;
  headers?: Record<string, string>;
  json?: unknown;
  requestId?: string;
}

export interface MockAnswer {
  status: number;
  headers: Record<string, string | string[] | undefined>;
  text: string;
  /** The body read as JSON, or undefined when it is not JSON. */
  json: unknown;
}

/** The query every message read sends (the contract's `$select` and `$expand` constants). */
export const MESSAGE_QUERY = "?$select=id,internetMessageId,conversationId,subject,sentDateTime,receivedDateTime,from,toRecipients,ccRecipients,body&$expand=attachments($select=id,name,contentType,size,isInline)";
/** The `$select` every event read sends. */
export const EVENT_SELECT = "id,subject,start,end,organizer,attendees,location,isOnlineMeeting,seriesMasterId,isCancelled,body,sensitivity,iCalUId";

export function callMock(baseUrl: string, certificatePem: string, call: MockCall): Promise<MockAnswer> {
  const url = new URL(`${baseUrl}${call.path}`);
  const body = call.json === undefined ? undefined : Buffer.from(JSON.stringify(call.json), "utf8");
  const headers: Record<string, string> = {
    "client-request-id": call.requestId ?? randomUUID(),
    Prefer: "IdType=\"ImmutableId\"",
    ...(call.token ? { Authorization: `Bearer ${call.token}` } : {}),
    ...(call.tokenKind === null ? {} : { "x-mock-token-kind": call.tokenKind ?? "delegated" }),
    ...(body ? { "Content-Type": "application/json", "Content-Length": String(body.length) } : {}),
    ...call.headers,
  };
  return new Promise((resolve, reject) => {
    const outgoing = request(url, { method: call.method ?? "GET", headers, ca: certificatePem, minVersion: "TLSv1.2" }, (reply) => {
      const chunks: Buffer[] = [];
      reply.on("data", (chunk: Buffer) => chunks.push(chunk));
      reply.on("end", () => {
        const text = Buffer.concat(chunks).toString("utf8");
        let json: unknown;
        try {
          json = text.length > 0 ? JSON.parse(text) : undefined;
        } catch {
          json = undefined;
        }
        resolve({ status: reply.statusCode ?? 0, headers: reply.headers, text, json });
      });
    });
    outgoing.once("error", reject);
    if (body) outgoing.write(body);
    outgoing.end();
  });
}
