// CON-04, the Teams connector: TeamsNotificationPort over Microsoft Graph (FR-018, FR-019, FR-020, FR-029, FR-043;
// contracts/teams-ports.md). It sends one content-free notification to one hub user, as the notification service identity.
// Every call goes: the inputs are checked (bad_data names the field) -> the recipient must be on the hub-user list
// (anything else, or a list that cannot answer, is not_allowed and nothing is sent) -> the limiter, then the breaker ->
// the Graph request -> the status mapped to a shared category. Each call ends with one payload-free diagnostic.
import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";
import { CallGuard } from "../shared/call-guard";
import type { CircuitBreakerState } from "../shared/circuit-breaker";
import { createPayloadFreeDiagnostic } from "../shared/request-context";
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../shared/result";
import type { SharedErrorCategory } from "../shared/types";
import { TeamsGraphClient } from "./graph-client";
import { isNotificationKind, toActivityNotification } from "./mapping";
import {
  TEAMS_PORT_CAPABILITIES,
  type TeamsCallContext,
  type TeamsCapability,
  type TeamsHealthReport,
  type TeamsNotificationInput,
  type TeamsNotificationPort,
} from "./port";
import type { TeamsSettings } from "./settings";
import { asFailure, failureOfReply, isFailure, makeFailure } from "./vendor-errors";

const TARGET = "CON-04";
/** The reference the limiter counts under: every send is made by the one notification service identity. */
const SERVICE_IDENTITY = "notification-service";
const USER_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** What `client-request-id` may hold; another value is replaced by a new UUID so the call can still be traced. */
const REQUEST_ID = /^[A-Za-z0-9-]{1,64}$/;

/** A send is repeated only when it was throttled or the service was unavailable. A timed-out send may have been delivered. */
const REPEATED_CATEGORIES: readonly SharedErrorCategory[] = ["throttled", "unavailable"];

/** What one call notes while it runs: its retries. Each call gets its own notes; nothing is kept after it returns. */
interface CallNotes { retryCount: number; omittedFieldNames: string[] }

export class TeamsConnector implements TeamsNotificationPort {
  private readonly client: TeamsGraphClient;
  private readonly guard: CallGuard;

  public constructor(private readonly settings: TeamsSettings) {
    this.client = new TeamsGraphClient(settings);
    this.guard = new CallGuard(
      settings.limits,
      settings.requestLimit,
      settings.processingLocation,
      settings.approvedDataClasses,
      (error) => (isFailure(error) ? error.category : undefined),
    );
  }

  public async sendNotification(context: TeamsCallContext, input: TeamsNotificationInput): Promise<ConnectorResult<{ sentAt: string }>> {
    const requestIdentifier = requestIdentifierOf(context);
    return runCall(this.settings, "sendNotification", requestIdentifier, async (notes) => {
      refuseBadInput(input);
      notes.omittedFieldNames = droppedFieldNames(input);
      await refuseNonHubUser(this.settings, input.recipient);
      const waitMilliseconds = this.guard.overLimitWait(SERVICE_IDENTITY);
      if (waitMilliseconds !== undefined) throw makeFailure("throttled", { retryAfterMilliseconds: waitMilliseconds });

      const body = toActivityNotification(input.kind, this.settings.listLink);
      const path = `/users/${input.recipient}/teamwork/sendActivityNotification`;
      await this.guard.guarded(async () => {
        const reply = await this.client.send({
          path,
          body,
          token: this.settings.serviceToken(),
          requestIdentifier,
          attemptTimeoutMilliseconds: this.settings.limits.attemptTimeoutMilliseconds,
        });
        const failure = failureOfReply(reply);
        if (failure) throw failure;
      }, notes, () => makeFailure("unavailable"), (category) => REPEATED_CATEGORIES.includes(category));
      return { sentAt: new Date().toISOString() };
    });
  }

  /** Available when a TLS connection is made and the breaker lets calls through. The answer is a value, never a failure. */
  public async health(): Promise<TeamsHealthReport> {
    // canPass first: a breaker whose open period has ended closes here, as it would for the next call.
    const passes = this.guard.canPass();
    const reachable = await this.client.canConnect(this.settings.limits.attemptTimeoutMilliseconds);
    return { state: reachable && passes ? "available" : "unavailable", breaker: this.guard.state(), mode: this.settings.mode };
  }

  public capabilities(): readonly TeamsCapability[] {
    return [...TEAMS_PORT_CAPABILITIES];
  }

  /** Test-only (T-STL-01): what the connector holds between calls: the breaker state and limiter counts, nothing else. */
  public stateReport(): { breaker: CircuitBreakerState; limiterCounts: Record<string, number> } {
    return { breaker: this.guard.state(), limiterCounts: this.guard.limiterCounts() };
  }

}

// The helpers below are plain functions, not methods, so the connector's own method list stays the port and nothing else (T-CON-02).

function refuseBadInput(input: TeamsNotificationInput): void {
  if (typeof input?.recipient !== "string" || !USER_ID.test(input.recipient)) throw makeFailure("bad_data", { fieldName: "recipient" });
  if (!isNotificationKind(input.kind)) throw makeFailure("bad_data", { fieldName: "kind" });
}

/**
 * The data-class filter (FR-025): Teams may receive the recipient id and the kind's own words, which are `general`. The body is
 * built from the kind alone, so any other field a caller passes is never read; its name (never its value) is returned for the log.
 */
function droppedFieldNames(input: TeamsNotificationInput): string[] {
  return Object.keys(input).filter((name) => name !== "recipient" && name !== "kind");
}

/** Fails closed (FR-019): a user who is not on the hub-user list, or a list that cannot answer, gets nothing sent. */
async function refuseNonHubUser(settings: TeamsSettings, recipient: string): Promise<void> {
  let isHubUser = false;
  try {
    isHubUser = (await settings.isHubUser(recipient)) === true;
  } catch {
    isHubUser = false;
  }
  if (!isHubUser) throw makeFailure("not_allowed");
}

/** Runs one operation, turns what it returns or throws into a ConnectorResult, and sends one payload-free diagnostic. */
async function runCall<T>(
  settings: TeamsSettings,
  operation: string,
  requestIdentifier: string,
  step: (notes: CallNotes) => Promise<T>,
): Promise<ConnectorResult<T>> {
  const started = performance.now();
  const notes: CallNotes = { retryCount: 0, omittedFieldNames: [] };
  let result: ConnectorResult<T>;
  try {
    const value = await step(notes);
    result = createSuccessResult({ operation, value, durationMilliseconds: performance.now() - started, retryCount: notes.retryCount });
  } catch (error) {
    const failure = asFailure(error);
    result = createFailureResult({
      operation,
      category: failure.category,
      durationMilliseconds: performance.now() - started,
      retryCount: notes.retryCount,
      retryAfterMilliseconds: failure.retryAfterMilliseconds,
      fieldName: failure.fieldName,
    });
  }
  settings.onDiagnostic?.(createPayloadFreeDiagnostic({
    target: TARGET,
    operation,
    outcome: result.status === "success" ? "success" : result.error.category,
    durationMilliseconds: result.durationMilliseconds,
    retryCount: notes.retryCount,
    omittedFieldNames: notes.omittedFieldNames,
    requestIdentifier,
  }));
  return result;
}

function requestIdentifierOf(context: TeamsCallContext | undefined): string {
  const given = context?.requestId;
  return typeof given === "string" && REQUEST_ID.test(given) ? given : randomUUID();
}
