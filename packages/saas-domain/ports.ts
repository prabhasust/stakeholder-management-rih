// What the SaaS domain functions need from outside (F-041 contracts/saas-ports.md). Stores and readers are adapters;
// the outbound gate and the sender are implemented by CON-23. The domain imports no connector.
import type { RequestContext } from "../../connectors/shared/request-context";
import type { ConnectorResult } from "../../connectors/shared/result";
import type { ConnectorMode } from "../../connectors/shared/types";
import type {
  AcceptedDelivery, DataClass, FilteredFields, OutboundRecord, SaasRecord, SendRequest, WebhookOutcome,
} from "./types";

export interface SaasSendRequestStore {
  put(request: SendRequest): Promise<void>;
  get(sendRequestId: string): Promise<SendRequest | undefined>;
  /** Requests in state `pending` only. */
  listPending(): Promise<SendRequest[]>;
}

export interface SaasWebhookInbox {
  /** Keyed by event id, so a delivery sent twice has one effect (FR-007). */
  putOnce(delivery: AcceptedDelivery): Promise<"stored" | "already_stored">;
  /** Deliveries with no outcome, in the order received. */
  listUnprocessed(): Promise<AcceptedDelivery[]>;
  /** The number ever stored. */
  count(): Promise<number>;
}

export interface SaasWebhookOutcomeStore {
  record(outcome: WebhookOutcome): Promise<"recorded" | "already_recorded">;
  has(eventId: string): Promise<boolean>;
  /** The `processed` outcome with the latest change time; other results never supersede anything. */
  latestFor(recordId: string): Promise<WebhookOutcome | undefined>;
  count(): Promise<number>;
}

export interface SourceRecordReader {
  /** The record as that user may see it now. Missing and not visible give the same answer. */
  read(caller: { userId: string }, itemRef: string): Promise<OutboundRecord | "not_found">;
}

/** The named user who asked for a send. The current access settings are read as that user. */
export interface RequestingUser {
  userId: string;
}

export type TargetCheck ="ok" | "location_not_approved" | "no_class_approved";

export type FilterOutcome =
  | { status: "filtered"; keptFields: FilteredFields; effectiveClasses: Record<string, DataClass> }
  | { status: "refused"; refusalDetail: "no_field_passes" };

/** A record on its way out. A delivery gives only the held fields, so the title or date may be absent. */
export type SendableRecord = Omit<OutboundRecord, "title" | "date"> & Partial<Pick<OutboundRecord, "title" | "date">>;

export interface OutboundGate {
  checkTarget(): TargetCheck;
  filter(record: SendableRecord, requestedBy?: RequestingUser): Promise<FilterOutcome>;
}

/** SYS-017 acts as the hub's service: there is no user token to pass (FR-002). */
export interface SaasCallContext {
  requestContext: RequestContext;
  actingAs: "service";
}

export interface SaasSendReceipt {
  productId: string;
  /** True when the product had already seen this idempotency key. */
  repeated: boolean;
}

export interface SaasHealth {
  /** `unknown` when it could not be told; it is never shown as `available`. */
  state: "available" | "unavailable" | "unknown";
  mode: ConnectorMode | "disabled";
  /** Both functions unless the state is `available` (FR-014). */
  affectedFunctions: string[];
}

export interface SaasHealthCheck {
  /** Never fails. */
  health(context: SaasCallContext): Promise<SaasHealth>;
}

export interface SaasSender {
  sendRecord(context: SaasCallContext, input: { sendRequestId: string; requestedBy?: RequestingUser; record: SendableRecord }): Promise<ConnectorResult<SaasSendReceipt>>;
  readChangedRecords(context: SaasCallContext, input: { changedSince: string }): Promise<ConnectorResult<SaasRecord[]>>;
}
