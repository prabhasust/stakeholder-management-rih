// CON-19, the Dynamics 365 connector. This factory is the only place the mode is read (contracts/connector-ports.md).
// Live mode, a missing setting or a missing address gives a connector that refuses every operation and makes no call.
import { acceptTestOnlyCatalogueEntry, type CatalogueEntry } from "../shared/catalogue-entry";
import { createDataverseReadClient, httpsTransport, type Transport } from "../shared/dataverse-read-client";
import { createDataverseResilience } from "../shared/dataverse-kit";
import { selectConnectorMode } from "../shared/mode";
import type { ConnectorDiagnostic } from "../shared/request-context";
import { createFailureResult } from "../shared/result";
import { createDynamicsOperations } from "./dynamics-connector";
import { DYNAMICS_OPERATIONS, type DynamicsConnector } from "./port";
import { dynamicsCatalogueEntry, hasRequiredSettings, type DynamicsSettings } from "./settings";

export type { DynamicsConnector, DynamicsPort } from "./port";

export type DynamicsDisabledReason = "live_refused" | "setting_missing";

export interface DynamicsConnectorDisabled {
  target: "CON-19";
  event: "connector_disabled";
  reason: DynamicsDisabledReason;
}

export interface DynamicsConnectorOptions {
  /** Test only: replaces the HTTPS client, so a unit test needs no mock service. */
  transport?: Transport;
  /** Test only: stands in for the catalogue's entry (DEC-F039-03). Allowed in simulated mode under NODE_ENV=test. */
  testOnlyCatalogueEntry?: CatalogueEntry;
  /** Payload-free lines: one for each call, and one when the connector is disabled. */
  diagnostics?: (line: ConnectorDiagnostic | DynamicsConnectorDisabled) => void;
}

/** Why CON-19 must not run with these settings, or undefined when it may. */
function disabledReason(settings: DynamicsSettings): DynamicsDisabledReason | undefined {
  try {
    // F-002 refuses live mode everywhere today: nothing certifies it.
    selectConnectorMode(settings.environment, settings.mode);
  } catch {
    return "live_refused";
  }
  return hasRequiredSettings(settings) ? undefined : "setting_missing";
}

function createDisabledDynamicsConnector(reason: DynamicsDisabledReason): DynamicsConnector {
  const refuse = (operation: string) => () => Promise.resolve(createFailureResult({
    operation, category: "forbidden", ruleId: reason, durationMilliseconds: 0, retryCount: 0,
  }));
  return {
    circuitState: () => "closed",
    listAccounts: refuse("listAccounts"),
    readAccount: refuse("readAccount"),
    listContacts: refuse("listContacts"),
    readContact: refuse("readContact"),
    health: async () => ({ state: "unknown", mode: "disabled" }),
    capabilities: () => ({ operations: [...DYNAMICS_OPERATIONS], actsAs: "signed-in user" }),
  };
}

export function createDynamicsConnector(settings: DynamicsSettings, options: DynamicsConnectorOptions = {}): DynamicsConnector {
  const testOnlyEntry = acceptTestOnlyCatalogueEntry(options.testOnlyCatalogueEntry, settings.mode, process.env.NODE_ENV);
  const diagnostics = options.diagnostics ?? (() => undefined);
  const reason = disabledReason(settings);
  if (reason !== undefined) {
    diagnostics({ target: "CON-19", event: "connector_disabled", reason });
    return createDisabledDynamicsConnector(reason);
  }
  const client = createDataverseReadClient(
    { ...settings, baseUrl: settings.baseUrl as string, caCertificatePem: settings.trustedCertificatePem },
    options.transport ?? httpsTransport({ ...settings, caCertificatePem: settings.trustedCertificatePem }),
  );
  const resilience = createDataverseResilience(settings);
  return {
    circuitState: resilience.circuitState,
    ...createDynamicsOperations({
      settings, client, resilience,
      // The catalogue is read on every call, so a person's change to it is honoured on the next call.
      catalogueEntry: () => testOnlyEntry ?? dynamicsCatalogueEntry(),
      diagnostics,
    }),
  };
}
