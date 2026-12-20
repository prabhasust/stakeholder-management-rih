// CON-21, the Power Pages connector. This factory is the only place the mode is read (contracts/connector-ports.md).
// Live mode, a missing setting or a missing address gives a connector that refuses every operation and makes no call.
import { acceptTestOnlyCatalogueEntry, type CatalogueEntry } from "../shared/catalogue-entry";
import { createDataverseResilience } from "../shared/dataverse-kit";
import { createDataverseReadClient, httpsTransport, type Transport } from "../shared/dataverse-read-client";
import { selectConnectorMode } from "../shared/mode";
import type { ConnectorDiagnostic } from "../shared/request-context";
import { createFailureResult } from "../shared/result";
import type { SecretStore } from "../shared/secret-store";
import { createPortalOperations } from "./power-pages-connector";
import { PORTAL_OPERATIONS, type PortalConnector } from "./port";
import { createServiceTokenSource, type ServiceTokenSource } from "./service-token";
import { hasRequiredSettings, portalCatalogueEntry, type PortalSettings } from "./settings";

export type { PortalConnector, PortalSubmissionsPort } from "./port";

export type PortalDisabledReason = "live_refused" | "setting_missing";

export interface PortalConnectorDisabled {
  target: "CON-21";
  event: "connector_disabled";
  reason: PortalDisabledReason;
}

export interface PortalConnectorOptions {
  /** Test only: replaces the HTTPS client, so a unit test needs no mock service. */
  transport?: Transport;
  /** Test only: stands in for the catalogue's entry (DEC-F039-03). Allowed in simulated mode under NODE_ENV=test. */
  testOnlyCatalogueEntry?: CatalogueEntry;
  /** CON-21's own token, when it is not asked for from the identity mock with the credential in `secrets`. */
  tokenSource?: ServiceTokenSource;
  /** Where CON-21's client credential is read, by name, at the moment it is needed. */
  secrets?: SecretStore;
  /** Payload-free lines: one for each call, and one when the connector is disabled. */
  diagnostics?: (line: ConnectorDiagnostic | PortalConnectorDisabled) => void;
}

/** Why CON-21 must not run with these settings, or undefined when it may. */
function disabledReason(settings: PortalSettings): PortalDisabledReason | undefined {
  try {
    // F-002 refuses live mode everywhere today: nothing certifies it.
    selectConnectorMode(settings.environment, settings.mode);
  } catch {
    return "live_refused";
  }
  return hasRequiredSettings(settings) ? undefined : "setting_missing";
}

function createDisabledPortalConnector(reason: PortalDisabledReason): PortalConnector {
  const refuse = (operation: string) => () => Promise.resolve(createFailureResult({
    operation, category: "forbidden", ruleId: reason, durationMilliseconds: 0, retryCount: 0,
  }));
  return {
    circuitState: () => "closed",
    readNewSubmissions: refuse("readNewSubmissions"),
    readSubmission: refuse("readSubmission"),
    health: async () => ({ state: "unknown", mode: "disabled" }),
    capabilities: () => ({ operations: [...PORTAL_OPERATIONS], actsAs: "service" }),
  };
}

export function createPowerPagesConnector(settings: PortalSettings, options: PortalConnectorOptions = {}): PortalConnector {
  const testOnlyEntry = acceptTestOnlyCatalogueEntry(options.testOnlyCatalogueEntry, settings.mode, process.env.NODE_ENV);
  const diagnostics = options.diagnostics ?? (() => undefined);
  const reason = disabledReason(settings);
  if (reason !== undefined) {
    diagnostics({ target: "CON-21", event: "connector_disabled", reason });
    return createDisabledPortalConnector(reason);
  }
  const client = createDataverseReadClient(
    { ...settings, baseUrl: settings.baseUrl as string, caCertificatePem: settings.trustedCertificatePem },
    options.transport ?? httpsTransport({ ...settings, caCertificatePem: settings.trustedCertificatePem }),
  );
  const resilience = createDataverseResilience(settings);
  // Without a token source or a vault, the connector has no token of its own and so makes no call: `unauthorised`.
  const tokenSource = options.tokenSource ?? createServiceTokenSource(settings, options.secrets);
  return {
    circuitState: resilience.circuitState,
    ...createPortalOperations({
      settings, client, resilience, tokenSource,
      // The catalogue is read on every call, so a person's change to it is honoured on the next call.
      catalogueEntry: () => testOnlyEntry ?? portalCatalogueEntry(),
      diagnostics,
    }),
  };
}
