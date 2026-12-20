// The two ports of the public-sources connectors: `PublicFeedsPort` (CON-15) and `ConsultationPortalPort` (CON-16),
// with the call context, the value types they return and the service credential source (FR-011, FR-013;
// contracts/public-sources-ports.md and data-model section 1).
// Both ports only read. There is no lodge, change or withdraw operation, and no operation takes a token: the
// connector acts as its own service identity and asks the `ServiceCredentialSource` on every call (FR-006, FR-009).
import type { RequestContext } from "../shared/request-context";
import type { ConnectorResult } from "../shared/result";

// ---- values the connectors return (data-model section 1) ----

export type DirectoryChangeKind = "role_change" | "move" | "departure" | "acting_start" | "acting_end" | "new_arrival";

/** One change in the staff directory. `personName`, `workEmail`, `positionTitle` and `acting` are general-personal. */
export interface DirectoryChange {
  itemId: string;
  personName: string;
  workEmail: string;
  organisationName: string;
  branch: string;
  /** Empty for a departure; it is returned as the source gives it. */
  positionTitle: string;
  acting: boolean;
  changeKind: DirectoryChangeKind;
  changedAt: string;
}

export interface PolicyItem {
  itemId: string;
  itemKind: "policy_item" | "consultation";
  title: string;
  organisationName: string;
  publishedAt: string;
  link: string;
}

/** A reference to the consultation paper. The paper itself is never fetched (P-06). */
export interface ConsultationPaperReference {
  link: string;
  title: string;
  fileType: "application/pdf";
  publishedAt: string;
}

export interface Consultation {
  itemId: string;
  title: string;
  organisationName: string;
  opensAt: string;
  closesAt: string;
  questions: string[];
  paper: ConsultationPaperReference;
}

export type SubmissionStatus = "received" | "under_review" | "closed";

export interface SubmissionReceipt {
  receiptId: string;
  lodgedAt: string;
  status: SubmissionStatus;
  consultationItemId: string;
  consultationTitle: string;
}

// ---- the read position (data-model 1.6, ADR-F037-03) ----

export type FeedName = "directory" | "policy_items";

/**
 * Where a caller has read up to. The connector never keeps it: it returns `nextPosition` after a successful read and the
 * caller hands it back. `seenAtSince` lists the items already returned whose time equals `since`.
 */
export interface ReadPosition {
  feed: FeedName;
  /** Only for the directory feed: a position of another organisation is refused. */
  organisationName?: string;
  since: string;
  seenAtSince: string[];
}

/** What a read left out and why (FR-015, FR-016). `position` is the index in the reply's `items`. */
export interface ReadReport {
  duplicates: Array<{ itemId: string; position: number }>;
  rejected: Array<{ position: number; reason: "bad_data" }>;
  requestIdentifier: string;
}

export interface FeedPage<T> {
  items: T[];
  nextPosition: ReadPosition;
  hasMore: boolean;
  report: ReadReport;
}

/** The open consultations are a snapshot: no position. */
export interface OpenConsultations {
  items: Consultation[];
  report: ReadReport;
}

// ---- call context, credential and health ----

/** What every read says about itself. */
export interface PublicSourceCallContext {
  /** Must be on the connector's approved source list (FR-008). */
  sourceId: string;
  /** Created when absent. Its identifier must be a UUID v4: it goes in `x-request-id` (FR-018). */
  requestContext?: RequestContext;
  /** Anything a caller adds. It is dropped before sending and its names are logged (FR-010). */
  extraFields?: Record<string, unknown>;
}

/** Gives the connector its own service credential, asked on every call. It is never logged or passed as a parameter. */
export interface ServiceCredentialSource {
  getCredential(): Promise<string>;
}

export type ConnectorHealthStatus = "ready" | "breaker_open" | "disabled";

export interface ConnectorHealth {
  status: ConnectorHealthStatus;
  /** The mode the connector was made with, as given (it can be a mode that is refused). */
  mode: string;
  sourceIds: string[];
}

// ---- the ports ----

/** CON-15: directory changes, policy items and open consultations. Read only. */
export interface PublicFeedsPort {
  /** A position with nothing seen yet. `bad_data` for a time in the future or a directory feed with no organisation; no call is made. */
  startPosition(feed: FeedName, since: string, organisationName?: string): ConnectorResult<ReadPosition>;
  readDirectoryChanges(context: PublicSourceCallContext, position: ReadPosition): Promise<ConnectorResult<FeedPage<DirectoryChange>>>;
  readPolicyItems(context: PublicSourceCallContext, position: ReadPosition): Promise<ConnectorResult<FeedPage<PolicyItem>>>;
  readOpenConsultations(context: PublicSourceCallContext): Promise<ConnectorResult<OpenConsultations>>;
  health(): ConnectorHealth;
  capabilities(): readonly string[];
}

/** CON-16: the receipt of a submission. Read only: the hub never lodges (FR-006). */
export interface ConsultationPortalPort {
  readSubmissionReceipt(context: PublicSourceCallContext, receiptId: string): Promise<ConnectorResult<SubmissionReceipt>>;
  health(): ConnectorHealth;
  capabilities(): readonly string[];
}
