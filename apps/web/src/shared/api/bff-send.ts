// The Ask pane's call to a backend route other than `/api/me` (F-028 CR-F028-06). It lives in its own file so the
// first page load does not carry it: `createBffClient` loads this file the first time the pane sends a request
// (F-010 NFR-PERF-02, the first-load budget). It behaves exactly as `send` is described in `bff-client.ts`.
import { newRequestId } from "../request-id";
import { BffError, isAbort, type BffClientOptions, type BffReply, type BffRequest } from "./bff-client";

export async function sendBffRequest(
  options: BffClientOptions,
  baseUrl: string,
  doFetch: typeof fetch,
  request: BffRequest,
): Promise<BffReply> {
  const token = await options.getToken();
  const headers: Record<string, string> = { Authorization: `Bearer ${token}`, "X-Request-Id": request.requestId ?? newRequestId() };
  if (request.body !== undefined) headers["Content-Type"] = "application/json";
  let reply: Response;
  try {
    reply = await doFetch(`${baseUrl}${request.path}`, {
      method: request.method,
      headers,
      body: request.body === undefined ? undefined : JSON.stringify(request.body),
      ...(request.signal ? { signal: request.signal } : {}),
    });
  } catch (error) {
    if (isAbort(error)) throw error;
    throw new BffError("down");
  }
  if (reply.status === 401) options.onRefused();
  const retryAfter = Number(reply.headers.get("Retry-After"));
  return {
    status: reply.status,
    retryAfterSeconds: Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined,
    body: await reply.json().catch(() => undefined),
  };
}
