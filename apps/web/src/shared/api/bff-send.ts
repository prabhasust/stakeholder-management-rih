// The Ask pane's call to a backend route other than `/api/me` (F-028 CR-F028-06). It lives in its own file so the
// first page load does not carry it: `createBffClient` loads this file the first time the pane sends a request
// (F-010 NFR-PERF-02, the first-load budget). This file imports nothing from `bff-client.ts` (which imports it), so
// there is no import cycle; what it needs from the client is passed in.

/** One call to a backend route other than `/api/me` (F-028: the Ask pane's two routes). */
export interface BffRequest {
  method: "GET" | "POST";
  /** A backend-for-frontend path on the app's own origin, starting `/api/` or, for F-008's routes, `/bff/`. */
  path: string;
  /** Sent as JSON when given. */
  body?: unknown;
  /** The request id to send; a new one when not given. The caller keeps it to match the reply's `requestId`. */
  requestId?: string;
  /** Stops the request when aborted (F-028 CR-F028-06). Without one the request behaves exactly as before. */
  signal?: AbortSignal;
}

/** A reply as the screen needs it: the status, the wait time of a 429, and the JSON body if there was one. */
export interface BffReply {
  status: number;
  retryAfterSeconds?: number;
  body: unknown;
}

/** What the send needs from the client that loads it. */
export interface BffSendContext {
  baseUrl: string;
  doFetch: typeof fetch;
  getToken: () => Promise<string>;
  /** Called on a 401, so the sign-in cache is cleared. */
  onRefused: () => void;
  /** The error to throw when the network fails (a `BffError("down")`). */
  down: () => Error;
  newRequestId: () => string;
}

// A cancel is not a failure: the browser's AbortError goes to the caller as it is.
const isAbort = (error: unknown): boolean => (error as Error | undefined)?.name === "AbortError";

export async function sendBffRequest(context: BffSendContext, request: BffRequest): Promise<BffReply> {
  const token = await context.getToken();
  const requestId = request.requestId ?? context.newRequestId();
  const headers: Record<string, string> = { Authorization: `Bearer ${token}`, "X-Request-Id": requestId };
  // F-008's routes under /bff/ read the request id from x-correlation-id (F-034 CR-07); the same id is sent in both.
  if (request.path.startsWith("/bff/")) headers["x-correlation-id"] = requestId;
  if (request.body !== undefined) headers["Content-Type"] = "application/json";
  let reply: Response;
  try {
    // Called as a plain function, not as `context.doFetch(...)`: the browser's `fetch` refuses to run with another `this`.
    const { doFetch } = context;
    reply = await doFetch(`${context.baseUrl}${request.path}`, {
      method: request.method,
      headers,
      body: request.body === undefined ? undefined : JSON.stringify(request.body),
      ...(request.signal ? { signal: request.signal } : {}),
    });
  } catch (error) {
    if (isAbort(error)) throw error;
    throw context.down();
  }
  if (reply.status === 401) context.onRefused();
  const retryAfter = Number(reply.headers.get("Retry-After"));
  return {
    status: reply.status,
    retryAfterSeconds: Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined,
    body: await reply.json().catch(() => undefined),
  };
}
