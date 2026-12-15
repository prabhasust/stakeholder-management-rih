// The addresses of the service's REST calls and one HTTPS attempt (F-040 NFR-001, FR-012; connector specification
// §3). TLS is never below the configured version, no redirect is followed, and only an address built from the
// settings is ever called.
import { request } from "node:https";
import type { IncomingHttpHeaders } from "node:http";
import type { ReceiveSource } from "./port";
import type { MessagingSettings } from "./settings";

export const SERVICE_BUS_AUDIENCE = "https://servicebus.azure.net";
const MESSAGING_API_VERSION = "2017-04";

/** The path of the queue or the subscription a caller reads from. */
export function sourcePath(settings: MessagingSettings, source: ReceiveSource): string {
  return source === "queue" ? `/${settings.queue}` : `/${settings.topic}/subscriptions/${settings.subscription}`;
}

/** The path of a locked message: its MessageId, or its SequenceNumber when it has none. */
export function lockedPath(entityPath: string, messageId: string, lockToken: string): string {
  return `${entityPath}/messages/${encodeURIComponent(messageId)}/${encodeURIComponent(lockToken)}`;
}

export interface ServiceBusRequest {
  baseUrl: string;
  method: HttpAttempt["method"];
  path: string;
  token: string;
  requestId: string;
  query?: Record<string, string>;
  headers?: Record<string, string>;
  body?: Buffer;
}

export function serviceBusRequest(input: ServiceBusRequest): HttpAttempt {
  const url = new URL(input.path, input.baseUrl);
  for (const [name, value] of Object.entries({ ...input.query, "api-version": MESSAGING_API_VERSION })) url.searchParams.set(name, value);
  return {
    method: input.method,
    url,
    headers: { ...input.headers, authorization: `Bearer ${input.token}`, "x-ms-client-request-id": input.requestId },
    body: input.body,
  };
}

export interface HttpAttempt {
  method: "GET" | "POST" | "PUT" | "DELETE";
  url: URL;
  headers?: Record<string, string>;
  body?: Buffer;
}

export interface HttpReply {
  status: number;
  headers: IncomingHttpHeaders;
  body: Buffer;
}

export interface TransportSettings {
  minimumTls: "TLSv1.2" | "TLSv1.3";
  /** Simulated mode: the mock's own certificate, so certificate checking stays on. */
  trustedCertificatePem?: string;
  attemptTimeoutMilliseconds: number;
}

/** Sends one request. Rejects when no reply arrived: a time-out has the name "TimeoutError". */
export function httpsAttempt(attempt: HttpAttempt, transport: TransportSettings): Promise<HttpReply> {
  return new Promise((resolve, reject) => {
    const outgoing = request(attempt.url, {
      method: attempt.method,
      headers: { ...attempt.headers, "content-length": String(attempt.body?.length ?? 0) },
      minVersion: transport.minimumTls,
      ca: transport.trustedCertificatePem,
      signal: AbortSignal.timeout(transport.attemptTimeoutMilliseconds),
    }, (reply) => {
      const chunks: Buffer[] = [];
      reply.on("data", (chunk: Buffer) => chunks.push(chunk));
      reply.on("end", () => resolve({ status: reply.statusCode ?? 0, headers: reply.headers, body: Buffer.concat(chunks) }));
      reply.on("error", reject);
    });
    // The abort signal reports an AbortError; callers need to know it was the time limit.
    outgoing.on("error", (error) => {
      if (error.name !== "AbortError") return reject(error);
      reject(Object.assign(new Error("No reply within the attempt time limit."), { name: "TimeoutError" }));
    });
    outgoing.end(attempt.body);
  });
}
