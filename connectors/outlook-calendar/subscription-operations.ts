// CON-03's three subscription operations (FR-009, FR-010; contracts/outlook-ports.md "setUpSubscription",
// "renewSubscription", "removeSubscription"). Moved out of outlook-calendar-connector.ts at the code gate (pr feedback 1
// item f), so that file stays near the 300-line target (RD-04). The connector still runs each one inside its own `run`
// (one result, one diagnostic) and lends it the steps below, so the refusal order, the limiter, the breaker and the
// data-class filter are the connector's and are not repeated here.
import { randomBytes } from "node:crypto";
import { checkReply, checkSchema, type GraphReply, type GraphRequest } from "./graph-client";
import { toSubscriptionGrant, type GraphSubscription } from "./mapping";
import type { CallContext, OptInState, RemovalResult, SubscriptionGrant } from "./port";
import { failureOfReply, makeFailure } from "./vendor-errors";

/** An outgoing body before the filter: each field with its data class from the contract's `x-data-class`. */
export type ClassedBody = Record<string, { value: unknown; dataClass: string }>;

/** A field of a subscription body; every one of them is `general` in the contract (SubscriptionRequest, SubscriptionRenewal). */
const general = (value: unknown) => ({ value, dataClass: "general" });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** 32 random bytes are 43 base64url characters: the client state the contract asks for (DEC-F017-03). */
const CLIENT_STATE_BYTES = 32;

/** What the connector lends a subscription operation: its refusals, its two ways to call Graph, and two settings. */
export interface SubscriptionSteps {
  refuseCaller(context: CallContext): void;
  refuseOptedOut(optInState: OptInState | undefined): void;
  callGraph(context: CallContext, request: Pick<GraphRequest, "method" | "path">): Promise<GraphReply>;
  callGraphWithBody(context: CallContext, request: { method: "POST" | "PATCH"; path: string; body: ClassedBody }): Promise<GraphReply>;
  notificationAddress: string;
  subscriptionLifetimeMinutes: number;
}

/**
 * Subscribes the user's own calendar to the receiving address of the setting. The calendar service first checks the
 * address answers (`answerAddressCheck`); if it does not, nothing is made. The client state is made here, returned
 * once, and not kept: the caller keeps it to check notifications (DEC-F017-03).
 */
export async function setUpSubscription(steps: SubscriptionSteps, context: CallContext, input: { optInState?: OptInState }): Promise<SubscriptionGrant> {
  steps.refuseCaller(context);
  steps.refuseOptedOut(input.optInState);
  const clientState = randomBytes(CLIENT_STATE_BYTES).toString("base64url");
  const reply = await steps.callGraphWithBody(context, {
    method: "POST",
    path: "/subscriptions",
    body: {
      changeType: general("created,updated,deleted"),
      notificationUrl: general(steps.notificationAddress),
      resource: general("me/events"),
      expirationDateTime: general(expiryFromNow(steps)),
      clientState: general(clientState),
    },
  });
  // The service answers 400 ValidationError when the receiving address did not echo its check.
  if (reply.status === 400 && graphErrorCodeOf(reply.body) === "ValidationError") throw makeFailure("bad_data", { ruleId: "address_check_failed" });
  const failure = failureOfReply(reply);
  if (failure) throw failure;
  return toSubscriptionGrant(checkReply("createSubscription", reply.status, reply.body) as GraphSubscription, clientState);
}

/** Renews one of the user's own subscriptions for the full lifetime again. Another user's is `not_found`. */
export async function renewSubscription(steps: SubscriptionSteps, context: CallContext, input: { subscriptionRef: string; optInState?: OptInState }): Promise<SubscriptionGrant> {
  steps.refuseCaller(context);
  steps.refuseOptedOut(input.optInState);
  refuseSubscriptionRef(input.subscriptionRef);
  const reply = await steps.callGraphWithBody(context, {
    method: "PATCH",
    path: `/subscriptions/${input.subscriptionRef}`,
    body: { expirationDateTime: general(expiryFromNow(steps)) },
  });
  const failure = failureOfReply(reply);
  if (failure) throw failure;
  return toSubscriptionGrant(checkReply("renewSubscription", reply.status, reply.body) as GraphSubscription);
}

/**
 * The opt-out step: removes one of the user's own subscriptions. It takes no opt-in state, and reports `removed`
 * only when the service said so; any failure is reported as that failure, never as `removed` (P-06).
 */
export async function removeSubscription(steps: SubscriptionSteps, context: CallContext, input: { subscriptionRef: string }): Promise<RemovalResult> {
  steps.refuseCaller(context);
  refuseSubscriptionRef(input.subscriptionRef);
  const reply = await steps.callGraph(context, { method: "DELETE", path: `/subscriptions/${input.subscriptionRef}` });
  const failure = failureOfReply(reply);
  if (failure) throw failure;
  return { removed: true as const };
}

/** The expiry to ask for: the full subscription lifetime from now (DEC-F017-10); the service may shorten it. */
function expiryFromNow(steps: SubscriptionSteps): string {
  return new Date(Date.now() + steps.subscriptionLifetimeMinutes * 60_000).toISOString();
}

/** A subscription reference is the service's UUID; anything else is bad_data naming `subscriptionRef`. */
function refuseSubscriptionRef(subscriptionRef: unknown): void {
  if (typeof subscriptionRef !== "string" || !UUID.test(subscriptionRef)) throw makeFailure("bad_data", { fieldName: "subscriptionRef" });
}

/** The code of a Graph error body, when it is one the contract declares; undefined otherwise. Never the message. */
function graphErrorCodeOf(body: unknown): string | undefined {
  try {
    return (checkSchema("GraphError", body) as { error: { code: string } }).error.code;
  } catch {
    return undefined;
  }
}
