// Small helpers the backend mocks share for answering HTTP calls. They hold no mock rule: they read a body,
// write a reply and wait. (The monitoring mock keeps its own copies; this file is for the mocks written after it.)
import type { IncomingMessage, ServerResponse } from "node:http";

/** The largest body any mock reads. A larger one is treated as unreadable. */
export const MAX_BODY_BYTES = 1024 * 1024;

const REQUEST_IDENTIFIER = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function sendJson(response: ServerResponse, status: number, body: unknown, contentType = "application/json"): void {
  response.statusCode = status;
  response.setHeader("content-type", contentType);
  response.end(JSON.stringify(body));
}

export function sendNoContent(response: ServerResponse): void {
  response.statusCode = 204;
  response.end();
}

/** A problem reply in the contracts' format: type, title and status, and the wait for a throttled reply. */
export function sendProblem(response: ServerResponse, status: number, type: string, title: string, retryAfterSeconds?: number): void {
  if (retryAfterSeconds !== undefined) response.setHeader("Retry-After", String(retryAfterSeconds));
  const body = retryAfterSeconds === undefined ? { type, title: title.slice(0, 120), status } : { type, title: title.slice(0, 120), status, retryAfterSeconds };
  sendJson(response, status, body, "application/problem+json");
}

/** Reads a JSON body; undefined when it is too large, not JSON, or the caller hung up part-way. */
export async function readJsonBody(request: IncomingMessage): Promise<{ value: unknown } | undefined> {
  const chunks: Buffer[] = [];
  let size = 0;
  try {
    for await (const chunk of request) {
      size += (chunk as Buffer).length;
      if (size > MAX_BODY_BYTES) return undefined;
      chunks.push(chunk as Buffer);
    }
    return { value: JSON.parse(Buffer.concat(chunks).toString("utf8")) };
  } catch {
    return undefined;
  }
}

export function sleep(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

/** The caller's `client-request-id` when it is a UUID, so the mock's log can be matched to the caller's. */
export function sentRequestIdentifier(request: IncomingMessage): string | undefined {
  const sent = request.headers["client-request-id"];
  return typeof sent === "string" && REQUEST_IDENTIFIER.test(sent) ? sent.toLowerCase() : undefined;
}
