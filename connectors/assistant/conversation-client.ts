// The assistant's conversation calls over HTTPS (contracts/assistant-copilot-studio.openapi.yaml, startConversation
// and askInConversation; connector specification §6; FR-001, FR-016, NFR-001).
// This file only sends and reads. It holds no mode check and imports no settings (CF-19): it sends every header of
// the extra-headers map it is given, and the factory in index.ts decides what goes in that map. It reads the whole
// reply before returning, so the caller never sees part of an answer. It never logs a token, a question or a reply.
import { request as httpsRequest } from "node:https";
import { rootCertificates } from "node:tls";

/** The interface version the contract copies (ApiVersion parameter). */
export const API_VERSION = "2022-03-01-preview";
/** A reply larger than this is cut off and treated as bad data: the longest answer is 20,000 characters. */
const MAX_REPLY_BYTES = 1_048_576;

export interface ConversationClientOptions {
  /** Scheme, host and port of the assistant. Must be https. */
  baseUrl: string;
  agentSchemaName: string;
  /** One call is cut off after this (FR-008). */
  attemptTimeoutMilliseconds: number;
  minTlsVersion: "TLSv1.2";
  /** The loopback certificate of the mock, trusted beside the usual roots (simulated mode only; given by index.ts). */
  trustedCertificatePem?: string;
  /** Headers sent on every call, exactly as given (in simulated mode, the mock's run credential). */
  extraHeaders: Readonly<Record<string, string>>;
}

/** Who is asking, for one call. */
export interface ConversationAttempt {
  /** The user's delegated token; never logged. */
  userToken: string;
  /** Sent as x-ms-client-request-id (FR-016). */
  requestIdentifier: string;
}

/** What one call came back with: a reply (any status), no reply in time, or no connection at all. */
export type ConversationResponse =
  | { kind: "reply"; status: number; headers: Readonly<Record<string, string | undefined>>; body: string }
  | { kind: "timeout" }
  | { kind: "connection_failed" };

export interface ConversationClient {
  /** Starts a new conversation as the user; the reply carries the conversation id in `x-ms-conversationid`. */
  startConversation(attempt: ConversationAttempt): Promise<ConversationResponse>;
  /** Sends the question into that conversation and reads every reply activity until the stream ends. */
  askInConversation(attempt: ConversationAttempt, conversationId: string, questionText: string): Promise<ConversationResponse>;
  /**
   * Sends one event activity into that conversation (F-020: the capture proposal request) and reads every reply activity
   * until the stream ends. Optional so that a stand-in made for questions alone still fits; the connector refuses a
   * capture request when it is missing.
   */
  sendEventInConversation?(attempt: ConversationAttempt, conversationId: string, event: { name: string; value: unknown }): Promise<ConversationResponse>;
  /**
   * Reachability only, with no token and no question: a request to `check.path` (a path on the assistant's address)
   * whose status is compared by the caller. Which path and method is the factory's choice (connector specification §3).
   */
  checkReachable?(check: { method: "GET" | "POST"; path: string }): Promise<ConversationResponse>;
}

/** Builds the client, or throws when the address is not https. */
export function createConversationClient(options: ConversationClientOptions): ConversationClient {
  const origin = new URL(options.baseUrl);
  if (origin.protocol !== "https:") throw new Error("The assistant address must be https; plain http is refused.");
  const conversations = `${origin.origin}/copilotstudio/dataverse-backed/authenticated/bots/${encodeURIComponent(options.agentSchemaName)}/conversations`;
  const ca = options.trustedCertificatePem ? [...rootCertificates, options.trustedCertificatePem] : undefined;

  function post(address: string, attempt: ConversationAttempt, body: unknown): Promise<ConversationResponse> {
    const url = new URL(address);
    url.searchParams.set("api-version", API_VERSION);
    const payload = Buffer.from(JSON.stringify(body), "utf8");
    // The fixed headers come last, so an extra header can never replace the token or the request id.
    return send("POST", url, payload, {
      ...options.extraHeaders,
      accept: "text/event-stream",
      authorization: `Bearer ${attempt.userToken}`,
      "content-type": "application/json",
      "content-length": String(payload.length),
      "x-ms-client-request-id": attempt.requestIdentifier,
    });
  }

  function send(method: "GET" | "POST", url: URL, payload: Buffer | undefined, headers: Record<string, string>): Promise<ConversationResponse> {
    return new Promise<ConversationResponse>((resolve) => {
      let settled = false;
      const finish = (response: ConversationResponse): void => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(response);
      };
      const outgoing = httpsRequest(url, { method, headers, ca, minVersion: options.minTlsVersion }, (incoming) => {
        const chunks: Buffer[] = [];
        let received = 0;
        incoming.on("data", (chunk: Buffer) => {
          received += chunk.length;
          if (received > MAX_REPLY_BYTES) {
            outgoing.destroy();
            // Too much to be an answer: given back as a reply that will not parse, so it ends as bad data.
            finish({ kind: "reply", status: incoming.statusCode ?? 0, headers: {}, body: "" });
            return;
          }
          chunks.push(chunk);
        });
        incoming.on("end", () => finish({ kind: "reply", status: incoming.statusCode ?? 0, headers: headersOf(incoming.headers), body: Buffer.concat(chunks).toString("utf8") }));
        incoming.on("error", () => finish({ kind: "connection_failed" }));
      });
      const timer = setTimeout(() => {
        outgoing.destroy();
        finish({ kind: "timeout" });
      }, options.attemptTimeoutMilliseconds);
      outgoing.on("error", () => finish({ kind: "connection_failed" }));
      outgoing.end(payload);
    });
  }

  return {
    startConversation: (attempt) => post(conversations, attempt, { emitStartConversationEvent: false }),
    askInConversation: (attempt, conversationId, questionText) =>
      post(`${conversations}/${encodeURIComponent(conversationId)}`, attempt, { activity: { type: "message", text: questionText, textFormat: "plain" } }),
    sendEventInConversation: (attempt, conversationId, event) =>
      post(`${conversations}/${encodeURIComponent(conversationId)}`, attempt, { activity: { type: "event", name: event.name, value: event.value } }),
    checkReachable: (check) => send(check.method, new URL(check.path, origin), undefined, { ...options.extraHeaders }),
  };
}

/** Header names in lower case, one value each. */
function headersOf(raw: Record<string, string | string[] | undefined>): Record<string, string | undefined> {
  return Object.fromEntries(Object.entries(raw).map(([name, value]) => [name.toLowerCase(), Array.isArray(value) ? value[0] : value]));
}
