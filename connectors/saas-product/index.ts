// CON-23, the SaaS product connector. This factory is the only place the mode is read (contracts/saas-ports.md).
import type { ConnectorDiagnostic } from "../shared/request-context";
import type { SecretStore } from "../shared/secret-store";
import { createOutboundGate, type FieldDropped } from "./outbound-filter";
import type { SaasProductConnector } from "./port";
import { createSaasOperations } from "./saas-product-connector";
import { catalogueDataClasses, type SaasSettings } from "./settings";

export type { SaasProductConnector, SaasProductPort } from "./port";

export interface SaasConnectorOptions {
  /** Test only: stands in for the catalogue's approved list, which is empty. Read on every check (DEC-F041-03). */
  testOnlyApprovedDataClasses?: () => readonly string[];
  /** Test only: stands in for the recorded processing location. Read on every check. */
  testOnlyProcessingLocation?: () => string | undefined;
  /** The access setting `access.ringFencedScopes`. Without it every source counts as ring-fenced. */
  ringFencedScopes?: () => Promise<readonly string[] | undefined>;
  /** Payload-free lines: one for each call, and one for each field the filter dropped. */
  diagnostics?: (line: FieldDropped | ConnectorDiagnostic) => void;
}

/** A test-only value outside a simulated test run is a programming error, so it throws. */
function assertTestOnlyOptionsAllowed(settings: SaasSettings, options: SaasConnectorOptions): void {
  const hasTestOnlyValue = options.testOnlyApprovedDataClasses !== undefined || options.testOnlyProcessingLocation !== undefined;
  if (hasTestOnlyValue && (settings.mode !== "simulated" || process.env.NODE_ENV !== "test")) {
    throw new Error("The test-only approved list and location are allowed only in simulated mode under test.");
  }
}

export function createSaasProductConnector(
  settings: SaasSettings,
  secrets: SecretStore,
  options: SaasConnectorOptions = {},
): SaasProductConnector {
  assertTestOnlyOptionsAllowed(settings, options);
  const gate = createOutboundGate({
    approvedDataClasses: options.testOnlyApprovedDataClasses ?? (() => catalogueDataClasses()),
    processingLocation: options.testOnlyProcessingLocation ?? (() => settings.processingLocation),
    ringFencedScopes: options.ringFencedScopes ?? (async () => undefined),
    diagnostics: options.diagnostics ?? (() => undefined),
  });
  return { gate, ...createSaasOperations({ settings, secrets, gate, diagnostics: options.diagnostics ?? (() => undefined) }) };
}
