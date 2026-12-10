// CON-05, the document store connector (FR-001 to FR-010, FR-017, FR-035, FR-036; contracts/document-store-port.md).
// Every operation but folder set-up acts as the signed-in user with the user's own token; a service identity is
// refused before any call. Labels go through CON-12 (the injected label port), never through this connector. It keeps
// no queue and no copy of a file (Q3).
//
// How a call goes: `run` checks the identity and turns what the work throws into a result and one payload-free
// diagnostic; `graphFor` gives the work the Graph operations as that caller, with one of three retry rules.
import { CircuitBreaker } from "../shared/circuit-breaker";
import { createPerUserRateLimiter, type PerUserRateLimiter } from "../shared/rate-limiter";
import { createPayloadFreeDiagnostic, type RequestContext } from "../shared/request-context";
import { isEligibleRetryCategory, retryConnectorCall } from "../shared/retry";
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../shared/result";
import type { ConnectorIdentity, SharedErrorCategory } from "../shared/types";
import type { DocumentLabels, LabelCaller, LabelChange } from "../../packages/security-domain/src/ports/audit-labels-port";
import { checkFolderOpens, checkMayRemove, exactlyOneParent, checkTargetMatchesParent, openFolder } from "./access-checks";
import { filterExtraFields } from "./extra-fields";
import { asFailure, isFailure, makeFailure, type DocumentStoreFailure } from "./failure";
import { moveAcrossScopes, type AcrossScopesMove } from "./move-across-scopes";
import { pause, type MoveBudget } from "./move-repeat";
import { moveWithinLibrary, type WithinLibraryResult } from "./move-within-library";
import { FolderDirectory } from "./folder-directory";
import { setUpScope } from "./folder-set-up";
import type { FolderLayout } from "./folder-layout";
import { GraphClient, type GraphReply } from "./graph-client";
import { createGraphOperations, type GraphDriveItem, type GraphOperations, type ListItemFields, type OperationRequest, type Send } from "./graph-operations";
import { fromGraphItem, graphNameOf } from "./mapping";
import {
  DOCUMENT_STORE_OPERATIONS, type AudienceGroup, type DocumentCallContext, type DocumentContent, type DocumentPage,
  type DocumentPointer, type DocumentRef, type DocumentStoreError, type DocumentStoreOperation, type DocumentStorePort,
  type FolderRef, type FolderSetUpReport, type LabelCheck, type MoveJournalEntry, type MoveOutcome, type MoveRequest, type RelabelOutcome, type SensitivityLevel,
  type ServiceCallContext, type StoreOutcome, type StoreRequest,
} from "./port";
import type { DocumentStoreSettings } from "./settings";
import { storeOnce } from "./store-once";
import { failureOfReply } from "./vendor-errors";

const TARGET = "CON-05";
const MAX_FILE_BYTES = 4_194_304;
const DEFAULT_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 100;
const GRAPH_ID = /^[A-Za-z0-9!_-]{1,128}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FILE_NAME = /^[^/\\:*?"<>|]{1,120}$/;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
/** The refusal of folder set-up outside simulated mode while its application scope is not approved (OI-02). */
const SET_UP_NOT_APPROVED_MESSAGE = "OI-02: folder set-up waits for its application scope to be approved in the permission register";
/** A document type code as the hub's setting writes it (CR-F024-03 C). The connector checks the shape, not the list. */
const TYPE_CODE = /^[a-z][a-z0-9-]{0,99}$/;
/** The seven document types of the seeded content types (data-model §3). Kept for the seed generator only. */
export const DOCUMENT_TYPES = [
  "formal-letter", "ministerial-correspondence", "briefing-note", "talking-points", "submission", "technical-document", "board-paper-extract",
] as const;

/** The label members of F-008's `AuditLabelsPort` that CON-05 asks of CON-12, with the request id passed on (FR-017). */
export interface DocumentLabelsPort {
  applyLabels(document: DocumentRef, change: LabelChange, caller: LabelCaller, context?: { requestIdentifier?: string }): Promise<void>;
  readLabels(document: DocumentRef, caller: LabelCaller, context?: { requestIdentifier?: string }): Promise<DocumentLabels>;
}

/** One label id per sensitivity level: F-008's `sensitivityLabelMapping` (the connector keeps no copy of its own). */
export type LabelMapping = Readonly<Record<SensitivityLevel, string>>;

export interface DocumentStoreConnectorParts {
  settings: DocumentStoreSettings;
  layout: FolderLayout;
  labels: DocumentLabelsPort;
  labelMapping: LabelMapping;
  /** The hub service identity's credential. Handed to folder set-up only; no other operation receives it (ADR-003, C1). */
  serviceCredential?: string;
}

/**
 * How a request is repeated inside one call:
 *   read   repeated after throttled, unavailable or timeout (nothing changes on a read)
 *   write  repeated after throttled or unavailable only: a write that timed out may have been applied (FR-011)
 *   once   never repeated here: a move repeats its steps itself, with its own back-off (move-*.ts)
 */
export type CallPolicy = "read" | "write" | "once";

/** Who a request is sent as: the token, its kind, and the user it counts against in the request limit. Never logged. */
interface Caller {
  token: string;
  kind: "delegated" | "application";
  user: string;
}

/** What one call learns on the way, for its diagnostic and its result: the attempts it repeated (as F-005 counts them). */
export interface CallNotes {
  retryCount: number;
}

const isRepeatableWrite = (category: SharedErrorCategory): boolean => category === "throttled" || category === "unavailable";

export class DocumentStoreConnector implements DocumentStorePort {
  private readonly client: GraphClient;
  /** One breaker for the store: it is SharePoint that is down, not one user's calls. */
  private readonly breaker: CircuitBreaker;
  private readonly directory: FolderDirectory;
  /** F-002's per-user limiter: each user's requests are held to half of the limit in the settings (NFR-002). */
  private readonly limiter: PerUserRateLimiter;

  public constructor(private readonly parts: DocumentStoreConnectorParts) {
    const limits = parts.settings.limits;
    this.client = new GraphClient(parts.settings);
    this.breaker = new CircuitBreaker(limits.breakerOpenMilliseconds, limits.breakerFailureThreshold);
    this.directory = new FolderDirectory(parts.layout);
    this.limiter = createPerUserRateLimiter({
      timeoutMilliseconds: limits.attemptTimeoutMilliseconds,
      retryLimit: limits.retryLimit,
      backOffMilliseconds: limits.backOffMilliseconds,
      circuitBreakerOpenMilliseconds: limits.breakerOpenMilliseconds,
      processingLocation: parts.settings.processingLocation,
      approvedDataClasses: [...parts.settings.approvedDataClasses],
      rateLimit: parts.settings.requestLimit,
    });
  }

  private get limits(): DocumentStoreSettings["limits"] {
    return this.parts.settings.limits;
  }

  /** Where this connector sends its calls, so a test can see which mode the factory chose. */
  public get target(): { mode: DocumentStoreSettings["mode"]; baseUrl: string } {
    return { mode: this.parts.settings.mode, baseUrl: this.parts.settings.baseUrl };
  }

  // ----- the call wrapper ---------------------------------------------------------------------------------------------

  /** Runs one operation: refuses the wrong identity before any call, then turns what the work throws into a result. */
  private async run<T>(
    operation: DocumentStoreOperation,
    caller: { identity: ConnectorIdentity; requestContext: RequestContext },
    needs: ConnectorIdentity["kind"],
    work: (notes: CallNotes) => Promise<T>,
    /** The fields the data-class filter dropped, named in the diagnostic (FR-016); never their values. */
    omittedFieldNames: readonly string[] = [],
  ): Promise<ConnectorResult<T>> {
    const startedAt = Date.now();
    const notes: CallNotes = { retryCount: 0 };
    let result: ConnectorResult<T>;
    try {
      if (caller.identity.kind !== needs) throw makeFailure("forbidden");
      const value = await work(notes);
      result = createSuccessResult({ operation, value, durationMilliseconds: Date.now() - startedAt, retryCount: notes.retryCount });
    } catch (error) {
      result = failureResult(operation, asFailure(error), Date.now() - startedAt, notes.retryCount);
    }
    // One diagnostic per call: names and numbers only, never a file name, content, token or address (FR-017).
    this.parts.settings.onDiagnostic?.(createPayloadFreeDiagnostic({
      target: TARGET, operation, outcome: result.status === "success" ? "success" : result.error.category,
      durationMilliseconds: Date.now() - startedAt, retryCount: notes.retryCount, omittedFieldNames: [...omittedFieldNames],
      requestIdentifier: caller.requestContext.requestIdentifier, correlationIdentifier: caller.requestContext.correlationIdentifier,
    }));
    return result;
  }

  /** The Graph operations as the signed-in user, with the given retry rule; repeats are counted in the call's notes. */
  public graphFor(context: DocumentCallContext, policy: CallPolicy, notes: CallNotes): GraphOperations {
    return createGraphOperations(this.sender({ token: context.userToken, kind: "delegated", user: context.identity.reference }, context.requestContext.requestIdentifier, policy, notes));
  }

  private sender(caller: Caller, requestIdentifier: string, policy: CallPolicy, notes: CallNotes): Send {
    return (_operationId: string, request: OperationRequest) => this.guarded(policy, notes, () => this.attempt(caller, requestIdentifier, request));
  }

  /** Waits, inside the connector, until the user's request limit lets one more request go (NFR-002). */
  private async waitForTurn(user: string): Promise<void> {
    for (;;) {
      const turn = this.limiter.tryAcquire(user);
      if (turn.allowed) return;
      await pause(turn.waitMilliseconds);
    }
  }

  /** One request, one reply; an error status is thrown as its shared category (vendor-errors.ts). */
  private async attempt(caller: Caller, requestIdentifier: string, request: OperationRequest): Promise<GraphReply> {
    await this.waitForTurn(caller.user);
    const { token, kind: tokenKind } = caller;
    const withToken = request.needsToken !== false;
    const reply = await this.client.send({
      method: request.method, path: request.path, query: request.query, json: request.json, bytes: request.bytes,
      token: withToken ? token : undefined,
      tokenKind: withToken ? tokenKind : "none",
      requestIdentifier,
      attemptTimeoutMilliseconds: this.limits.attemptTimeoutMilliseconds,
    });
    const failure = failureOfReply(reply);
    if (failure) throw failure;
    return reply;
  }

  /**
   * Runs the attempts of one request: refuses at once while the breaker is open, and repeats as the policy allows
   * within the call budget, never sooner than `Retry-After`. The breaker counts a request that ended unavailable or
   * timed out; any other answer from SharePoint closes it.
   */
  private async guarded<T>(policy: CallPolicy, notes: CallNotes, attempt: () => Promise<T>): Promise<T> {
    if (!this.breaker.canPass()) throw makeFailure("unavailable");
    let attempts = 0;
    const counted = (): Promise<T> => {
      attempts += 1;
      return attempt();
    };
    try {
      const value = policy === "once"
        ? await counted()
        : await retryConnectorCall(counted, {
          retryLimit: this.limits.retryLimit,
          backOffMilliseconds: this.limits.backOffMilliseconds,
          timeoutMilliseconds: this.limits.callBudgetMilliseconds,
          attemptTimeoutMilliseconds: this.limits.attemptTimeoutMilliseconds,
          jitter: true,
          throttledWhenRetryAfterExceedsBudget: true,
          isEligible: policy === "write" ? isRepeatableWrite : isEligibleRetryCategory,
        });
      this.breaker.recordSuccess();
      return value;
    } catch (error) {
      const category = isFailure(error) ? error.category : undefined;
      if (category === "unavailable" || category === "timeout") this.breaker.recordFailure();
      else if (category !== "throttled") this.breaker.recordSuccess();
      throw error;
    } finally {
      notes.retryCount += Math.max(0, attempts - 1);
    }
  }

  // ----- what the hub sees of a file ----------------------------------------------------------------------------------

  /** The label id the folder's level should carry (F-008's mapping). */
  private labelFor(level: SensitivityLevel): string {
    return this.parts.labelMapping[level];
  }

  private pointerOf(item: GraphDriveItem, folder: FolderRef, label: { sensitivityLabelId: string | null; labelCheck: LabelCheck; labelFailure?: SharedErrorCategory }): DocumentPointer {
    const fields = fromGraphItem(item);
    return {
      ref: fields.ref,
      title: fields.title,
      webUrl: fields.webUrl,
      // SharePoint holds no document type in this slice; the hub's Document record does (data-model §9).
      documentType: null,
      documentDate: fields.documentDate,
      folder,
      sensitivityLabelId: label.sensitivityLabelId,
      labelCheck: label.labelCheck,
      ...(label.labelFailure ? { labelFailure: label.labelFailure } : {}),
    };
  }

  /**
   * Reads a file as the user and finds its folder. A hidden file, a missing file, a folder, and a file inside a
   * `_srih-move` staging folder (DS-07) all get the same answer: not_found.
   */
  private async visibleFile(graph: GraphOperations, ref: DocumentRef): Promise<{ item: GraphDriveItem; folder: FolderRef }> {
    if (!GRAPH_ID.test(ref?.driveId ?? "") || !GRAPH_ID.test(ref?.itemId ?? "")) throw makeFailure("bad_data", { fieldName: "ref" });
    const item = await graph.getItem(ref.driveId, ref.itemId);
    if (item.folder || !item.file) throw makeFailure("not_found");
    const place = await this.directory.placeOf(graph, item);
    if (place.kind !== "level-folder") throw makeFailure("not_found");
    return { item, folder: place.folder };
  }

  /** CON-12 `readLabels` once; a failure is reported beside the pointer, never hidden (FR-007). */
  private async labelCheckOf(context: DocumentCallContext, ref: DocumentRef, level: SensitivityLevel): Promise<{ sensitivityLabelId: string | null; labelCheck: LabelCheck; labelFailure?: SharedErrorCategory }> {
    try {
      const labels = await this.parts.labels.readLabels(ref, { userToken: context.userToken }, { requestIdentifier: context.requestContext.requestIdentifier });
      const found = labels.sensitivityLabelId ?? null;
      return { sensitivityLabelId: found, labelCheck: found === this.labelFor(level) ? "matches" : "does_not_match" };
    } catch (error) {
      return { sensitivityLabelId: null, labelCheck: "unknown", labelFailure: asFailure(error).category };
    }
  }

  /** CON-12 `applyLabels` as the user, in one call. Returns the failure category, or undefined when the label was applied. */
  public async applyLabel(context: DocumentCallContext, ref: DocumentRef, level: SensitivityLevel, retentionLabelName?: string): Promise<SharedErrorCategory | undefined> {
    try {
      await this.parts.labels.applyLabels(ref, { sensitivityLabelId: this.labelFor(level), ...(retentionLabelName ? { retentionLabelName } : {}) }, { userToken: context.userToken }, { requestIdentifier: context.requestContext.requestIdentifier });
      return undefined;
    } catch (error) {
      return asFailure(error).category;
    }
  }

  // ----- operations ---------------------------------------------------------------------------------------------------

  public async health(): Promise<ConnectorResult<{ status: "ok" | "unavailable"; mode: string }>> {
    // Breaker state only: health makes no call (port contract).
    const status = this.breaker.canPass() ? "ok" as const : "unavailable" as const;
    return createSuccessResult({ operation: "health", value: { status, mode: this.parts.settings.mode } });
  }

  public capabilities(): ConnectorResult<DocumentStoreOperation[]> {
    return createSuccessResult({ operation: "capabilities", value: [...DOCUMENT_STORE_OPERATIONS] });
  }

  public listFolders(context: DocumentCallContext, scope?: string): Promise<ConnectorResult<FolderRef[]>> {
    return this.run("listFolders", context, "signed-in", async (notes) => {
      if (scope !== undefined && !this.parts.layout.libraryFor(scope)) throw makeFailure("bad_data", { fieldName: "scope" });
      const graph = this.graphFor(context, "read", notes);
      const folders: FolderRef[] = [];
      for (const entry of this.parts.layout.scopes.filter((candidate) => scope === undefined || candidate.scope === scope)) {
        const driveId = await this.directory.driveIdOf(graph, entry.scope);
        if (!driveId) continue;
        // The root's children as the user: only the folders the user may open come back (never a staging folder).
        let children: GraphDriveItem[];
        try {
          children = (await graph.listChildren(driveId, "root", MAX_PAGE_SIZE)).items;
        } catch (error) {
          if (isFailure(error) && error.category === "not_found") continue;
          throw error;
        }
        for (const level of this.parts.layout.levels as SensitivityLevel[]) {
          const name = this.parts.layout.folderFor(entry.scope, level)?.folderName;
          const found = children.find((child) => child.folder && child.name === name);
          if (found) folders.push({ scope: entry.scope, sensitivity: level, driveId, folderItemId: found.id });
        }
      }
      return folders;
    });
  }

  public listDocuments(context: DocumentCallContext, folder: FolderRef, page: { size?: number; cursor?: string } = {}): Promise<ConnectorResult<DocumentPage>> {
    return this.run("listDocuments", context, "signed-in", async (notes) => {
      const size = page.size ?? DEFAULT_PAGE_SIZE;
      if (!Number.isInteger(size) || size < 1 || size > MAX_PAGE_SIZE) throw makeFailure("bad_data", { fieldName: "page.size" });
      if (page.cursor !== undefined && (typeof page.cursor !== "string" || page.cursor.length > 500)) throw makeFailure("bad_data", { fieldName: "page.cursor" });
      if (!GRAPH_ID.test(folder?.driveId ?? "") || !GRAPH_ID.test(folder?.folderItemId ?? "")) throw makeFailure("bad_data", { fieldName: "folder" });
      const graph = this.graphFor(context, "read", notes);
      const listed = await graph.listChildren(folder.driveId, folder.folderItemId, size, page.cursor);
      const documents: DocumentPointer[] = [];
      const seen = new Set<string>();
      for (const item of listed.items) {
        // Files only, each once (the duplicate fault repeats one), and none from a staging folder (DS-07).
        if (!item.file || seen.has(item.id)) continue;
        const place = await this.directory.placeOf(graph, item);
        if (place.kind !== "level-folder") continue;
        seen.add(item.id);
        // A list makes no label call (port contract); the check is made when a document's details are read.
        documents.push(this.pointerOf(item, place.folder, { sensitivityLabelId: null, labelCheck: "unknown" }));
      }
      return { documents, ...(listed.nextSkipToken ? { nextCursor: listed.nextSkipToken } : {}) };
    });
  }

  public readDocumentDetails(context: DocumentCallContext, ref: DocumentRef): Promise<ConnectorResult<DocumentPointer>> {
    return this.run("readDocumentDetails", context, "signed-in", async (notes) => {
      const { item, folder } = await this.visibleFile(this.graphFor(context, "read", notes), ref);
      return this.pointerOf(item, folder, await this.labelCheckOf(context, fromGraphItem(item).ref, folder.sensitivity));
    });
  }

  public downloadDocument(context: DocumentCallContext, ref: DocumentRef): Promise<ConnectorResult<DocumentContent>> {
    return this.run("downloadDocument", context, "signed-in", async (notes) => {
      const graph = this.graphFor(context, "read", notes);
      const { item } = await this.visibleFile(graph, ref);
      // The short-lived address is followed once here and dropped: never returned, logged or kept.
      const bytes = await graph.getPreAuthenticatedContent(await graph.getItemContent(ref.driveId, ref.itemId));
      const fields = fromGraphItem(item);
      return { bytes, contentType: item.file?.mimeType ?? "application/octet-stream", fileName: `${fields.title}${fields.extension}` };
    });
  }

  public storeDocument(context: DocumentCallContext, request: StoreRequest): Promise<ConnectorResult<StoreOutcome>> {
    // 0. F-002's data-class filter, then the ListItemFields fit (extra-fields.ts): a field dropped here is named in the
    // diagnostic, before any call. The fields it keeps travel as the file's list item fields after the store (step 4a).
    const { keptFields, omittedFieldNames } = filterExtraFields(request.extraFields, this.parts.settings);
    return this.run("storeDocument", context, "signed-in", async (notes) => {
      // 1. Limits, before any call.
      const parent = checkStoreRequest(request, this.parts.layout.levels);
      // 2. The folder check as the user comes first (DS-04): a folder they may not open is "not allowed".
      const folder = await openFolder(this.graphFor(context, "read", notes), this.directory, request.target.scope, request.target.sensitivity, "forbidden");
      // 3. Then the parent rule (DS-03).
      checkTargetMatchesParent(parent, request.target);
      // 4. Exactly once, by the file-name prefix (FR-010).
      const item = await storeOnce(this.graphFor(context, "write", notes), folder, graphNameOf(request.hubDocumentId, request.fileName), request.content);
      const ref = fromGraphItem(item).ref;
      // 4a. The kept general, sensitive and restricted fields, as the user, only when there is at least one
      // (convergence feedback 1, item 2). Setting the same values again on a repeat is harmless.
      const fieldsFailure = await this.setListItemFields(context, notes, ref, keptFields);
      // 5. The label, through CON-12 as the user, even when step 4a failed: a stored file never stays unlabelled
      // because of its fields (FR-035, T097). A failure is reported, never hidden.
      const labelFailure = await this.applyLabel(context, ref, folder.sensitivity, request.retentionLabelName);
      // The file is stored and labelled but its fields are not: the fields failure is the answer, never "stored", so
      // the caller repeats the store, which finds the same file and sets the fields (FR-010).
      if (fieldsFailure) throw fieldsFailure;
      const pointer: DocumentPointer = {
        ...this.pointerOf(item, folder, labelFailure
          ? { sensitivityLabelId: null, labelCheck: "unknown", labelFailure }
          : { sensitivityLabelId: this.labelFor(folder.sensitivity), labelCheck: "matches" }),
        title: request.title,
        documentType: request.documentType,
        documentDate: request.documentDate,
      };
      return labelFailure ? { outcome: "stored_label_not_applied" as const, pointer, labelFailure } : { outcome: "stored" as const, pointer };
    }, omittedFieldNames);
  }

  /**
   * F-024 CR-F024-03 B: the labels again on a stored file, as the user. The folder is found as for any read, so a file the
   * user may not open is `not_found`; the sensitivity label is the folder level's, as at the store. A refusal by CON-12
   * is the outcome `label_not_applied` with its category, never an error that hides it (FR-035).
   */
  public relabelDocument(context: DocumentCallContext, ref: DocumentRef, change: { retentionLabelName: string }): Promise<ConnectorResult<RelabelOutcome>> {
    return this.run("relabelDocument", context, "signed-in", async (notes) => {
      if (!isLabelName(change?.retentionLabelName)) throw makeFailure("bad_data", { fieldName: "retentionLabelName" });
      const { item, folder } = await this.visibleFile(this.graphFor(context, "read", notes), ref);
      const labelFailure = await this.applyLabel(context, fromGraphItem(item).ref, folder.sensitivity, change.retentionLabelName);
      return labelFailure ? { outcome: "label_not_applied" as const, labelFailure } : { outcome: "labelled" as const };
    });
  }

  /** Sets a stored file's list item fields as the user, when there are any; returns the failure instead of throwing it. */
  private async setListItemFields(context: DocumentCallContext, notes: CallNotes, ref: DocumentRef, fields: ListItemFields): Promise<DocumentStoreFailure | undefined> {
    if (Object.keys(fields).length === 0) return undefined;
    try {
      await this.graphFor(context, "write", notes).updateListItemFields(ref.driveId, ref.itemId, fields);
      return undefined;
    } catch (error) {
      return asFailure(error);
    }
  }

  /**
   * Moves a file to the folder of its parent's new scope and level (FR-006). In order: the request's limits; the open
   * check of the old and the target folder as the user (DS-05, "not allowed" first); the parent rule (DS-03); the
   * remove check (DS-10); then the move itself, inside one library or across scopes. The move answers within 840,000
   * ms from the request, or with `timeout`; a move across scopes that did not complete carries `IncompleteMove`.
   */
  public moveDocument(context: DocumentCallContext, request: MoveRequest): Promise<ConnectorResult<MoveOutcome>> {
    return this.run("moveDocument", context, "signed-in", async (notes) => {
      const budget: MoveBudget = {
        deadline: Date.now() + this.limits.moveBudgetMilliseconds,
        firstWaitMilliseconds: this.limits.backOffMilliseconds,
        onRepeat: () => { notes.retryCount += 1; },
      };
      checkMoveRequest(request, this.parts.layout.levels);
      const reads = this.graphFor(context, "read", notes);

      // 1. The old folder: the user reads the file. A 404 is read below, with the journal.
      const fromItem = await readOrMissing(() => reads.getItem(request.from.driveId, request.from.itemId));
      // 2. The target folder, as the user: one it may not open, or a missing one, is "not allowed".
      const targetFolder = await openFolder(reads, this.directory, request.target.scope, request.target.sensitivity, "forbidden");
      const journal = journalFor(request, targetFolder);

      if (!fromItem) {
        // The old item is gone, or hidden from this user. Only this move's own journal, with the removal done, says it
        // was removed by an earlier try; the rest of the decision is in move-across-scopes.ts. A 404 alone never decides.
        if (journal === "not_this_move" || (journal && !journal.stepsCompleted.includes("remove_old_item"))) throw makeFailure("bad_data", { fieldName: "from" });
        if (!journal) throw await this.missingFromAnswer(reads, targetFolder, request.hubDocumentId);
        checkTargetMatchesParent(request.parentNow, request.target);
        return this.finishAcross(context, notes, budget, { hubDocumentId: request.hubDocumentId, from: request.from, fromName: undefined, targetFolder, journal });
      }

      const place = await this.directory.placeOf(reads, fromItem);
      if (!fromItem.file || place.kind !== "level-folder") throw makeFailure("not_found");
      const oldFolder = place.folder;
      // 3. The parent rule, once the user is known to open both folders.
      checkTargetMatchesParent(request.parentNow, request.target);

      // Already in the target folder: a repeat of a move that finished. Nothing is removed; the label is applied again.
      if (oldFolder.driveId === targetFolder.driveId && oldFolder.folderItemId === targetFolder.folderItemId) {
        return this.withinOutcome({ item: fromItem, labelFailure: await this.applyLabel(context, request.from, targetFolder.sensitivity) }, targetFolder);
      }

      // 4. The remove check (DS-10), before anything is copied or moved.
      await checkMayRemove(reads, oldFolder, context.userGroups);

      if (oldFolder.driveId === targetFolder.driveId) {
        const moved = await moveWithinLibrary({
          steps: this.graphFor(context, "once", notes),
          applyLabel: (ref, level) => this.applyLabel(context, ref, level),
          budget,
        }, request.from, targetFolder);
        return this.withinOutcome(moved, targetFolder);
      }
      return this.finishAcross(context, notes, budget, {
        hubDocumentId: request.hubDocumentId,
        from: request.from,
        fromName: fromItem.name,
        targetFolder,
        journal: journal && journal !== "not_this_move" ? journal : { hubDocumentId: request.hubDocumentId, from: request.from, targetFolder, stepsCompleted: [] },
      });
    });
  }

  /**
   * The answer when the old item gives 404 and the request has no journal: a staged copy of this hub document in the
   * target's `_srih-move` shows an earlier try removed it, so the reference is wrong without its journal (bad_data);
   * otherwise the user may not open the old item, or it does not exist, and both get "not allowed" (DS-09).
   */
  private async missingFromAnswer(reads: GraphOperations, targetFolder: FolderRef, hubDocumentId: string): Promise<DocumentStoreFailure> {
    const staging = await this.directory.stagingOf(reads, targetFolder);
    if (!staging) return makeFailure("forbidden");
    const staged = (await reads.listChildren(targetFolder.driveId, staging.id, MAX_PAGE_SIZE)).items.some((item) => item.file && item.name.startsWith(`${hubDocumentId}--`));
    return staged ? makeFailure("bad_data", { fieldName: "from" }) : makeFailure("forbidden");
  }

  private async finishAcross(context: DocumentCallContext, notes: CallNotes, budget: MoveBudget, move: AcrossScopesMove): Promise<MoveOutcome> {
    const item = await moveAcrossScopes({
      steps: this.graphFor(context, "once", notes),
      reads: this.graphFor(context, "read", notes),
      directory: this.directory,
      applyLabel: (ref, level) => this.applyLabel(context, ref, level),
      budget,
      copyPollMilliseconds: this.limits.copyPollMilliseconds,
    }, move);
    const pointer = this.pointerOf(item, move.targetFolder, { sensitivityLabelId: this.labelFor(move.targetFolder.sensitivity), labelCheck: "matches" });
    return { outcome: "moved", moveKind: "across_scopes", pointer };
  }

  /** The outcome of a move inside one library: `moved`, or `moved_label_not_applied` when CON-12 failed (G2 note 2). */
  private withinOutcome(moved: WithinLibraryResult, targetFolder: FolderRef): MoveOutcome {
    const pointer = this.pointerOf(moved.item, targetFolder, moved.labelFailure
      ? { sensitivityLabelId: null, labelCheck: "unknown", labelFailure: moved.labelFailure }
      : { sensitivityLabelId: this.labelFor(targetFolder.sensitivity), labelCheck: "matches" });
    return moved.labelFailure
      ? { outcome: "moved_label_not_applied", moveKind: "within_library", pointer, labelFailure: moved.labelFailure }
      : { outcome: "moved", moveKind: "within_library", pointer };
  }

  public previewAudience(context: DocumentCallContext, folder: FolderRef): Promise<ConnectorResult<AudienceGroup[]>> {
    return this.run("previewAudience", context, "signed-in", async (notes) => {
      if (!GRAPH_ID.test(folder?.driveId ?? "") || !GRAPH_ID.test(folder?.folderItemId ?? "")) throw makeFailure("bad_data", { fieldName: "folder" });
      const graph = this.graphFor(context, "read", notes);
      await checkFolderOpens(graph, folder, "forbidden");
      const groups = new Map<string, AudienceGroup>();
      for (const permission of await graph.listPermissions(folder.driveId, folder.folderItemId)) {
        // Groups only: a user or link permission is never returned (FR-036).
        const group = permission.grantedToV2?.group;
        if (!group || permission.grantedToV2?.user) continue;
        const role = permission.roles.includes("write") || permission.roles.includes("owner") ? "write" : "read";
        const known = groups.get(group.id);
        if (!known || (known.role === "read" && role === "write")) groups.set(group.id, { groupId: group.id, displayName: group.displayName ?? group.id, role });
      }
      return [...groups.values()];
    });
  }

  /**
   * Sets up one scope's library and folders as the hub service identity (FR-008). Outside simulated mode it is refused
   * until the application scope for set-up is approved in the permission register (OI-02): a person sets that in the
   * settings. The service credential goes to folder set-up and nowhere else (ADR-003, C1).
   */
  public setUpScopeFolders(context: ServiceCallContext, scope: string): Promise<ConnectorResult<FolderSetUpReport>> {
    return this.run("setUpScopeFolders", context, "service", async (notes) => {
      if (this.parts.settings.mode !== "simulated" && !this.parts.settings.sitesSelectedApproved) {
        throw makeFailure("forbidden", { details: { message: SET_UP_NOT_APPROVED_MESSAGE } });
      }
      const layoutScope = this.parts.layout.libraryFor(scope);
      if (!layoutScope) throw makeFailure("bad_data", { fieldName: "scope" });
      const credential = this.parts.serviceCredential;
      if (!credential) throw makeFailure("unauthorised");
      const asService = (policy: CallPolicy): GraphOperations =>
        createGraphOperations(this.sender({ token: credential, kind: "application", user: context.identity.reference }, context.requestContext.requestIdentifier, policy, notes));
      const report = await setUpScope({ reads: asService("read"), writes: asService("write"), layout: this.parts.layout }, layoutScope);
      // New folders have new ids: the look-ups are made again on the next call.
      this.directory.forget();
      return report;
    });
  }
}

/** A failure result with the document store's details (the reason of a refusal, or an incomplete move). */
function failureResult(operation: string, failure: DocumentStoreFailure, durationMilliseconds: number, retryCount: number): ConnectorResult<never> {
  const result = createFailureResult({
    operation, category: failure.category, durationMilliseconds, retryCount,
    retryAfterMilliseconds: failure.retryAfterMilliseconds, fieldName: failure.fieldName,
  });
  if (failure.details) (result.error as DocumentStoreError).details = failure.details;
  return result;
}

/** Reads an item; a 404 gives undefined instead of a failure. */
async function readOrMissing(read: () => Promise<GraphDriveItem>): Promise<GraphDriveItem | undefined> {
  try {
    return await read();
  } catch (error) {
    if (isFailure(error) && error.category === "not_found") return undefined;
    throw error;
  }
}

/**
 * The journal a move request carried: undefined when it carried none, "not_this_move" when it names another hub
 * document, another old item or another target folder, else the journal (port contract, "Repeat of a move").
 */
function journalFor(request: MoveRequest, targetFolder: FolderRef): MoveJournalEntry | "not_this_move" | undefined {
  const journal = request.journal;
  if (!journal) return undefined;
  const same = journal.hubDocumentId === request.hubDocumentId
    && journal.from.driveId === request.from.driveId && journal.from.itemId === request.from.itemId
    && journal.targetFolder.driveId === targetFolder.driveId && journal.targetFolder.folderItemId === targetFolder.folderItemId;
  return same ? journal : "not_this_move";
}

const MOVE_STEPS: readonly string[] = ["copy", "apply_label", "remove_old_item", "promote"];

/** Checks a move request's limits before any call (port contract, moveDocument). */
function checkMoveRequest(request: MoveRequest, levels: readonly string[]): void {
  const refuse = (fieldName: string): never => { throw makeFailure("bad_data", { fieldName }); };
  if (typeof request.hubDocumentId !== "string" || !GRAPH_ID.test(request.hubDocumentId)) refuse("hubDocumentId");
  if (!GRAPH_ID.test(request.from?.driveId ?? "") || !GRAPH_ID.test(request.from?.itemId ?? "")) refuse("from");
  if (typeof request.parentNow?.scope !== "string" || !levels.includes(request.parentNow.sensitivity)) refuse("parentNow");
  if (typeof request.target?.scope !== "string" || request.target.scope === "") refuse("target.scope");
  if (!levels.includes(request.target.sensitivity)) refuse("target.sensitivity");
  const journal = request.journal;
  if (journal !== undefined) {
    const wellFormed = typeof journal === "object" && journal !== null && typeof journal.hubDocumentId === "string"
      && typeof journal.from?.driveId === "string" && typeof journal.from?.itemId === "string"
      && typeof journal.targetFolder?.driveId === "string" && typeof journal.targetFolder?.folderItemId === "string"
      && Array.isArray(journal.stepsCompleted) && journal.stepsCompleted.every((step) => MOVE_STEPS.includes(step));
    if (!wellFormed) refuse("journal");
  }
}

function isLabelName(value: unknown): value is string {
  return typeof value === "string" && value.length >= 1 && value.length <= 200;
}

/** Checks a store request's limits before any call and returns its one parent (port contract, storeDocument). */
function checkStoreRequest(request: StoreRequest, levels: readonly string[]): { scope: string; sensitivity: string } {
  const refuse = (fieldName: string): never => { throw makeFailure("bad_data", { fieldName }); };
  if (typeof request.hubDocumentId !== "string" || !UUID.test(request.hubDocumentId)) refuse("hubDocumentId");
  const parent = exactlyOneParent(request.parent);
  if (typeof parent.table !== "string" || parent.table === "" || typeof parent.recordId !== "string" || parent.recordId === "") refuse("parent");
  if (typeof request.target?.scope !== "string" || request.target.scope === "") refuse("target.scope");
  if (!levels.includes(request.target.sensitivity)) refuse("target.sensitivity");
  if (typeof request.fileName !== "string" || !FILE_NAME.test(request.fileName)) refuse("fileName");
  if (typeof request.title !== "string" || request.title.length < 1 || request.title.length > 200) refuse("title");
  if (typeof request.documentType !== "string" || !TYPE_CODE.test(request.documentType)) refuse("documentType");
  if (request.retentionLabelName !== undefined && !isLabelName(request.retentionLabelName)) refuse("retentionLabelName");
  if (typeof request.documentDate !== "string" || !ISO_DATE.test(request.documentDate) || Number.isNaN(Date.parse(request.documentDate))) refuse("documentDate");
  if (!Buffer.isBuffer(request.content) || request.content.length < 1 || request.content.length > MAX_FILE_BYTES) refuse("content");
  return parent;
}

export { TARGET as DOCUMENT_STORE_CONNECTOR_ID };
