// CON-23's port (contracts/saas-ports.md, `SaasProductPort` 1.0.0). There is no delete and no other write.
// `gate` is not an operation: it is the filter the send domain asks before it holds anything.
import type { OutboundGate, SaasHealthCheck, SaasSender } from "../../packages/saas-domain/ports";

export type { SaasHealth } from "../../packages/saas-domain/ports";

export const SAAS_OPERATIONS = ["sendRecord", "readChangedRecords", "health", "capabilities"] as const;

/** What stops working when the product is not known to be available (FR-014). */
export const AFFECTED_FUNCTIONS = ["send to the SaaS product", "read from the SaaS product"] as const;

export interface SaasProductPort extends SaasSender, SaasHealthCheck {
  capabilities(): readonly string[];
}

export type SaasProductConnector = SaasProductPort & {
  gate: OutboundGate;
  /** `open` while the product is being left alone; the job runner then keeps its items waiting. */
  circuitState(): "open" | "closed";
};
