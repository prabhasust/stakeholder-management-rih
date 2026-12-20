// The F-009 documents world (T039, T040, T052): F-007's real documents gateway in front of a document store that
// answers as the documents mock does on a delegated token that still holds the old scope (research R-10). It returns
// every document it is asked for, so whatever the user is refused, the gateway refused, on the confirmed groups.
// The store counts every CON-05 call, so "0 CON-05 calls" is observable. The access settings are read through the
// change world's records store, as the gateway reads them in the hub. Synthetic data only.
import { randomUUID } from "node:crypto";
import type {
  DocumentCallContext, DocumentPointer, DocumentStorePort, FolderRef, SensitivityLevel,
} from "../../connectors/document-store/port";
import { createSuccessResult, createFailureResult } from "../../connectors/shared/result";
import { createDocumentsGateway, type UserDocuments } from "../../services/bff/src/documents/documents-gateway";
import { createRecordsGateway } from "../../services/bff/src/records/records-gateway";
import type { AuthOutcome } from "../../services/bff/src/auth/auth-decision";
import type { ChangeWorld, TeamScope } from "./f009-change-world";

const SCOPES: readonly TeamScope[] = ["network", "retail-facing"];
const LEVELS: readonly SensitivityLevel[] = ["general", "sensitive", "restricted"];

/** One CON-05 call: the operation and the groups the gateway passed on. */
export interface StoreCall { operation: string; groups: readonly string[] }

export class StaleTokenDocumentStore {
  readonly calls: StoreCall[] = [];
  readonly folders: FolderRef[] = [];
  readonly documents: DocumentPointer[] = [];

  constructor() {
    for (const scope of SCOPES) {
      for (const sensitivity of LEVELS) {
        const folder: FolderRef = { scope, sensitivity, driveId: `drive-${scope}`, folderItemId: `folder-${scope}-${sensitivity}` };
        this.folders.push(folder);
        this.documents.push({
          ref: { driveId: folder.driveId, itemId: `item-${scope}-${sensitivity}` },
          title: `Synthetic ${scope} ${sensitivity} document`,
          webUrl: `https://sharepoint.invalid/${scope}/${sensitivity}`,
          documentType: null, documentDate: "2026-11-02", folder,
          sensitivityLabelId: null, labelCheck: "matches",
        });
      }
    }
  }

  private note(operation: string, context: DocumentCallContext): void {
    this.calls.push({ operation, groups: context.userGroups ?? [] });
  }

  port(): DocumentStorePort {
    const ok = createSuccessResult;
    const missing = (operation: string) => createFailureResult({ operation, category: "not_found", durationMilliseconds: 0, retryCount: 0 });
    const findDocument = (itemId: string) => this.documents.find((document) => document.ref.itemId === itemId);
    const refused = (operation: string) => async () => createFailureResult({ operation, category: "forbidden", durationMilliseconds: 0, retryCount: 0 });
    return {
      health: async () => ok({ operation: "health", value: { status: "ok" as const, mode: "simulated" } }),
      capabilities: () => ok({ operation: "capabilities", value: [] }),
      listFolders: async (context, scope) => {
        this.note("listFolders", context);
        return ok({ operation: "listFolders", value: this.folders.filter((folder) => scope === undefined || folder.scope === scope) });
      },
      listDocuments: async (context, folder) => {
        this.note("listDocuments", context);
        return ok({ operation: "listDocuments", value: { documents: this.documents.filter((document) => document.folder.folderItemId === folder.folderItemId) } });
      },
      readDocumentDetails: async (context, ref) => {
        this.note("readDocumentDetails", context);
        const found = findDocument(ref.itemId);
        return found ? ok({ operation: "readDocumentDetails", value: found }) : missing("readDocumentDetails");
      },
      downloadDocument: async (context, ref) => {
        this.note("downloadDocument", context);
        const found = findDocument(ref.itemId);
        return found
          ? ok({ operation: "downloadDocument", value: { bytes: Buffer.from(found.title), contentType: "text/plain", fileName: `${ref.itemId}.txt` } })
          : missing("downloadDocument");
      },
      previewAudience: async (context) => {
        this.note("previewAudience", context);
        return ok({ operation: "previewAudience", value: [] });
      },
      storeDocument: refused("storeDocument"),
      moveDocument: refused("moveDocument"),
      setUpScopeFolders: refused("setUpScopeFolders"),
      relabelDocument: refused("relabelDocument"),
    };
  }

  /** The documents in these scopes and levels, as item ids. */
  idsIn(scopes: readonly string[], levels: readonly string[] = LEVELS): string[] {
    return this.documents.filter((document) => scopes.includes(document.folder.scope) && levels.includes(document.folder.sensitivity))
      .map((document) => document.ref.itemId).sort();
  }
}

/** What one token reaches through the gateway: listed in every folder, and opened and downloaded by direct link. */
export interface DocumentReach {
  listed: string[];
  opened: string[];
  downloaded: string[];
  /** The category each direct link that was refused got. */
  refusals: string[];
  refused?: AuthOutcome;
}

/**
 * The gateway for this token, on the groups the backend confirmed, or the backend's refusal. The gateway is F-007's
 * own; its records gateway is the change world's records store, where the access settings are.
 */
export async function documentsFor(world: ChangeWorld, store: StaleTokenDocumentStore, token: string): Promise<{ documents: UserDocuments } | { refused: AuthOutcome }> {
  const asked = await world.recordsFor(token);
  if ("refused" in asked) return { refused: asked.refused };
  const gateway = createDocumentsGateway({
    documents: store.port(),
    records: createRecordsGateway(world.accessWorld.store.port()),
    sendSecurityEvent: () => undefined,
    raiseAlert: () => undefined,
  });
  const claims = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString("utf8")) as { oid: string; groups: string[] };
  return {
    documents: gateway.forUser({
      reference: claims.oid, token: `test-only-token-${claims.oid}`, groups: claims.groups, confirmedGroups: asked.confirmedGroups,
    }, randomUUID()),
  };
}

/** Lists every folder's documents and opens and downloads every document by its reference. */
export async function documentReach(world: ChangeWorld, store: StaleTokenDocumentStore, token: string): Promise<DocumentReach> {
  const asked = await documentsFor(world, store, token);
  if ("refused" in asked) return { listed: [], opened: [], downloaded: [], refusals: [], refused: asked.refused };
  const { documents } = asked;
  const listed: string[] = [];
  const opened: string[] = [];
  const downloaded: string[] = [];
  const refusals: string[] = [];
  for (const folder of store.folders) {
    const page = await documents.listDocuments(folder);
    if (page.status === "success") listed.push(...page.value.documents.map((document) => document.ref.itemId));
  }
  for (const document of store.documents) {
    const details = await documents.readDocumentDetails(document.ref);
    if (details.status === "success") opened.push(document.ref.itemId);
    else refusals.push(details.error.category);
    const content = await documents.downloadDocument(document.ref);
    if (content.status === "success") downloaded.push(document.ref.itemId);
    else refusals.push(content.error.category);
  }
  return { listed: listed.sort(), opened: opened.sort(), downloaded: downloaded.sort(), refusals };
}
