// What the backend is given for the SaaS routes (data-model §7). The caller builds the connector for the profile's
// mode, so the backend imports none. Without these services every SaaS route answers 503 (fail closed).
import type {
  OutboundGate, SaasSender, SaasSendRequestStore, SourceRecordReader,
} from "../../../../packages/saas-domain/ports";

export interface SaasBackendServices {
  gate: OutboundGate;
  product: SaasSender;
  sources: SourceRecordReader;
  requests: SaasSendRequestStore;
}
