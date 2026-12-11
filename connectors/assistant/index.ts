// CON-11, the assistant connector: the factory (contracts/assistant-port.md; connector specification §8; CF-19).
// This is the only place the connector mode is read. Everything else is the same code in simulated and sandbox mode;
// only the address, the reachability check and the extra headers differ. Live mode is refused, and sandbox is
// refused until a person has recorded its four conditions (settings.ts).
import { AssistantConnector, type AssistantDiagnostic } from "./assistant-connector";
import { createConversationClient, type ConversationClient } from "./conversation-client";
import { loadVendorContract } from "./mapping";
import { readAssistantSettings, type AssistantVariables } from "./settings";

export { AssistantConnector } from "./assistant-connector";
export type { AssistantDiagnostic } from "./assistant-connector";
export type { AssistantPort, CaptureProposalReply, CaptureProposalRequest, CaptureProposalValue } from "./port";

/** The mock's own run-credential header (contract parameter MockRunCredential). */
const MOCK_RUN_HEADER = "x-srih-mock-run";

export interface AssistantConnectorOptions {
  /** The CON11_* variables; any other variable is ignored. */
  variables: AssistantVariables;
  /** The loopback certificate of the assistant mock (simulated mode). */
  trustedCertificatePem?: string;
  /** One payload-free diagnostic per call. */
  onDiagnostic?: (diagnostic: AssistantDiagnostic) => void;
  /** Test seam: a stub in place of the HTTPS client. */
  conversationClient?: ConversationClient;
  /**
   * Test seam (T030, T-FLT-05): the clock the breaker and the request limiter read, so a test can pass the breaker's
   * 30,000 ms open period without waiting. Default `Date.now`; product code never sets it.
   */
  clock?: () => number;
}

/** Builds the connector for the mode, or throws AssistantSettingsError naming what is wrong. */
export function createAssistantConnector(options: AssistantConnectorOptions): AssistantConnector {
  const settings = readAssistantSettings(options.variables);
  // The mock's run credential is sent only in simulated mode; in sandbox the map is empty (settings.ts also refuses
  // sandbox with the credential set).
  const extraHeaders: Record<string, string> = settings.mode === "simulated" && settings.mockRunCredential ? { [MOCK_RUN_HEADER]: settings.mockRunCredential } : {};
  const client = options.conversationClient ?? createConversationClient({
    baseUrl: settings.baseUrl,
    agentSchemaName: settings.agentSchemaName,
    attemptTimeoutMilliseconds: settings.attemptTimeoutMilliseconds,
    minTlsVersion: settings.minTlsVersion,
    trustedCertificatePem: settings.mode === "simulated" ? options.trustedCertificatePem : undefined,
    extraHeaders,
  });
  // Simulated: the mock's health address. Sandbox: an unauthenticated start, which the real service answers 401
  // [Confirm] (connector specification §3); no question is sent either way.
  const healthCheck = settings.mode === "simulated"
    ? { method: "GET" as const, path: "/_srih/health", healthyStatus: 200 }
    : { method: "POST" as const, path: `/copilotstudio/dataverse-backed/authenticated/bots/${encodeURIComponent(settings.agentSchemaName)}/conversations`, healthyStatus: 401 };
  return new AssistantConnector({
    settings, contract: loadVendorContract(), client, extraHeaderNames: Object.keys(extraHeaders), healthCheck, onDiagnostic: options.onDiagnostic,
    now: options.clock,
  });
}
