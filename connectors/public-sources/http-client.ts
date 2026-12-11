// The HTTP client of CON-15 and CON-16: one read, sent with `node:http` or `node:https` (FR-010, FR-012, FR-013,
// FR-016, FR-017, FR-018; research R-08). `sendOnce` makes exactly one attempt. Retries, the breaker and the request
// limiter are put around it in `readFromSource`, so what one attempt does never changes.
// What is sent: the declared parameters of data-model section 8 after the data-class filter, and the headers
// `authorization`, `x-request-id` and `accept`. Nothing a caller adds reaches the request.
import http from "node:http";
import https from "node:https";
import type { CircuitBreaker } from "../shared/circuit-breaker";
import { filterDataClassFields } from "../shared/data-class-filter";
import { mapTargetStatusToErrorCategory } from "../shared/errors";
import { isEligibleRetryCategory, parseRetryAfter, retryConnectorCall } from "../shared/retry";
import type { SharedErrorCategory, TargetRateLimiter } from "../shared/types";
import {
  ATTEMPT_TIMEOUT_MILLISECONDS, BACK_OFF_MILLISECONDS, CALL_BUDGET_MILLISECONDS, JITTER_RATIO, LIMITER_WINDOW_MILLISECONDS,
  LONGEST_RETRY_AFTER_MILLISECONDS, MAX_REPLY_BYTES, RETRY_LIMIT,
} from "./limits";

// ---- what is sent ----

/** The parameters a read may send, each `public` (data-model section 8). A name not here is never sent. */
const DECLARED_PARAMETER_CLASSES: Record<string, string> = {
  org: "public", changedSince: "public", since: "public", status: "public", limit: "public",
};

export interface OutboundParameters {
  parameters: Record<string, string>;
  /** The names of the fields that did not leave. Never values (FR-010). */
  omittedFieldNames: string[];
}

/**
 * Keeps the declared parameters and drops every field the caller added. `declared` is what the connector itself
 * sends; `extraFields` is what the caller offered. A declared value always wins over a caller's field of the same name.
 */
export function chooseOutboundParameters(declared: Record<string, string | number>, extraFields: Record<string, unknown> = {}): OutboundParameters {
  const offered = { ...extraFields, ...declared };
  const filtered = filterDataClassFields(offered, DECLARED_PARAMETER_CLASSES, ["public"], "Australia");
  const overriddenNames = Object.keys(extraFields).filter((name) => name in declared);
  const parameters = Object.fromEntries(Object.entries(filtered.value).map(([name, value]) => [name, String(value)]));
  return { parameters, omittedFieldNames: [...new Set([...filtered.omittedFieldNames, ...overriddenNames])] };
}

/** The address of one read: the source's address, the path and the query. */
export function addressOf(baseUrl: URL, path: string, parameters: Record<string, string>): string {
  const address = new URL(baseUrl.href.replace(/\/$/, "") + path);
  for (const [name, value] of Object.entries(parameters)) address.searchParams.set(name, value);
  return address.href;
}

// ---- one attempt ----

export interface OneRequest {
  /** The whole address, query included. */
  address: string;
  /** The service credential for this call. It goes in `Authorization` and nowhere else. */
  credential: string;
  /** A UUID v4, sent as `x-request-id` (FR-018). */
  requestIdentifier: string;
}

/** The parsed reply of a 200, or one shared category (plus the wait the source asked for, on a 429). */
export type SendOutcome =
  | { ok: true; body: unknown }
  | { ok: false; category: SharedErrorCategory; retryAfterMilliseconds?: number };

const failed = (category: SharedErrorCategory): SendOutcome => ({ ok: false, category });

/** The outcome of a reply that is not a 200. A 429 carries its Retry-After, in milliseconds, when it has one. */
function outcomeOfStatus(status: number, retryAfter: string | undefined): SendOutcome {
  const category = mapTargetStatusToErrorCategory(status);
  if (category !== "throttled" || retryAfter === undefined) return failed(category);
  return { ok: false, category, retryAfterMilliseconds: parseRetryAfter(retryAfter, 0) };
}

/**
 * Sends one GET and answers once. No reply in 5,000 ms is `timeout` and the connection is closed, so an abandoned
 * try does not stay open (FR-012). A reply above 1 MiB is stopped as it arrives and is `bad_data`; a 200 that is not
 * JSON is `bad_data` (FR-016). A refused or dropped connection is `unavailable`. It never throws and never retries.
 */
export function sendOnce(request: OneRequest): Promise<SendOutcome> {
  return new Promise((resolve) => {
    let isFinished = false;
    const finish = (outcome: SendOutcome): void => {
      if (isFinished) return;
      isFinished = true;
      clearTimeout(timer);
      resolve(outcome);
    };

    const url = new URL(request.address);
    const transport = url.protocol === "https:" ? https : http;
    let clientRequest: http.ClientRequest;
    try {
      // `agent: false` uses a new connection that closes after the reply, so no socket outlives the call.
      clientRequest = transport.request(url, {
        method: "GET",
        agent: false,
        headers: { authorization: `Bearer ${request.credential}`, "x-request-id": request.requestIdentifier, accept: "application/json" },
      }, (response) => readReply(response, clientRequest, finish));
    } catch {
      // A credential or identifier that cannot be written into a header: nothing was sent.
      resolve(failed("bad_data"));
      return;
    }
    const timer = setTimeout(() => {
      clientRequest.destroy();
      finish(failed("timeout"));
    }, ATTEMPT_TIMEOUT_MILLISECONDS);
    clientRequest.on("error", () => finish(failed("unavailable")));
    clientRequest.end();
  });
}

/** Reads the reply, refusing a body above the ceiling as soon as it is known to be too big. */
function readReply(response: http.IncomingMessage, clientRequest: http.ClientRequest, finish: (outcome: SendOutcome) => void): void {
  const status = response.statusCode ?? 0;
  if (status !== 200) {
    response.resume();
    finish(outcomeOfStatus(status, response.headers["retry-after"]));
    return;
  }
  const chunks: Buffer[] = [];
  let receivedBytes = 0;
  response.on("data", (chunk: Buffer) => {
    receivedBytes += chunk.length;
    if (receivedBytes > MAX_REPLY_BYTES) {
      clientRequest.destroy();
      finish(failed("bad_data"));
      return;
    }
    chunks.push(chunk);
  });
  response.on("error", () => finish(failed("unavailable")));
  response.on("end", () => finish(parseJson(Buffer.concat(chunks))));
}

function parseJson(body: Buffer): SendOutcome {
  try {
    return { ok: true, body: JSON.parse(body.toString("utf8")) as unknown };
  } catch {
    return failed("bad_data");
  }
}

// ---- one read ----

export interface SourceRead {
  baseUrl: URL;
  path: string;
  parameters: Record<string, string>;
  credential: string;
  requestIdentifier: string;
  /** Counts failed reads of this connector: it opens after 3 in a row (the caller checks it before a read). */
  breaker: CircuitBreaker;
  /** Holds this connector to 10 requests a second (research R-08). */
  limiter: TargetRateLimiter;
}

export type SourceOutcome = SendOutcome & { retryCount: number };

/** What `retryConnectorCall` rethrows: one shared category, and the wait a 429 or the limiter asked for. */
interface ReadFailure {
  category: SharedErrorCategory;
  retryAfterMilliseconds?: number;
}

const isReadFailure = (error: unknown): error is ReadFailure =>
  typeof error === "object" && error !== null && typeof (error as ReadFailure).category === "string";

/**
 * One read of the source: up to three tries (`sendOnce` each), a wait between them, one whole-call budget, and the
 * limiter and breaker round them (FR-012, FR-013, FR-017; research R-08). It never throws and never changes what one
 * try does. A try that was not given a turn by the limiter sends nothing; it is a throttled try like a 429, and the
 * same helper waits for it.
 */
export async function readFromSource(read: SourceRead): Promise<SourceOutcome> {
  let tries = 0;
  // A 429 whose Retry-After is above the longest wait we honour ends the read: the helper has no such cap, so this
  // flag tells `isEligible` that the next retry is not wanted.
  let isRetryAfterTooLong = false;

  async function tryOnce(): Promise<unknown> {
    tries += 1;
    if (!read.limiter.tryAcquire()) {
      // The limiter's window is one second, so waiting one second always gets the next turn.
      throw { category: "throttled", retryAfterMilliseconds: LIMITER_WINDOW_MILLISECONDS } satisfies ReadFailure;
    }
    const outcome = await sendOnce({
      address: addressOf(read.baseUrl, read.path, read.parameters),
      credential: read.credential,
      requestIdentifier: read.requestIdentifier,
    });
    if (outcome.ok) return outcome.body;
    if (outcome.retryAfterMilliseconds !== undefined && outcome.retryAfterMilliseconds > LONGEST_RETRY_AFTER_MILLISECONDS) {
      isRetryAfterTooLong = true;
    }
    throw { category: outcome.category, retryAfterMilliseconds: outcome.retryAfterMilliseconds } satisfies ReadFailure;
  }

  try {
    const body = await retryConnectorCall(tryOnce, {
      retryLimit: RETRY_LIMIT,
      backOffMilliseconds: BACK_OFF_MILLISECONDS,
      jitterRatio: JITTER_RATIO,
      timeoutMilliseconds: CALL_BUDGET_MILLISECONDS,
      attemptTimeoutMilliseconds: ATTEMPT_TIMEOUT_MILLISECONDS,
      throttledWhenRetryAfterExceedsBudget: true,
      isEligible: (category) => isEligibleRetryCategory(category) && !(category === "throttled" && isRetryAfterTooLong),
    });
    read.breaker.recordSuccess();
    return { ok: true, body, retryCount: tries - 1 };
  } catch (error) {
    if (!isReadFailure(error)) throw error;
    recordOnBreaker(read.breaker, error.category);
    return { ok: false, category: error.category, retryAfterMilliseconds: error.retryAfterMilliseconds, retryCount: Math.max(0, tries - 1) };
  }
}

/**
 * The breaker counts reads that ended unavailable or timed out. A throttled read says the source is alive and busy, so
 * it changes nothing; any other answer (even a refusal or bad content) shows the source is up, so it resets the count.
 */
function recordOnBreaker(breaker: CircuitBreaker, category: SharedErrorCategory): void {
  if (category === "unavailable" || category === "timeout") breaker.recordFailure();
  else if (category !== "throttled") breaker.recordSuccess();
}
