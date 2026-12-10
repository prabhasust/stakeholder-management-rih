// CON-22's operations (F-040 FR-001, FR-005, FR-006, FR-012). Each one passes the circuit breaker, checks its input,
// calls the service and gives a MessagingResult with the request id and one payload-free diagnostic. Between calls the
// connector keeps only its tokens, the breaker count and the request window: no message and no list of ids (CF-04).
import { randomUUID } from "node:crypto";
import { CircuitBreaker } from "../shared/circuit-breaker";
import { createFailureResult, createSuccessResult } from "../shared/result";
import type { SecretStore } from "../shared/secret-store";
import type { SharedErrorCategory, TargetRateLimiter } from "../shared/types";
import { DEFAULT_MAXIMUM_ITEMS, listHeldAsideMessages } from "./held-aside";
import { settleLocked } from "./locks";
import { toBrokerProperties, toMessageBody, type MessagingContract } from "./mapping";
import { checkOutgoingMessage } from "./outgoing-checks";
import { failed, succeeded, type Outcome } from "./outcome";
import {
  MESSAGING_OPERATIONS,
  type ConnectorDiagnostic,
  type HeldAsideListing,
  type Interruption,
  type ListHeldAsideInput,
  type MessagingPort,
  type MessagingResult,
  type PublishAccepted,
  type PublishInput,
  type ReceiveInput,
  type ReceiveOutcome,
  type ReceiveSource,
  type SettleInput,
  type Settlement,
  type StartWorkflowInput,
  type WorkflowAccepted,
} from "./port";
import { DEFAULT_MAXIMUM_MESSAGES, receiveMessages } from "./receive";
import { httpsAttempt, sourcePath, type TransportSettings } from "./service-bus-client";
import { createServiceTokens } from "./service-token";
import type { MessagingSettings } from "./settings";
import { serviceCallFor, waitForSlot, type RetryTally, type VendorCallParts } from "./vendor-call";
import { startWorkflowRun } from "./workflow-client";

export interface ConnectorParts {
  settings: MessagingSettings;
  contract: MessagingContract;
  approvedDataClasses: readonly string[];
  limiter: TargetRateLimiter;
  secrets?: SecretStore;
  tokenSource?: (audience: string) => Promise<string>;
  trustedCertificatePem?: string;
  onDiagnostic: (diagnostic: ConnectorDiagnostic) => void;
  now: () => number;
  wait: (milliseconds: number) => Promise<void>;
}

/** What an operation produced, with what only the diagnostic needs. */
interface Ran<T> {
  outcome: Outcome<T>;
  omittedFieldNames?: string[];
  counts?: Record<string, number>;
}

/** The failures that say the service is in trouble; the breaker counts these and no others (IA-10). */
const COUNTED_BY_THE_BREAKER: SharedErrorCategory[] = ["timeout", "unavailable", "throttled"];
const MAXIMUM_MESSAGES = 32;
const MAXIMUM_LISTED_IDS = 1000;

/** A change that got no reply may or may not have happened: the caller is told so and nothing is claimed (FR-005). */
const unknownIfTimedOut = <T>(outcome: Outcome<T>): Outcome<T> =>
  !outcome.ok && outcome.category === "timeout" ? { ...outcome, reason: "outcome_unknown" } : outcome;

const outsideRange = (value: number, highest: number) => !Number.isInteger(value) || value < 1 || value > highest;

export function buildMessagingConnector(parts: ConnectorParts): MessagingPort {
  const { settings } = parts;
  const transport: TransportSettings = {
    minimumTls: settings.minimumTls,
    trustedCertificatePem: parts.trustedCertificatePem,
    attemptTimeoutMilliseconds: settings.attemptTimeoutMilliseconds,
  };
  const service: VendorCallParts = {
    settings,
    tokens: createServiceTokens({ settings, secrets: parts.secrets, tokenSource: parts.tokenSource, transport, now: parts.now }),
    transport,
    limiter: parts.limiter,
    now: parts.now,
    wait: parts.wait,
  };
  const breaker = new CircuitBreaker(settings.breakerOpenMilliseconds, settings.breakerThreshold);

  function tellTheBreaker(outcome: Outcome<unknown>): void {
    const interrupted = outcome.ok ? (outcome.value as { interruptedBy?: Interruption }).interruptedBy : undefined;
    const category = outcome.ok ? interrupted?.category : outcome.category;
    if (category && COUNTED_BY_THE_BREAKER.includes(category)) breaker.recordFailure(parts.now());
    else if (outcome.ok && !interrupted) breaker.recordSuccess();
  }

  /** Runs one operation behind the breaker and turns its outcome into the port's result and one diagnostic. */
  async function operate<T>(
    operation: string, requestId: string = randomUUID(), run: (requestId: string, tally: RetryTally) => Promise<Ran<T>>,
  ): Promise<MessagingResult<T>> {
    const startedAt = parts.now();
    const tally: RetryTally = { retries: 0 };
    const open = !breaker.canPass(parts.now());
    const ran: Ran<T> = open ? { outcome: failed("unavailable", { reason: "circuit_open" }) } : await run(requestId, tally);
    // An unreachable health answer is not a success of the service, so it must not reset the count.
    const unreachable = ran.outcome.ok && (ran.outcome.value as { reachable?: boolean }).reachable === false;
    if (!open && !unreachable) tellTheBreaker(ran.outcome);
    return resultOf(operation, requestId, ran, parts.now() - startedAt, tally.retries);
  }

  function resultOf<T>(operation: string, requestId: string, ran: Ran<T>, durationMilliseconds: number, retryCount: number): MessagingResult<T> {
    const { outcome, omittedFieldNames = [], counts } = ran;
    parts.onDiagnostic({
      target: "SYS-020", operation, requestId, durationMilliseconds, retryCount, omittedFieldNames, counts,
      outcome: outcome.ok ? "success" : outcome.category,
      reason: outcome.ok ? undefined : outcome.reason,
    });
    if (outcome.ok) return { ...createSuccessResult({ operation, value: outcome.value, durationMilliseconds, retryCount }), requestId };
    const { category, reason, fieldName, retryAfterMilliseconds } = outcome;
    const failure = createFailureResult({
      operation, category, ruleId: reason, fieldName, retryAfterMilliseconds, durationMilliseconds, retryCount,
      omittedFieldNames: omittedFieldNames.length > 0 ? omittedFieldNames : undefined,
    });
    return { ...failure, requestId };
  }

  const checkOutgoing = (input: PublishInput) => checkOutgoingMessage(
    { contract: parts.contract, approvedDataClasses: parts.approvedDataClasses, maximumMessageBytes: settings.maximumMessageBytes },
    input.message,
  );

  async function publish(requestId: string, tally: RetryTally, entity: string, input: PublishInput): Promise<Ran<PublishAccepted>> {
    const { outcome, omittedFieldNames } = checkOutgoing(input);
    if (!outcome.ok) return { outcome, omittedFieldNames };
    const message = outcome.value;
    const sent = await serviceCallFor(service, requestId, tally)({
      method: "POST",
      path: `/${entity}/messages`,
      headers: { "content-type": "application/json", BrokerProperties: JSON.stringify(toBrokerProperties(message)) },
      body: Buffer.from(JSON.stringify(toMessageBody(message))),
      expect: [201],
    });
    return {
      outcome: sent.ok ? succeeded<PublishAccepted>({ messageId: message.messageId, outcome: "published" }) : unknownIfTimedOut(sent),
      omittedFieldNames,
    };
  }

  /** Only the queue and the subscription named in settings may be read or settled (FR-017). */
  const isSettingsSource = (source: ReceiveSource): boolean => source === "queue" || source === "subscription";
  const notInSettings: Ran<never> = { outcome: failed("forbidden", { reason: "entity_not_in_settings" }) };

  async function receive(requestId: string, tally: RetryTally, input: ReceiveInput): Promise<Ran<ReceiveOutcome>> {
    if (!isSettingsSource(input.from)) return notInSettings;
    if (outsideRange(input.maxMessages ?? DEFAULT_MAXIMUM_MESSAGES, MAXIMUM_MESSAGES)) {
      return { outcome: failed("bad_data", { fieldName: "maxMessages" }) };
    }
    if ((input.alreadyReceived?.length ?? 0) > MAXIMUM_LISTED_IDS) return { outcome: failed("bad_data", { fieldName: "alreadyReceived" }) };
    if ((input.inHand?.length ?? 0) > MAXIMUM_LISTED_IDS) return { outcome: failed("bad_data", { fieldName: "inHand" }) };

    const outcome = await receiveMessages({
      call: serviceCallFor(service, requestId, tally),
      contract: parts.contract,
      entityPath: sourcePath(settings, input.from),
      heldAsideQueue: parts.approvedDataClasses.includes("general") ? settings.heldAsideQueue : undefined,
      callBudgetMilliseconds: settings.callBudgetMilliseconds,
      now: parts.now,
    }, input);
    if (!outcome.ok) return { outcome };
    const { messages, duplicates, malformed, invalidReplies } = outcome.value;
    const counts = { received: messages.length, duplicates: duplicates.length, malformed: malformed.length, invalidReplies };
    return { outcome, counts };
  }

  async function settle(requestId: string, tally: RetryTally, input: SettleInput): Promise<Ran<{ messageId: string; settlement: Settlement }>> {
    if (!isSettingsSource(input.source)) return notInSettings;
    const { messageId, settlement } = input;
    const call = serviceCallFor(service, requestId, tally);
    const settled = await settleLocked(call, sourcePath(settings, input.source), input, settlement, parts.now);
    return { outcome: settled.ok ? succeeded({ messageId, settlement }) : unknownIfTimedOut(settled) };
  }

  async function listHeldAside(requestId: string, tally: RetryTally, input: ListHeldAsideInput): Promise<Ran<HeldAsideListing>> {
    const maxItems = input.maxItems ?? DEFAULT_MAXIMUM_ITEMS;
    if (outsideRange(maxItems, DEFAULT_MAXIMUM_ITEMS)) return { outcome: failed("bad_data", { fieldName: "maxItems" }) };
    const context = { call: serviceCallFor(service, requestId, tally), contract: parts.contract, settings, now: parts.now };
    const outcome = await listHeldAsideMessages(context, maxItems);
    return { outcome, counts: outcome.ok ? { listed: outcome.value.items.length, unlisted: outcome.value.unlisted } : undefined };
  }

  async function startWorkflow(requestId: string, tally: RetryTally, input: StartWorkflowInput): Promise<Ran<WorkflowAccepted>> {
    if (!settings.enabledWorkflows.includes(input.workflowName)) {
      return { outcome: failed("forbidden", { reason: `workflow_not_enabled: ${input.workflowName}` }) };
    }
    const { outcome, omittedFieldNames } = checkOutgoing(input);
    if (!outcome.ok) return { outcome, omittedFieldNames };
    const started = await startWorkflowRun(service, requestId, tally, input.workflowName, outcome.value);
    return { outcome: unknownIfTimedOut(started), omittedFieldNames };
  }

  /** Sends no message: the mock's health route, or in a sandbox a call with no token that the service must refuse. */
  async function isReachable(requestId: string): Promise<Outcome<boolean>> {
    // Like every other call, health waits its turn under the request limit and is named by the caller's request id (NFR-002, FR-012).
    if (!(await waitForSlot(service))) return failed("throttled");
    const simulated = settings.mode === "simulated";
    const url = new URL(simulated ? "/_srih/health" : "/", settings.messagingUrl);
    try {
      const reply = await httpsAttempt({ method: "GET", url, headers: { "x-ms-client-request-id": requestId } }, transport);
      return succeeded(reply.status === (simulated ? 200 : 401));
    } catch {
      return succeeded(false);
    }
  }

  return {
    publishToQueue: (input) => operate("publishToQueue", input.requestId, (id, tally) => publish(id, tally, settings.queue, input)),
    publishToTopic: (input) => operate("publishToTopic", input.requestId, (id, tally) => publish(id, tally, settings.topic, input)),
    receive: (input) => operate("receive", input.requestId, (id, tally) => receive(id, tally, input)),
    settle: (input) => operate("settle", input.requestId, (id, tally) => settle(id, tally, input)),
    listHeldAside: (input = {}) => operate("listHeldAside", input.requestId, (id, tally) => listHeldAside(id, tally, input)),
    startWorkflow: (input) => operate("startWorkflow", input.requestId, (id, tally) => startWorkflow(id, tally, input)),
    health: (input = {}) => operate("health", input.requestId, async (id) => {
      const reachable = await isReachable(id);
      return { outcome: reachable.ok ? succeeded({ reachable: reachable.value, mode: settings.mode }) : reachable };
    }),
    // Names no service, so the breaker has nothing to protect here.
    capabilities: async () => resultOf("capabilities", randomUUID(), { outcome: succeeded<string[]>([...MESSAGING_OPERATIONS]) }, 0, 0),
  };
}
