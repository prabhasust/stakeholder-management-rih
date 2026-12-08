// CON-23's port (contracts/saas-ports.md, `SaasProductPort` 1.0.0). There is no delete and no other write.
// `gate` is not an operation: it is the filter the send domain asks before it holds anything.
import type { OutboundGate, SaasSender } from "../../packages/saas-domain/ports";

export const SAAS_OPERATIONS = ["sendRecord", "readChangedRecords", "health", "capabilities"] as const;

export interface SaasProductPort extends SaasSender {
  capabilities(): readonly string[];
}

export type SaasProductConnector = SaasProductPort & { gate: OutboundGate };
