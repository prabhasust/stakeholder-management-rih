// The job-control HTTP server on node:http (BE-03). It reads the request, applies the per-caller rate limit
// (the setting JOB_CONTROL_RATE_LIMIT_PER_MINUTE, API-05) and hands the parsed request to the router.
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { Clock } from "../domain/ports/clock";
import { invalidInput, problem, type ApiResponse } from "./problem";
import type { Router } from "./routes";

const MAX_BODY_BYTES = 8192;
const WINDOW_MILLISECONDS = 60_000;

interface Window {
  startedAt: number;
  count: number;
}

export function createApiServer(router: Router, options: { rateLimitPerMinute: number; clock: Clock }): Server {
  const windows = new Map<string, Window>();

  /** Returns the seconds to wait when the caller is over the limit, or nothing. */
  function retryAfterSeconds(callerKey: string): number | undefined {
    const now = options.clock.now().getTime();
    const current = windows.get(callerKey);
    if (!current || now - current.startedAt >= WINDOW_MILLISECONDS) {
      windows.set(callerKey, { startedAt: now, count: 1 });
      return undefined;
    }
    if (current.count >= options.rateLimitPerMinute) return Math.max(1, Math.ceil((current.startedAt + WINDOW_MILLISECONDS - now) / 1000));
    current.count += 1;
    return undefined;
  }

  return createServer((request, response) => {
    void serve(request, response).catch(() => send(response, problem(500, "dependency-unavailable", "The service failed")));
  });

  async function serve(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const authorization = request.headers.authorization;
    const bearer = authorization?.startsWith("Bearer ") ? authorization.slice("Bearer ".length) : undefined;

    const wait = retryAfterSeconds(bearer ?? "anonymous");
    if (wait !== undefined) {
      return send(response, problem(429, "throttled", "Too many requests", { headers: { "Retry-After": String(wait) } }));
    }

    let body: unknown;
    try {
      body = await readJson(request);
    } catch {
      return send(response, invalidInput("The body is not valid JSON or is too large"));
    }

    const url = new URL(request.url ?? "/", "http://127.0.0.1");
    const header = (name: string): string | undefined => {
      const value = request.headers[name];
      return Array.isArray(value) ? value[0] : value;
    };
    send(response, await router({
      method: request.method ?? "GET",
      path: url.pathname,
      query: url.searchParams,
      bearer,
      idempotencyKey: header("idempotency-key"),
      elevationRef: header("x-elevation-ref"),
      body,
    }));
  }
}

function send(response: ServerResponse, reply: ApiResponse): void {
  const isProblem = reply.status >= 400 && (reply.body as { type?: string } | undefined)?.type?.startsWith("urn:srih:problem:");
  response.statusCode = reply.status;
  response.setHeader("content-type", isProblem ? "application/problem+json" : "application/json");
  for (const [name, value] of Object.entries(reply.headers ?? {})) response.setHeader(name, value);
  response.end(reply.body === undefined ? undefined : JSON.stringify(reply.body));
}

function readJson(request: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let received = 0;
    request.on("data", (chunk: Buffer) => {
      received += chunk.length;
      if (received > MAX_BODY_BYTES) {
        reject(new Error("too large"));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on("end", () => {
      const text = Buffer.concat(chunks).toString("utf8");
      if (text === "") return resolve(undefined);
      try {
        resolve(JSON.parse(text));
      } catch {
        reject(new Error("invalid json"));
      }
    });
    request.on("error", reject);
  });
}
