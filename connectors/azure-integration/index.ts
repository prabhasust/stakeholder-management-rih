// The factory of CON-22, the Azure integration services connector (F-040 FR-001, FR-010; SIM-CON-01). This is the
// only place the mode is read: the same connector code serves the mock and a person's sandbox, and only settings
// differ. Live is refused. Start with port.ts to see what a caller can do.
import type { SecretStore } from "../shared/secret-store";
import { createRequestRateLimiter } from "../shared/types";
import { loadMessagingContract } from "./mapping";
import { buildMessagingConnector } from "./messaging-connector";
import type { ConnectorDiagnostic, MessagingPort } from "./port";
import { readMessagingSettings, SYS020_APPROVED_DATA_CLASSES, type MessagingVariables } from "./settings";

export interface MessagingConnectorOptions {
  variables: MessagingVariables;
  /** Tests in simulated mode only (DEC-F040-06): classes to treat as approved while the catalogue records none. */
  testOnlyApprovedClasses?: readonly string[];
  /** Sandbox: the host's managed identity, one token per audience (DEC-F040-14). */
  tokenSource?: (audience: string) => Promise<string>;
  /** Simulated: where CON-22's client credential is read from, by name. */
  secrets?: SecretStore;
  /** Simulated: the mock's certificate. */
  trustedCertificatePem?: string;
  contractPath?: string;
  onDiagnostic?: (diagnostic: ConnectorDiagnostic) => void;
  now?: () => number;
  wait?: (milliseconds: number) => Promise<void>;
}

export function createMessagingConnector(options: MessagingConnectorOptions): MessagingPort {
  const settings = readMessagingSettings(options.variables, {
    hasTokenSource: options.tokenSource !== undefined,
    hasTestOnlyClasses: options.testOnlyApprovedClasses !== undefined,
  });
  return buildMessagingConnector({
    settings,
    contract: loadMessagingContract(options.contractPath),
    approvedDataClasses: options.testOnlyApprovedClasses ?? SYS020_APPROVED_DATA_CLASSES,
    limiter: createRequestRateLimiter({ requests: settings.requestsPerSecond, unit: "second" }),
    secrets: options.secrets,
    tokenSource: options.tokenSource,
    trustedCertificatePem: options.trustedCertificatePem,
    onDiagnostic: options.onDiagnostic ?? (() => {}),
    now: options.now ?? Date.now,
    wait: options.wait ?? ((milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds))),
  });
}

/** The entry for a hosted service: its settings come from the environment, and the test-only classes never do. */
export function createMessagingConnectorFromEnvironment(
  environment: MessagingVariables,
  hostOptions: Omit<MessagingConnectorOptions, "variables" | "testOnlyApprovedClasses"> = {},
): MessagingPort {
  const { testOnlyApprovedClasses: _neverFromAHost, ...options } = hostOptions as Partial<MessagingConnectorOptions>;
  return createMessagingConnector({ ...options, variables: environment });
}
