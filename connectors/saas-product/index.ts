// CON-23, the SaaS product connector. This factory is the only place the mode is read (contracts/saas-ports.md).
import { selectConnectorMode } from "../shared/mode";
import type { ConnectorDiagnostic } from "../shared/request-context";
import type { SecretStore } from "../shared/secret-store";
import type { RequestingUser } from "../../packages/saas-domain/ports";
import { createDisabledSaasConnector } from "./disabled-connector";
import { createOutboundGate, type FieldDropped } from "./outbound-filter";
import type { SaasProductConnector } from "./port";
import { createSaasResilience } from "./resilience";
import { createSaasOperations } from "./saas-product-connector";
import { catalogueDataClasses, hasRequiredSettings, type SaasSettings } from "./settings";
import { NO_TELEMETRY, type SaasTelemetry } from "./telemetry";

export type { SaasHealth, SaasProductConnector, SaasProductPort } from "./port";

export type SaasDisabledReason = "live_refused" | "location_not_approved" | "setting_missing";

export interface SaasConnectorDisabled {
  target: "CON-23";
  event: "connector_disabled";
  reason: SaasDisabledReason;
}

export interface SaasConnectorOptions {
  /** Test only: stands in for the catalogue's approved list, which is empty. Read on every check (DEC-F041-03). */
  testOnlyApprovedDataClasses?: () => readonly string[];
  /** Test only: stands in for the recorded processing location. Read on every check. */
  testOnlyProcessingLocation?: () => string | undefined;
  /** The access setting `access.ringFencedScopes`. Without it every source counts as ring-fenced. */
  ringFencedScopes?: (readAs?: RequestingUser) => Promise<readonly string[] | undefined>;
  /** Payload-free lines: one for each call, one for each field the filter dropped, one when disabled. */
  diagnostics?: (line: FieldDropped | ConnectorDiagnostic | SaasConnectorDisabled) => void;
  /** One span and three metrics for each call. */
  telemetry?: SaasTelemetry;
}

/** A test-only value outside a simulated test run is a programming error, so it throws. */
function assertTestOnlyOptionsAllowed(settings: SaasSettings, options: SaasConnectorOptions): void {
  const hasTestOnlyValue = options.testOnlyApprovedDataClasses !== undefined || options.testOnlyProcessingLocation !== undefined;
  if (hasTestOnlyValue && (settings.mode !== "simulated" || process.env.NODE_ENV !== "test")) {
    throw new Error("The test-only approved list and location are allowed only in simulated mode under test.");
  }
}

/** Why CON-23 must not run with these settings, or undefined when it may. */
function disabledReason(settings: SaasSettings): SaasDisabledReason | undefined {
  try {
    // F-002 refuses live mode everywhere today: nothing certifies it (D11).
    selectConnectorMode(settings.environment, settings.mode);
  } catch {
    return "live_refused";
  }
  // Outside the mock, an unproved location stops every call, reads too (FR-011).
  if (settings.mode !== "simulated" && settings.processingLocation !== "Australia") return "location_not_approved";
  return hasRequiredSettings(settings) ? undefined : "setting_missing";
}

export function createSaasProductConnector(
  settings: SaasSettings,
  secrets: SecretStore,
  options: SaasConnectorOptions = {},
): SaasProductConnector {
  assertTestOnlyOptionsAllowed(settings, options);
  const diagnostics = options.diagnostics ?? (() => undefined);
  const reason = disabledReason(settings);
  if (reason !== undefined) {
    diagnostics({ target: "CON-23", event: "connector_disabled", reason });
    return createDisabledSaasConnector(settings.processingLocation);
  }
  const gate = createOutboundGate({
    approvedDataClasses: options.testOnlyApprovedDataClasses ?? (() => catalogueDataClasses()),
    processingLocation: options.testOnlyProcessingLocation ?? (() => settings.processingLocation),
    ringFencedScopes: options.ringFencedScopes ?? (async () => undefined),
    diagnostics,
  });
  const resilience = createSaasResilience(settings);
  const telemetry = options.telemetry ?? NO_TELEMETRY;
  return {
    gate,
    circuitState: resilience.circuitState,
    ...createSaasOperations({ settings, secrets, gate, resilience, diagnostics, telemetry }),
  };
}
