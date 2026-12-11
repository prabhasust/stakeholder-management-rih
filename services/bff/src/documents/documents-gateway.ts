// The BFF documents gateway (FR-003, FR-017; G2 approval note 3). It calls the document store connector (CON-05) as
// the signed-in user, carrying the user's token and the web app's request identifier. A caller names a document's
// parent as {table, recordId} only: the gateway reads the parent's scope and sensitivity through the records gateway
// (CON-08) as the user, so the browser can never choose the folder. It adds no HTTP route (F-024 adds the routes),
// holds no token between calls and caches nothing.
// F-009 (T041, research R-10; FR-005, FS-ACC-07): `user.confirmedGroups` are the CONFIRMED groups (the token's groups
// the last directory read agrees with). Before CON-05 is asked about a folder, the gateway checks the user may see that folder's
// scope and level (F-006 `canSee` on `accessOf` of the confirmed groups). A document reached by reference is checked
// on the folder CON-05's details name, before any content is fetched. A refusal is `not_found`, the same as a missing
// document, so a mover cannot tell an old-scope document from none.
import { randomUUID } from "node:crypto";
import {
  detailsOf,
  type AudienceGroup, type DocumentCallContext, type DocumentContent, type DocumentPage, type DocumentPointer, type DocumentRef,
  type DocumentStorePort, type FolderRef, type IncompleteMove, type MoveJournalEntry, type MoveOutcome, type MoveStep,
  type RelabelOutcome, type SensitivityLevel, type StoreOutcome,
} from "../../../../connectors/document-store/port";
import { createFailureResult, type ConnectorResult } from "../../../../connectors/shared/result";
import type { SharedErrorCategory } from "../../../../connectors/shared/types";
import { accessOf, canSee, type Scope, type UserAccess } from "../../../../packages/access-model";
import type { TableName } from "../../../../packages/canonical-model/types";
import { createAccessSettingsReader } from "../access/access-settings-reader";
import { buildSecurityEvent } from "../../../../packages/security-domain/src/events/security-event";
import type { SecurityEvent, SecurityEventType } from "../../../../packages/security-domain/src/ports/records";
import { applySupportAccess, type SupportAccessDependency } from "../directory-access/support-access";
import type { RecordsGateway } from "../records/records-gateway";

/** The signed-in user, as the gateway receives them from the validated sign-in (F-004). */
export interface GatewayUser {
  /** The user's id in the hub, for diagnostics. */
  reference: string;
  /** The user's delegated token for SharePoint. Never logged, never kept. */
  token: string;
  /** The token for the record store; the same token when not given (one run-bound mock token in simulated mode). */
  recordsToken?: string;
  /** The `groups` claim of the user's validated sign-in, for the remove check (DS-10). */
  groups: readonly string[];
  /**
   * F-009: the CONFIRMED groups (the token's groups the last directory read agrees with), from the backend's decision.
   * Every folder check is made on these. Kept apart from `groups`, which DS-10 compares with SharePoint's folder groups.
   */
  confirmedGroups: readonly string[];
}

/** A parent named by the caller: the table and the record id, nothing else. */
export interface ParentReference {
  table: string;
  recordId: string;
}

export interface GatewayStoreInput {
  parent: ParentReference;
  fileName: string;
  title: string;
  documentType: string;
  documentDate: string;
  content: Buffer;
  /** F-024: the retention label name for the document's type, sent with the sensitivity label (CR-F024-03 A). */
  retentionLabelName?: string;
  /** Made here when not given; a repeat of the same store sends the same one (DEC-F007-06). */
  hubDocumentId?: string;
}

export interface GatewayMoveInput {
  hubDocumentId: string;
  from: DocumentRef;
  /** The parent whose scope or sensitivity changed; its new values are read through CON-08, never sent by the caller. */
  parent: ParentReference;
  /** Only on a repeat: the journal entry an earlier failure returned, unchanged (F-006 holds it). */
  journal?: MoveJournalEntry;
}

/** What the gateway hands F-006's cascade for a move that did not complete, so it is held and repeated (OI-04 (c)). */
export interface HeldMoveAlert {
  hubDocumentId: string;
  failedStep: MoveStep;
  holdState: IncompleteMove["holdState"];
  requestIdentifier: string;
}

export interface UserDocuments {
  listFolders(scope?: string): Promise<ConnectorResult<FolderRef[]>>;
  listDocuments(folder: FolderRef, page?: { size?: number; cursor?: string }): Promise<ConnectorResult<DocumentPage>>;
  readDocumentDetails(ref: DocumentRef): Promise<ConnectorResult<DocumentPointer>>;
  downloadDocument(ref: DocumentRef): Promise<ConnectorResult<DocumentContent>>;
  previewAudience(folder: FolderRef): Promise<ConnectorResult<AudienceGroup[]>>;
  storeDocument(input: GatewayStoreInput): Promise<ConnectorResult<StoreOutcome>>;
  moveDocument(input: GatewayMoveInput): Promise<ConnectorResult<MoveOutcome>>;
  /** F-024: apply the labels again to a stored file (CR-F024-03 B). Only for a folder the user may see. */
  relabel(ref: DocumentRef, retentionLabelName: string): Promise<ConnectorResult<RelabelOutcome>>;
}

export interface DocumentsGateway {
  /** The document store as one signed-in user, for one web request. */
  forUser(user: GatewayUser, requestIdentifier: string): UserDocuments;
}

/** One line of the gateway's log: the operation and the request id, never a file name, content or token (FR-017). */
export interface DocumentsGatewayLogEntry {
  operation: string;
  requestIdentifier: string;
  outcome: string;
}

export interface DocumentsGatewayParts {
  documents: DocumentStorePort;
  records: RecordsGateway;
  /** Sends one F-008 security event (F-008's outbox in the hub; a recorder in tests). */
  sendSecurityEvent: (event: SecurityEvent) => void | Promise<void>;
  /**
   * Hands a move that did not complete to F-006's cascade, which holds it and raises the alert. F-006's port is not on
   * the base branch yet, so the gateway takes a function; F-006 supplies the real one (implementation-notes.md).
   */
  raiseAlert: (alert: HeldMoveAlert) => void | Promise<void>;
  log?: (entry: DocumentsGatewayLogEntry) => void;
  /** F-009 (T055): F-008's active-elevation check on the hub clock. Absent, F-006's decision is unchanged. */
  supportAccess?: SupportAccessDependency;
}

/** The event's flow name: a document move (detail grammar of F-008, data-model §3). */
const MOVE_FLOW_ID = "document-move";

const failure = (operation: string, category: SharedErrorCategory, fieldName?: string): ConnectorResult<never> =>
  createFailureResult({ operation, category, durationMilliseconds: 0, retryCount: 0, fieldName });

/**
 * The hub status of a document after a move (DEC-F007-05): `moving` while the move is held with the old item removed
 * and the staged copy not yet promoted, so the record is shown as moving, not as a missing file. Undefined otherwise.
 */
export function hubStatusOfMove(result: ConnectorResult<MoveOutcome>): "moving" | undefined {
  return detailsOf(result)?.incompleteMove?.holdState === "held_unreachable" ? "moving" : undefined;
}

/** The parent as {table, recordId} only; any other field (a scope or a sensitivity above all) is refused by name. */
function parentFieldProblem(parent: unknown): string | undefined {
  if (typeof parent !== "object" || parent === null) return "parent";
  for (const name of Object.keys(parent)) if (name !== "table" && name !== "recordId") return `parent.${name}`;
  const { table, recordId } = parent as ParentReference;
  if (typeof table !== "string" || table === "") return "parent.table";
  if (typeof recordId !== "string" || recordId === "") return "parent.recordId";
  return undefined;
}

/** Whether the user may see a folder of this scope and level (F-006 visibility, on the confirmed groups). */
function mayOpen(access: UserAccess, folder: { scope: string; sensitivity: SensitivityLevel }): boolean {
  return canSee(access, folder.scope as Scope, folder.sensitivity);
}

export function createDocumentsGateway(parts: DocumentsGatewayParts): DocumentsGateway {
  const log = parts.log ?? (() => undefined);
  const settingsReader = createAccessSettingsReader();
  return {
    forUser(user, requestIdentifier) {
      const context: DocumentCallContext = {
        identity: { kind: "signed-in", reference: user.reference },
        userToken: user.token,
        userGroups: user.groups,
        requestContext: { requestIdentifier },
      };
      const records = parts.records.forUser({ reference: user.reference, token: user.recordsToken ?? user.token }, requestIdentifier);

      /**
       * F-009: the user's access from the confirmed groups and the access settings, read once per request as the user.
       * Settings that cannot be read give no access (AM-10, fail closed). Then the support step (T055, FR-026): a support
       * administrator gets what an active elevation opens, or nothing; `supportRefused` marks the "nothing".
       */
      let access: Promise<{ user: UserAccess; supportRefused: boolean }> | undefined;
      const confirmed = () => {
        access ??= settingsReader.read(records).then(async (read) => {
          const fromGroups = accessOf(user.confirmedGroups, read.kind === "store-unavailable" ? { kind: "unusable", problems: [] } : read, user.reference);
          const withSupport = await applySupportAccess(fromGroups, user.reference, parts.supportAccess);
          return { user: withSupport, supportRefused: fromGroups.roles.length > 0 && withSupport.roles.length === 0 };
        });
        return access;
      };
      const confirmedAccess = async (): Promise<UserAccess> => (await confirmed()).user;

      // The request id passes through unchanged; one log line per call, with its outcome. A support administrator with
      // no active elevation is refused here, before any CON-05 call, whatever the operation (FR-026, NFR-RF-03).
      const noted = async <T>(operation: string, send: () => Promise<ConnectorResult<T>>): Promise<ConnectorResult<T>> => {
        const result = (await confirmed()).supportRefused ? failure(operation, "not_allowed") : await send();
        log({ operation, requestIdentifier, outcome: result.status === "success" ? "success" : result.error.category });
        return result;
      };
      /** Runs `send` only when the user may see the folder; otherwise answers as a missing document, with no CON-05 call. */
      const ifMayOpen = async <T>(operation: string, folder: { scope: string; sensitivity: SensitivityLevel }, send: () => Promise<ConnectorResult<T>>) =>
        (mayOpen(await confirmedAccess(), folder) ? send() : failure(operation, "not_found"));

      /**
       * CR-F009-04: an elevation opens documents to view only. A support administrator working under one never stores
       * or moves a document; refused "not allowed" before the parent is read or CON-05 is called.
       */
      const viewOnly = async (): Promise<boolean> => (await confirmedAccess()).elevatedForSupport === true;

      /** Reads the parent's scope and sensitivity through CON-08 as the user (G2 note 3). */
      const readParent = async (parent: ParentReference): Promise<ConnectorResult<{ scope: string; sensitivity: SensitivityLevel }>> => {
        const read = await records.readRecord(parent.table as TableName, parent.recordId, ["scope", "sensitivity"]);
        if (read.status !== "success") return read;
        const { scope, sensitivity } = read.value as { scope?: unknown; sensitivity?: unknown };
        if (typeof scope !== "string" || (sensitivity !== "general" && sensitivity !== "sensitive" && sensitivity !== "restricted")) {
          return failure("readParent", "bad_data", "parent");
        }
        return { ...read, value: { scope, sensitivity } };
      };

      /**
       * Runs one report step; a failure is logged by the step's name only (never its message, which may hold text from
       * elsewhere) and does not stop the next step or the answer (RD-23).
       */
      const tryReport = async (operation: "sendSecurityEvent" | "raiseAlert", report: () => void | Promise<void>): Promise<void> => {
        try {
          await report();
        } catch {
          log({ operation, requestIdentifier, outcome: "failed" });
        }
      };

      /**
       * A move that did not complete within its budget: one F-008 `flow.failed` event and one alert to F-006, each
       * once per call. The event carries the nine fields only: no file name, no content, no reason text (F-008 FR-010).
       * Each is sent on its own: a failed event does not stop the alert, and neither stops the caller getting the
       * result with its `IncompleteMove` journal, which F-006 must hold.
       */
      const reportIncompleteMove = async (incomplete: IncompleteMove, folder: { scope: string; sensitivity: SensitivityLevel }): Promise<void> => {
        const eventType: SecurityEventType = "flow.failed";
        await tryReport("sendSecurityEvent", () => parts.sendSecurityEvent(buildSecurityEvent({
          time: new Date().toISOString(),
          source: "srih-hub",
          type: eventType,
          user: user.reference,
          scope: folder.scope,
          sensitivity: folder.sensitivity,
          record: { table: "document", id: incomplete.hubDocumentId },
          result: "failed",
          detail: `step=${incomplete.failedStep};flowId=${MOVE_FLOW_ID}`,
        })));
        await tryReport("raiseAlert", () => parts.raiseAlert({
          hubDocumentId: incomplete.hubDocumentId, failedStep: incomplete.failedStep, holdState: incomplete.holdState, requestIdentifier,
        }));
      };

      /**
       * A document named by reference: its folder is known only from CON-05's details, so those are read first and the
       * folder checked before the details or any content are given. A refusal is the missing-document reply.
       */
      const detailsIfMayOpen = async (operation: string, ref: DocumentRef): Promise<ConnectorResult<DocumentPointer>> => {
        const details = await parts.documents.readDocumentDetails(context, ref);
        if (details.status !== "success") return details;
        return mayOpen(await confirmedAccess(), details.value.folder) ? details : failure(operation, "not_found");
      };

      return {
        // Only folders the user may see are listed; a scope the user holds no level of is not asked about at all.
        listFolders: (scope) => noted("listFolders", async () => {
          const access = await confirmedAccess();
          if (scope !== undefined && !access.scopes.includes(scope as "network")) return { status: "success", operation: "listFolders", value: [], durationMilliseconds: 0, retryCount: 0 };
          const folders = await parts.documents.listFolders(context, scope);
          return folders.status === "success" ? { ...folders, value: folders.value.filter((folder) => mayOpen(access, folder)) } : folders;
        }),
        listDocuments: (folder, page) => noted("listDocuments", () => ifMayOpen("listDocuments", folder, () => parts.documents.listDocuments(context, folder, page))),
        readDocumentDetails: (ref) => noted("readDocumentDetails", () => detailsIfMayOpen("readDocumentDetails", ref)),
        downloadDocument: (ref) => noted("downloadDocument", async () => {
          const details = await detailsIfMayOpen("downloadDocument", ref);
          if (details.status !== "success") return failure("downloadDocument", details.error.category, details.error.fieldName);
          return parts.documents.downloadDocument(context, ref);
        }),
        previewAudience: (folder) => noted("previewAudience", () => ifMayOpen("previewAudience", folder, () => parts.documents.previewAudience(context, folder))),
        storeDocument: (input) => noted("storeDocument", async () => {
          const problem = parentFieldProblem(input.parent);
          if (problem) return failure("storeDocument", "bad_data", problem);
          if (await viewOnly()) return failure("storeDocument", "not_allowed");
          const parent = await readParent(input.parent);
          // A CON-08 failure sends nothing to SharePoint and is returned with CON-08's category.
          if (parent.status !== "success") return failure("storeDocument", parent.error.category, parent.error.fieldName);
          // F-009: a document goes only into a folder the user may see, on the confirmed groups.
          if (!mayOpen(await confirmedAccess(), parent.value)) return failure("storeDocument", "not_found");
          return parts.documents.storeDocument(context, {
            hubDocumentId: input.hubDocumentId ?? randomUUID(),
            parent: { table: input.parent.table, recordId: input.parent.recordId, ...parent.value },
            target: parent.value,
            fileName: input.fileName,
            title: input.title,
            documentType: input.documentType,
            documentDate: input.documentDate,
            content: input.content,
            ...(input.retentionLabelName ? { retentionLabelName: input.retentionLabelName } : {}),
          });
        }),
        // A view-only elevation never relabels; a folder the user may not see answers as a missing document.
        relabel: (ref, retentionLabelName) => noted("relabelDocument", async () => {
          if (await viewOnly()) return failure("relabelDocument", "not_allowed");
          const details = await detailsIfMayOpen("relabelDocument", ref);
          if (details.status !== "success") return failure("relabelDocument", details.error.category, details.error.fieldName);
          return parts.documents.relabelDocument(context, ref, { retentionLabelName });
        }),
        moveDocument: (input) => noted("moveDocument", async () => {
          const problem = parentFieldProblem(input.parent);
          if (problem) return failure("moveDocument", "bad_data", problem);
          if (await viewOnly()) return failure("moveDocument", "not_allowed");
          const parent = await readParent(input.parent);
          if (parent.status !== "success") return failure("moveDocument", parent.error.category, parent.error.fieldName);
          if (!mayOpen(await confirmedAccess(), parent.value)) return failure("moveDocument", "not_found");
          const result = await parts.documents.moveDocument(context, {
            hubDocumentId: input.hubDocumentId,
            from: input.from,
            parentNow: parent.value,
            target: parent.value,
            ...(input.journal ? { journal: input.journal } : {}),
          });
          const incomplete = detailsOf(result)?.incompleteMove;
          if (incomplete) await reportIncompleteMove(incomplete, parent.value);
          return result;
        }),
      };
    },
  };
}
