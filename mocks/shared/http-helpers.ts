// Small `node:http` helpers shared by the scenario engine and the direct-call proxy (F-043): JSON replies, bearer
// tokens, a size-capped JSON body reader, a per-operation rate limit and a constant-time token comparison.
import { timingSafeEqual } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";

export class BodyTooLargeError extends Error {}
export class InvalidJsonError extends Error {}

export function sendJson(response: ServerResponse, status: number, value: unknown, headers: Record<string, string> = {}): void {
  response.statusCode = status;
  response.setHeader("content-type", "application/json");
  for (const [name, headerValue] of Object.entries(headers)) response.setHeader(name, headerValue);
  response.end(JSON.stringify(value));
}

export function readBearer(request: IncomingMessage): string | undefined {
  const authorization = request.headers.authorization;
  return authorization?.startsWith("Bearer ") ? authorization.slice("Bearer ".length) : undefined;
}

/** Reads a JSON object body. An empty body is `{}`. Over `maxBytes` the rest is drained and the read fails. */
export function readJsonBody(request: IncomingMessage, maxBytes: number): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let received = 0;
    let refused = false;
    request.on("data", (chunk: Buffer | string) => {
      if (refused) return;
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      received += buffer.length;
      if (received > maxBytes) {
        refused = true;
        chunks.length = 0;
        reject(new BodyTooLargeError("The request body is too large."));
        return;
      }
      chunks.push(buffer);
    });
    request.on("end", () => {
      if (refused) return;
      const text = Buffer.concat(chunks).toString("utf8");
      try {
        const parsed: unknown = text ? JSON.parse(text) : {};
        if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new InvalidJsonError("Not an object.");
        resolve(parsed as Record<string, unknown>);
      } catch {
        reject(new InvalidJsonError("The request body is not a JSON object."));
      }
    });
    request.on("error", () => reject(new InvalidJsonError("The request failed.")));
  });
}

/** Reads a request body as bytes. Over `maxBytes` the rest is discarded and the read fails. */
export function readRawBody(request: IncomingMessage, maxBytes: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let received = 0;
    let refused = false;
    request.on("data", (chunk: Buffer | string) => {
      if (refused) return;
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      received += buffer.length;
      if (received > maxBytes) {
        refused = true;
        chunks.length = 0;
        reject(new BodyTooLargeError("The request body is too large."));
        return;
      }
      chunks.push(buffer);
    });
    request.on("end", () => { if (!refused) resolve(Buffer.concat(chunks)); });
    request.on("error", () => reject(new BodyTooLargeError("The request failed.")));
  });
}

/** At most `limit` calls to one operation in each window (NFR-007: 100 a minute). */
export class OperationRateLimiter {
  private readonly windows = new Map<string, { count: number; resetAt: number }>();

  public constructor(private readonly limit = 100, private readonly windowMs = 60_000, private readonly now: () => number = Date.now) {}

  public isLimited(operation: string): boolean {
    const current = this.now();
    const window = this.windows.get(operation);
    if (!window || current >= window.resetAt) {
      this.windows.set(operation, { count: 1, resetAt: current + this.windowMs });
      return false;
    }
    if (window.count >= this.limit) return true;
    window.count += 1;
    return false;
  }
}

/** True when both strings are equal; takes the same time whichever character differs. */
export function sameCredential(given: string, expected: string): boolean {
  const first = Buffer.from(given);
  const second = Buffer.from(expected);
  return first.length === second.length && timingSafeEqual(first, second);
}
