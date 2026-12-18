// Builds CON-22 for a test against the messaging and identity mocks of a harness, the way a hub service would in
// simulated mode. Until the catalogue records a class, a test that needs to send passes the test-only class
// (DEC-F040-06); a test of the catalogue as it stands passes `testOnlyApprovedClasses: undefined`.
import { createMessagingConnector, type MessagingConnectorOptions } from "../../connectors/azure-integration";
import type { HubEventMessage, MessagingResult } from "../../connectors/azure-integration/port";
import { LocalVaultStandIn } from "../../connectors/shared/secret-store";
import type { ConnectorDiagnostic } from "../../connectors/azure-integration/port";
import { MESSAGING_CREDENTIAL_NAME, MESSAGING_CREDENTIAL_VALUE } from "./identity-mock-harness";
import type { MessagingHarness } from "./con-22-harness";

export const tokenUrlOf = (harness: MessagingHarness) => `${harness.identity.baseUrl}/runs/${harness.identity.runId}/evo-sim/oauth2/v2.0/token`;

export type ConnectorOverrides = Partial<Omit<MessagingConnectorOptions, "variables">> & { variables?: Record<string, string> };

export function connectorOptions(harness: MessagingHarness, overrides: ConnectorOverrides = {}): MessagingConnectorOptions {
  const { variables, ...options } = overrides;
  return {
    secrets: new LocalVaultStandIn({ [MESSAGING_CREDENTIAL_NAME]: MESSAGING_CREDENTIAL_VALUE }),
    trustedCertificatePem: harness.certificatePem,
    testOnlyApprovedClasses: ["general"],
    ...options,
    variables: { CON22_SIMULATED_URL: harness.url, CON22_TOKEN_URL: tokenUrlOf(harness), ...variables },
  };
}

export const connectorFor = (harness: MessagingHarness, overrides: ConnectorOverrides = {}) =>
  createMessagingConnector(connectorOptions(harness, overrides));

/** A connector with a list of the diagnostics it wrote. */
export function connectorWithDiagnostics(harness: MessagingHarness, overrides: ConnectorOverrides = {}) {
  const diagnostics: ConnectorDiagnostic[] = [];
  return { connector: connectorFor(harness, { ...overrides, onDiagnostic: (diagnostic) => diagnostics.push(diagnostic) }), diagnostics };
}

let nextMessage = 0;
/** A hub-wide General message with its own id. */
export function hubMessage(changes: Partial<HubEventMessage> = {}): HubEventMessage {
  nextMessage += 1;
  return {
    messageId: `MSG-TEST-${nextMessage}`, eventKind: "risk_escalated", recordId: "TEST-RECORD-1",
    eventTime: "2026-12-01T00:00:00.000Z", scope: "hub-wide", sensitivity: "general", ...changes,
  };
}

/** The value of a successful result; fails the test with the category and reason otherwise. */
export function valueOf<T>(result: MessagingResult<T>): T {
  if (result.status !== "success") throw new Error(`${result.operation} failed: ${result.error.category} ${result.error.ruleId ?? ""}`);
  return result.value;
}

/** `category` or `category reason` of a failed result. */
export function failureOf(result: MessagingResult<unknown>): string {
  if (result.status !== "failure") return "success";
  return result.error.ruleId ? `${result.error.category} ${result.error.ruleId}` : result.error.category;
}
