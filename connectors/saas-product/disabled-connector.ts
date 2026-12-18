// The connector the factory gives when CON-23 must not run (contracts/saas-ports.md "Factory"; FR-011, FR-015). It has
// no address, key or client, so it cannot make a call. Giving it instead of throwing keeps the rest of the hub up.
import { createFailureResult } from "../shared/result";
import type { OutboundGate } from "../../packages/saas-domain/ports";
import { createOutboundGate } from "./outbound-filter";
import { AFFECTED_FUNCTIONS, SAAS_OPERATIONS, type SaasProductConnector } from "./port";

function refuse(operation: string) {
  return Promise.resolve(createFailureResult({
    operation, category: "not_allowed", ruleId: "connector_disabled", durationMilliseconds: 0, retryCount: 0,
  }));
}

export function createDisabledSaasConnector(processingLocation: string | undefined): SaasProductConnector {
  // No class is approved for a disabled connector, so the gate refuses everything and nothing is held for later.
  const gate: OutboundGate = createOutboundGate({
    approvedDataClasses: () => [],
    processingLocation: () => processingLocation,
    ringFencedScopes: async () => undefined,
    diagnostics: () => undefined,
  });
  return {
    gate,
    circuitState: () => "closed",
    sendRecord: () => refuse("sendRecord"),
    readChangedRecords: () => refuse("readChangedRecords"),
    health: async () => ({ state: "unknown", mode: "disabled", affectedFunctions: [...AFFECTED_FUNCTIONS] }),
    capabilities: () => [...SAAS_OPERATIONS],
  };
}
