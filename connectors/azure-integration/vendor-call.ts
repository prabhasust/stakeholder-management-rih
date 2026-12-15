// One call to the service, as CON-22, with its retries (F-040 FR-002, FR-005, FR-006, NFR-002; port contract "Retry
// rule" and "Request limit"). Without a token nothing is sent. Only a time-out, 429, 502, 503 and 504 are tried
// again, within the attempt cap and the call budget; every request waits its turn under the request limit.
import { retryConnectorCall } from "../shared/retry";
import type { SharedErrorCategory, TargetRateLimiter } from "../shared/types";
import { failed, succeeded, type Outcome } from "./outcome";
import { httpsAttempt, serviceBusRequest, SERVICE_BUS_AUDIENCE, type HttpAttempt, type HttpReply, type ServiceBusRequest, type TransportSettings } from "./service-bus-client";
import type { ServiceTokens } from "./service-token";
import type { MessagingSettings } from "./settings";
import { failureOfStatus } from "./vendor-errors";

const RETRIED_STATUSES = [429, 502, 503, 504];
const WAIT_FOR_A_SLOT_MILLISECONDS = 50;

export type ServiceRequest = Pick<ServiceBusRequest, "method" | "path" | "query" | "headers" | "body"> & {
  /** The statuses that mean the service did what was asked. */
  expect: number[];
};

/** Makes a call to the messaging interface under one request id. */
export type ServiceCall = (request: ServiceRequest) => Promise<Outcome<HttpReply>>;

export interface VendorCallParts {
  settings: MessagingSettings;
  tokens: ServiceTokens;
  transport: TransportSettings;
  limiter: TargetRateLimiter;
  now: () => number;
  wait: (milliseconds: number) => Promise<void>;
}

/** Counts the retries of one operation, for its result and diagnostic. */
export interface RetryTally {
  retries: number;
}

/** Waits until the request limit allows one more call; false when that would pass the call budget. */
export async function waitForSlot(parts: VendorCallParts): Promise<boolean> {
  for (let waited = 0; !parts.limiter.tryAcquire(parts.now()); waited += WAIT_FOR_A_SLOT_MILLISECONDS) {
    if (waited + WAIT_FOR_A_SLOT_MILLISECONDS > parts.settings.callBudgetMilliseconds) return false;
    await parts.wait(WAIT_FOR_A_SLOT_MILLISECONDS);
  }
  return true;
}

export function serviceCallFor(parts: VendorCallParts, requestId: string, tally: RetryTally): ServiceCall {
  return async ({ expect, ...request }) => {
    const token = await parts.tokens.tokenFor(SERVICE_BUS_AUDIENCE);
    if (!token.ok) return token;
    const attempt = serviceBusRequest({ ...request, baseUrl: parts.settings.messagingUrl, token: token.value, requestId });
    return sendWithRetries(parts, attempt, expect, tally);
  };
}

/** Also used for the workflow call, which has its own token and address. */
export async function sendWithRetries(
  parts: VendorCallParts, attempt: HttpAttempt, expect: number[], tally: RetryTally,
): Promise<Outcome<HttpReply>> {
  // The first wait happens here, so waiting is never reported as a time-out of a call that was not made.
  if (!(await waitForSlot(parts))) return failed("throttled");
  let attempts = 0;
  let noReply = false;

  // retryConnectorCall retries what is thrown and passes on what is returned.
  const oneAttempt = async (): Promise<Outcome<HttpReply>> => {
    attempts += 1;
    if (attempts > 1) {
      tally.retries += 1;
      if (!(await waitForSlot(parts))) return failed("throttled");
    }
    let reply: HttpReply;
    try {
      reply = await httpsAttempt(attempt, parts.transport);
    } catch (error) {
      if ((error as Error).name !== "TimeoutError") return failed("unavailable");
      noReply = true;
      throw { category: "timeout" };
    }
    if (expect.includes(reply.status)) return succeeded(reply);
    const failure = failureOfStatus(reply.status, reply.headers["retry-after"]);
    if (RETRIED_STATUSES.includes(reply.status)) throw failure;
    return { ...failure, afterNoReply: noReply };
  };

  try {
    return await retryConnectorCall(oneAttempt, {
      retryLimit: parts.settings.attemptCap - 1,
      backOffMilliseconds: parts.settings.backOffMilliseconds,
      timeoutMilliseconds: parts.settings.callBudgetMilliseconds,
      jitterRatio: 0.2,
      throttledWhenRetryAfterExceedsBudget: true,
    });
  } catch (thrown) {
    const { category, retryAfterMilliseconds } = thrown as { category: SharedErrorCategory; retryAfterMilliseconds?: number };
    return failed(category, { retryAfterMilliseconds });
  }
}
