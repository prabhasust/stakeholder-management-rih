// The document store port, CON-05: the interface hub code calls (contracts/document-store-port.md, version 1.1.0).
// Types are data-model §1. There is no delete for a caller: labels go through CON-12 (D1, D2). Since 1.1.0 (F-024
// CR-F024-03) a store may carry a retention label name, and `relabelDocument` applies the labels again to a stored file.
// Every operation returns a ConnectorResult and never throws for an expected failure.
// The held-move names (IncompleteMove, MoveJournalEntry) are data-model §1's working names: F-006's plan, which decides
// them (DEC-F006-21), is not on the base branch (T002, implementation-notes.md §1).
import type { DocumentRef } from "../../packages/security-domain/src/ports/audit-labels-port";
import type { RequestContext } from "../shared/request-context";
import type { ConnectorError, ConnectorResult } from "../shared/result";
import type { ConnectorIdentity } from "../shared/types";

export type { DocumentRef } from "../../packages/security-domain/src/ports/audit-labels-port";

export const DOCUMENT_STORE_PORT_VERSION = "1.1.0";

/** The operations `capabilities()` lists: exactly these, never a delete (T-OPS-01). `relabelDocument` is F-024's (CR-F024-03 B). */
export const DOCUMENT_STORE_OPERATIONS = [
  "listFolders", "listDocuments", "readDocumentDetails", "downloadDocument",
  "storeDocument", "moveDocument", "previewAudience", "setUpScopeFolders", "relabelDocument",
] as const;
export type DocumentStoreOperation = typeof DOCUMENT_STORE_OPERATIONS[number];

/** `restricted` is the code name of Ministerial – restricted, as F-005 uses it. */
export type SensitivityLevel = "general" | "sensitive" | "restricted";

/** Who is calling, for every operation (port contract, "Caller context"). */
export interface DocumentCallContext {
  /** `signed-in` for every operation except `setUpScopeFolders`, which needs `service`. Any other pairing is `forbidden`. */
  identity: ConnectorIdentity;
  /** The signed-in user's delegated token. Sent to SharePoint and CON-12; never logged, never kept. */
  userToken: string;
  /**
   * The groups the user's validated sign-in names (the token's `groups` claim), read by the gateway. The remove check
   * (DS-10) compares them with the groups that hold `write` or `owner` on the old folder. [Confirm] DEC-F007-11.
   */
  userGroups: readonly string[];
  /** The web app's request identifier, sent as `client-request-id` and to CON-12 unchanged (FR-017). */
  requestContext: RequestContext;
}

/** The service's own call context, for folder set-up only (ADR-003). */
export interface ServiceCallContext {
  identity: ConnectorIdentity;
  requestContext: RequestContext;
}

/** One folder: one per library per sensitivity level (FR-003). */
export interface FolderRef {
  scope: string;
  sensitivity: SensitivityLevel;
  driveId: string;
  folderItemId: string;
}

export type LabelCheck = "matches" | "does_not_match" | "unknown";

/** What the hub keeps about a document, plus the label check (FR-007). */
export interface DocumentPointer {
  ref: DocumentRef;
  title: string;
  webUrl: string;
  /** On a store, the request's value; on reads `null`, because SharePoint holds no such field here (DEC-F007-16). */
  documentType: string | null;
  documentDate: string;
  folder: FolderRef;
  sensitivityLabelId: string | null;
  labelCheck: LabelCheck;
  /** Set only when `labelCheck` is `unknown`: the category of the CON-12 failure, never hidden. */
  labelFailure?: ConnectorError["category"];
}

export interface DocumentContent {
  bytes: Buffer;
  contentType: string;
  fileName: string;
}

export interface StoreOutcome {
  outcome: "stored" | "stored_label_not_applied";
  pointer: DocumentPointer;
  labelFailure?: ConnectorError["category"];
}

/** What `relabelDocument` answers. A label that CON-12 refused is reported with its category, never hidden (FR-035). */
export interface RelabelOutcome {
  outcome: "labelled" | "label_not_applied";
  labelFailure?: ConnectorError["category"];
}

export type MoveKind ="within_library" | "across_scopes";

export interface MoveOutcome {
  /** `moved_label_not_applied` only for `within_library` (G2 note 2). */
  outcome: "moved" | "moved_label_not_applied";
  moveKind: MoveKind;
  pointer: DocumentPointer;
  labelFailure?: ConnectorError["category"];
}

export type MoveStep = "copy" | "apply_label" | "remove_old_item" | "promote";

/** The move's own record of the steps the target confirmed. No content, name or label; kept by the caller, not the connector. */
export interface MoveJournalEntry {
  hubDocumentId: string;
  from: DocumentRef;
  targetFolder: FolderRef;
  stepsCompleted: MoveStep[];
}

/** Carried in the failure of a cross-scope move that did not complete, so F-006 can hold it and send the request again. */
export interface IncompleteMove {
  hubDocumentId: string;
  from: DocumentRef;
  targetFolder: FolderRef;
  failedStep: MoveStep;
  /** `held_unreachable` once the old item is removed: the staged copy is the one item and no route returns it. */
  holdState: "old_item_reachable" | "held_unreachable";
  journal: MoveJournalEntry;
  stagedCopy?: DocumentRef;
}

/** FR-036: groups only, never members. */
export interface AudienceGroup {
  groupId: string;
  displayName: string;
  role: "read" | "write";
}

export interface DriftItem {
  kind: "library_missing" | "folder_missing" | "group_differs" | "extra_permission" | "staging_folder_missing";
  folder: { scope: string; sensitivity: string };
  expected: string;
  found: string;
}

export interface FolderSetUpReport {
  layoutVersion: string;
  created: FolderRef[];
  unchanged: FolderRef[];
  drift: DriftItem[];
}

/** What a document store failure may carry beyond the shared error: the reason of a refusal, or the incomplete move. */
export interface DocumentStoreErrorDetails {
  reason?: "remove_not_permitted";
  message?: string;
  incompleteMove?: IncompleteMove;
}

/** The shared error of a failed result, with the details above when there are any (`error.details`). */
export type DocumentStoreError = ConnectorError & { details?: DocumentStoreErrorDetails };

/** Reads the details of a failed result; undefined for a success or a failure that has none. */
export function detailsOf(result: ConnectorResult<unknown>): DocumentStoreErrorDetails | undefined {
  return result.status === "failure" ? (result.error as DocumentStoreError).details : undefined;
}

/** The parent record, read by the calling hub service through CON-08 (G2 note 3). Exactly one. */
export interface ParentRecord {
  table: string;
  recordId: string;
  scope: string;
  sensitivity: SensitivityLevel;
}

export interface StoreRequest {
  /** A UUID the hub made for this document; the file name starts with it, which makes a repeat safe (DEC-F007-06). */
  hubDocumentId: string;
  /** Exactly one parent. A list is accepted only to refuse it when it holds none or more than one. */
  parent: ParentRecord | readonly ParentRecord[];
  target: { scope: string; sensitivity: SensitivityLevel };
  fileName: string;
  title: string;
  /** A code of the hub's document type setting: `^[a-z][a-z0-9-]{0,99}$` (CR-F024-03 C). */
  documentType: string;
  documentDate: string;
  content: Buffer;
  /** The retention label name, sent with the sensitivity label in the one CON-12 call (CR-F024-03 A). Absent: none. */
  retentionLabelName?: string;
  /** Extra fields a caller sent; each is filtered by its data class and never reaches SharePoint unless approved (FR-016). */
  extraFields?: Record<string, { value: unknown; dataClass: string }>;
}

export interface MoveRequest {
  hubDocumentId: string;
  from: DocumentRef;
  /** The parent's new scope and sensitivity, read through CON-08 by the caller. */
  parentNow: { scope: string; sensitivity: SensitivityLevel };
  target: { scope: string; sensitivity: SensitivityLevel };
  /** Only on a repeat: the journal entry the failure returned, sent back unchanged. */
  journal?: MoveJournalEntry;
}

export interface DocumentPage {
  documents: DocumentPointer[];
  nextCursor?: string;
}

export interface DocumentStorePort {
  health(): Promise<ConnectorResult<{ status: "ok" | "unavailable"; mode: string }>>;
  capabilities(): ConnectorResult<DocumentStoreOperation[]>;
  listFolders(context: DocumentCallContext, scope?: string): Promise<ConnectorResult<FolderRef[]>>;
  listDocuments(context: DocumentCallContext, folder: FolderRef, page?: { size?: number; cursor?: string }): Promise<ConnectorResult<DocumentPage>>;
  readDocumentDetails(context: DocumentCallContext, ref: DocumentRef): Promise<ConnectorResult<DocumentPointer>>;
  downloadDocument(context: DocumentCallContext, ref: DocumentRef): Promise<ConnectorResult<DocumentContent>>;
  storeDocument(context: DocumentCallContext, request: StoreRequest): Promise<ConnectorResult<StoreOutcome>>;
  moveDocument(context: DocumentCallContext, request: MoveRequest): Promise<ConnectorResult<MoveOutcome>>;
  previewAudience(context: DocumentCallContext, folder: FolderRef): Promise<ConnectorResult<AudienceGroup[]>>;
  setUpScopeFolders(context: ServiceCallContext, scope: string): Promise<ConnectorResult<FolderSetUpReport>>;
  /** As the signed-in user: the folder level's sensitivity label and the retention label, again, on a stored file. */
  relabelDocument(context: DocumentCallContext, ref: DocumentRef, change: { retentionLabelName: string }): Promise<ConnectorResult<RelabelOutcome>>;
}
