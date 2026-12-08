// CON-22's operations (F-040 FR-001, FR-006, FR-012). Each one gives a MessagingResult with the request id and writes
// one payload-free diagnostic. The connector keeps no message and no list of ids between calls (CF-04).
import { randomUUID } from "node:crypto";
import { createFailureResult, createSuccessResult } from "../shared/result";
import type { SecretStore } from "../shared/secret-store";
import type { TargetRateLimiter } from "../shared/types";
import { toBrokerProperties, toMessageBody, type MessagingContract } from "./mapping";
import { checkOutgoingMessage } from "./outgoing-checks";
import { failed, succeeded, type Outcome } from "./outcome";
import {
  MESSAGING_OPERATIONS,
  type ConnectorDiagnostic,
  type MessagingPort,
  type MessagingResult,
  type PublishAccepted,
  type PublishInput,
  type ReceiveInput,
  type ReceiveOutcome,
  type ReceiveSource,
  type SettleInput,
  type Settlement,
} from "./port";
import { receiveMessages, settleLocked } from "./receive";
import { httpsAttempt, sourcePath, type TransportSettings } from "./service-bus-client";
import { createServiceTokens } from "./service-token";
import type { MessagingSettings } from "./settings";
import { serviceCallFor, type VendorCallParts } from "./vendor-call";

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
}

/** What an operation produced, with what only the diagnostic needs. */
interface Ran<T> {
  outcome: Outcome<T>;
  omittedFieldNames?: string[];
}

/** A change that got no reply may or may not have happened: the caller is told so and nothing is claimed (FR-005). */
const unknownIfTimedOut = <T>(outcome: Outcome<T>): Outcome<T> =>
  !outcome.ok && outcome.category === "timeout" ? { ...outcome, reason: "outcome_unknown" } : outcome;

export function buildMessagingConnector(parts: ConnectorParts): MessagingPort {
  const { settings } = parts;
  const transport: TransportSettings = {
    minimumTls: settings.minimumTls,
    trustedCertificatePem: parts.trustedCertificatePem,
    attemptTimeoutMilliseconds: settings.attemptTimeoutMilliseconds,
  };

  const service: VendorCallParts = {
    messagingUrl: settings.messagingUrl,
    tokens: createServiceTokens({ settings, secrets: parts.secrets, tokenSource: parts.tokenSource, transport, now: parts.now }),
    transport,
  };

  /** Runs one operation and turns its outcome into the port's result and one diagnostic. */
  async function operate<T>(
    operation: string, requestId: string = randomUUID(), run: (requestId: string) => Promise<Ran<T>>,
  ): Promise<MessagingResult<T>> {
    const startedAt = parts.now();
    const { outcome, omittedFieldNames = [] } = await run(requestId);
    const durationMilliseconds = parts.now() - startedAt;
    parts.onDiagnostic({
      target: "SYS-020", operation, requestId, durationMilliseconds, retryCount: 0, omittedFieldNames,
      outcome: outcome.ok ? "success" : outcome.category,
      reason: outcome.ok ? undefined : outcome.reason,
    });
    if (outcome.ok) return { ...createSuccessResult({ operation, value: outcome.value, durationMilliseconds }), requestId };
    const { category, reason, fieldName, retryAfterMilliseconds } = outcome;
    const failure = createFailureResult({
      operation, category, ruleId: reason, fieldName, retryAfterMilliseconds, durationMilliseconds, retryCount: 0,
      omittedFieldNames: omittedFieldNames.length > 0 ? omittedFieldNames : undefined,
    });
    return { ...failure, requestId };
  }

  const checkOutgoing = (input: PublishInput) => checkOutgoingMessage(
    { contract: parts.contract, approvedDataClasses: parts.approvedDataClasses, maximumMessageBytes: settings.maximumMessageBytes },
    input.message,
  );

  async function publish(requestId: string, entity: string, input: PublishInput): Promise<Ran<PublishAccepted>> {
    const { outcome, omittedFieldNames } = checkOutgoing(input);
    if (!outcome.ok) return { outcome, omittedFieldNames };
    const message = outcome.value;
    const sent = await serviceCallFor(service, requestId)({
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

  async function receive(requestId: string, input: ReceiveInput): Promise<Ran<ReceiveOutcome>> {
    if (!isSettingsSource(input.from)) return notInSettings;
    const context = { call: serviceCallFor(service, requestId), contract: parts.contract, entityPath: sourcePath(settings, input.from) };
    return { outcome: await receiveMessages(context, input) };
  }

  async function settle(requestId: string, input: SettleInput): Promise<Ran<{ messageId: string; settlement: Settlement }>> {
    if (!isSettingsSource(input.source)) return notInSettings;
    const { messageId, settlement } = input;
    const settled = await settleLocked(serviceCallFor(service, requestId), sourcePath(settings, input.source), input, settlement);
    return { outcome: settled.ok ? succeeded({ messageId, settlement }) : unknownIfTimedOut(settled) };
  }

  return {
    publishToQueue: (input) => operate("publishToQueue", input.requestId, (requestId) => publish(requestId, settings.queue, input)),
    publishToTopic: (input) => operate("publishToTopic", input.requestId, (requestId) => publish(requestId, settings.topic, input)),
    receive: (input) => operate("receive", input.requestId, (requestId) => receive(requestId, input)),
    settle: (input) => operate("settle", input.requestId, (requestId) => settle(requestId, input)),
    listHeldAside: (input = {}) => operate("listHeldAside", input.requestId, async () => ({ outcome: failed("unavailable") })),
    startWorkflow: (input) => operate("startWorkflow", input.requestId, async () => {
      if (!settings.enabledWorkflows.includes(input.workflowName)) {
        return { outcome: failed("forbidden", { reason: `workflow_not_enabled: ${input.workflowName}` }) };
      }
      const { outcome, omittedFieldNames } = checkOutgoing(input);
      return { outcome: outcome.ok ? failed("unavailable") : outcome, omittedFieldNames };
    }),
    health: (input = {}) => operate("health", input.requestId, async () => ({
      outcome: succeeded({ reachable: await isReachable(), mode: settings.mode }),
    })),
    capabilities: () => operate("capabilities", undefined, async () => ({ outcome: succeeded<string[]>([...MESSAGING_OPERATIONS]) })),
  };

  /** Sends no message: the mock's health route, or in a sandbox a call with no token that the service must refuse. */
  async function isReachable(): Promise<boolean> {
    const simulated = settings.mode === "simulated";
    const url = new URL(simulated ? "/_srih/health" : "/", settings.messagingUrl);
    try {
      const reply = await httpsAttempt({ method: "GET", url }, transport);
      return reply.status === (simulated ? 200 : 401);
    } catch {
      return false;
    }
  }
}
