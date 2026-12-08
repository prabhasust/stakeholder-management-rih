// The SaaS product records, send requests and webhook deliveries, in hub terms (F-041 data-model §1, §2, §4, §5).
// The connector, the backend-for-frontend and the background service all use these; this module imports none of them.

/** The eight data classes of the data classification standard. */
export type DataClass =
  | "public" | "general" | "general-personal" | "opinion" | "sensitive" | "restricted" | "security" | "prohibited";

/** Lowest first. A field's class only ever moves up this list (data-model §3). */
export const CLASS_RAISE_ORDER: readonly DataClass[] = [
  "public", "general", "general-personal", "sensitive", "security", "opinion", "restricted", "prohibited",
];

export type SourceSensitivity = "general" | "sensitive" | "restricted";

/** A record read back from the SaaS product. Every text field is data only, never an instruction (FR-004). */
export interface SaasRecord {
  productId: string;
  title: string;
  date: string;
  linkedStakeholderRef: string;
  changedAt: string;
}

export interface CustomField {
  name: string;
  value: string;
}

/** What a send carries into the connector, before the outbound filter has run. */
export interface OutboundRecord {
  title: string;
  date: string;
  linkedStakeholderRef?: string;
  customFields?: CustomField[];
  /** Raises a field's class; it never lowers it. Keyed by hub field name or custom field name. */
  fieldClasses?: Record<string, DataClass>;
  source: { itemRef: string; scope: string; sensitivity: SourceSensitivity; dataClass: DataClass };
}

/** Only the fields that passed the filter. There is no linked stakeholder here: it is never sent (OI-01). */
export interface FilteredFields {
  title?: string;
  date?: string;
  customFields?: CustomField[];
}

export type SendRequestState = "refused" | "pending" | "delivered" | "not_sent" | "held_aside" | "discarded";

/** Why a send is refused when it is asked for. */
export type RequestRefusalDetail = "no_class_approved" | "location_not_approved" | "no_field_passes";

/** `source_missing` and `source_changed` arise only at delivery. */
export type SendRefusalDetail = RequestRefusalDetail | "source_missing" | "source_changed";

/** The classification at request time, compared again at delivery. Only `itemRef` when refused before the read. */
export interface SendSource {
  itemRef: string;
  scope?: string;
  sensitivity?: SourceSensitivity;
  dataClass?: DataClass;
  fieldClasses?: Record<string, DataClass>;
}

export interface SendRequest {
  sendRequestId: string;
  requestedBy: { userId: string };
  requestIdentifier: string;
  requestedAt: string;
  filteredFields: FilteredFields;
  /** The highest class among the held fields, which the background work item carries (data-model §4.4). */
  heldDataClass?: DataClass;
  source: SendSource;
  state: SendRequestState;
  refusalDetail?: SendRefusalDetail;
  productId?: string;
}

/** The body of one inbound webhook delivery. */
export interface WebhookDelivery {
  eventId: string;
  recordId: string;
  changedAt: string;
  eventType: "record.changed";
}

export interface AcceptedDelivery {
  eventId: string;
  recordId: string;
  changedAt: string;
  receivedAt: string;
  requestIdentifier: string;
}

/** Spelled as the specification spells them, including the space in `not found`. */
export type WebhookOutcomeResult = "processed" | "not found" | "rejected" | "superseded";

/** Identifiers, a time and a result: never record content (FR-008). */
export interface WebhookOutcome {
  eventId: string;
  recordId: string;
  changedAt: string;
  result: WebhookOutcomeResult;
  recordedAt: string;
}
