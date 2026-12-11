// One request as the identity mock's routes see it: who asked, which run, and the reply helpers.
// The reply helpers write the three error body shapes the contract copies (OAuth, Graph, mock-control)
// and every route records its outcome here, so the request log (FR-011) is written in one place.
import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { IdentityMockSettings } from "./identity-settings";
import type { IdentityRunState } from "./identity-run-state";

const REQUEST_IDENTIFIER = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const MAX_BODY_BYTES = 8192;

export type OAuthErrorName =
  | "invalid_request" | "invalid_client" | "invalid_grant" | "unauthorized_client"
  | "unsupported_grant_type" | "invalid_scope" | "access_denied" | "temporarily_unavailable" | "server_error";
export type GraphErrorCode =
  | "InvalidAuthenticationToken" | "Authorization_RequestDenied" | "Request_ResourceNotFound"
  | "BadRequest" | "TooManyRequests" | "ServiceUnavailable";
export type ControlCategory = "bad_request" | "unauthorised" | "forbidden" | "not_found" | "conflict" | "throttled" | "unavailable";

export class RequestContext {
  /** The `client-request-id` the caller sent, only when it is a UUID v4. */
  public readonly callerRequestIdentifier: string | undefined;
  /** The caller's identifier when it sent a valid one, else one made here (FR-017). */
  public readonly requestIdentifier: string;

  public constructor(
    public readonly request: IncomingMessage,
    public readonly response: ServerResponse,
    public readonly url: URL,
    public readonly runId: string,
    public readonly state: IdentityRunState,
    public readonly settings: IdentityMockSettings,
    public readonly baseUrl: string,
    public operationId: string,
  ) {
    const supplied = this.request.headers["client-request-id"] ?? this.url.searchParams.get("client-request-id") ?? undefined;
    this.callerRequestIdentifier = typeof supplied === "string" && REQUEST_IDENTIFIER.test(supplied) ? supplied : undefined;
    this.requestIdentifier = this.callerRequestIdentifier ?? randomUUID();
  }

  public issuer(tenantKey: string): string {
    return `${this.baseUrl}/runs/${this.runId}/${tenantKey}/v2.0`;
  }

  /** Writes one line of the request log: the operation, its outcome and, for a refused sign-in, the error code. */
  public record(outcome: string, errorCode?: number): void {
    this.state.record({
      requestIdentifier: this.requestIdentifier,
      operationId: this.operationId,
      outcome,
      ...(errorCode === undefined ? {} : { errorCode }),
    });
  }

  public send(status: number, body: string, contentType: string, headers: Record<string, string | string[]> = {}): void {
    this.response.statusCode = status;
    this.response.setHeader("content-type", contentType);
    this.response.setHeader("cache-control", "no-store");
    for (const [name, value] of Object.entries(headers)) this.response.setHeader(name, value);
    this.response.end(body);
  }

  /** Set by the `duplicate` fault: a successful reply says everything twice (FR-008, SIM-MCK-05). */
  public duplicateReplies = false;

  public json(status: number, body: unknown, headers: Record<string, string> = {}): void {
    const sent = this.duplicateReplies && status < 300 ? this.doubled(body) : body;
    this.send(status, JSON.stringify(sent), "application/json", headers);
  }

  // A list gives each item twice. A single object becomes an array of two, which no reader of that reply accepts.
  private doubled(body: unknown): unknown {
    const list = (body as { value?: unknown }).value;
    if (Array.isArray(list)) return { ...(body as object), value: list.flatMap((item) => [item, item]) };
    return [body, body];
  }

  public redirect(location: string, headers: Record<string, string | string[]> = {}): void {
    this.response.statusCode = 302;
    this.response.setHeader("location", location);
    this.response.setHeader("cache-control", "no-store");
    for (const [name, value] of Object.entries(headers)) this.response.setHeader(name, value);
    this.response.end();
  }

  /** The OAuth error body of the Microsoft identity platform. */
  public oauthError(status: number, error: OAuthErrorName, description: string, errorCodes?: number[], headers: Record<string, string> = {}): void {
    this.record(error, errorCodes?.[0]);
    this.json(status, {
      error,
      error_description: description,
      ...(errorCodes ? { error_codes: errorCodes } : {}),
      timestamp: new Date().toISOString(),
      trace_id: randomUUID(),
      correlation_id: this.requestIdentifier,
    }, headers);
  }

  /** The Microsoft Graph error body. */
  public graphError(status: number, code: GraphErrorCode, message: string, headers: Record<string, string> = {}): void {
    this.record(code);
    const caller = this.callerRequestIdentifier;
    this.json(status, {
      error: {
        code,
        message,
        innerError: { date: new Date().toISOString(), "request-id": randomUUID(), ...(caller ? { "client-request-id": caller } : {}) },
      },
    }, headers);
  }

  /** The F-002 mock-control error body. */
  public controlError(status: number, category: ControlCategory, retryable = false, retryAfterSeconds?: number): void {
    this.record(category);
    this.json(
      status,
      { category, retryable, ...(retryAfterSeconds === undefined ? {} : { retryAfterSeconds }) },
      retryAfterSeconds === undefined ? {} : { "retry-after": String(retryAfterSeconds) },
    );
  }

  /** Reads the whole body, refusing more than 8192 bytes. Resolves undefined when it is too large. */
  public readBody(): Promise<string | undefined> {
    return new Promise((resolve) => {
      let received = 0;
      const chunks: Buffer[] = [];
      let tooLarge = false;
      this.request.on("data", (chunk: Buffer) => {
        received += chunk.length;
        if (received > MAX_BODY_BYTES) { tooLarge = true; return; }
        chunks.push(chunk);
      });
      this.request.on("end", () => resolve(tooLarge ? undefined : Buffer.concat(chunks).toString("utf8")));
      this.request.on("error", () => resolve(undefined));
    });
  }

  /** Reads a form body. Undefined when it is too large. */
  public async readForm(): Promise<URLSearchParams | undefined> {
    const body = await this.readBody();
    return body === undefined ? undefined : new URLSearchParams(body);
  }

  /** The bearer token of the request, if it has one. */
  public bearerToken(): string | undefined {
    const header = this.request.headers.authorization;
    return header?.startsWith("Bearer ") ? header.slice("Bearer ".length) : undefined;
  }
}
