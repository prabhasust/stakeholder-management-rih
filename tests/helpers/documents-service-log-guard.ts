// The service-call guard (T078; T-ID-03, T-ID-04; FR-001, FR-008, NFR-SEC-A11; Decision C1).
// It reads the requests the connector itself sent (G4 decision 1), in the order the mock logged them, and names the
// first one that breaks a rule:
// - the hub service identity sends only the folder set-up operations of the port contract;
// - every deleteItem is the user's, and earlier in the same request that user read the item (the delete guard) and
//   made the remove check on the old folder (DS-10).
import type { DocumentsRequestLogEntry } from "../../mocks/document-store/server";

/** The folder set-up operations, the only ones the service identity may send (port contract, `setUpScopeFolders`). */
export const SET_UP_OPERATIONS: ReadonlySet<string> = new Set([
  "listDrives", "createLibrary", "listChildren", "createFolder", "listPermissions", "grantFolderPermission",
]);

/** The fields of a mock log entry the guard reads. */
export type GuardedEntry = Pick<DocumentsRequestLogEntry, "requestId" | "operation" | "tokenKind" | "persona" | "itemId">;

/** Describes the first breach in the log, or gives undefined when there is none. */
export function findServiceCallBreach(log: readonly GuardedEntry[]): string | undefined {
  for (const [index, entry] of log.entries()) {
    const where = `request ${entry.requestId}, ${entry.operation}`;
    if (entry.tokenKind === "service" && !SET_UP_OPERATIONS.has(entry.operation)) {
      return `${where}: the service identity sent a request that is not folder set-up.`;
    }
    if (entry.operation !== "deleteItem") continue;
    if (entry.tokenKind !== "user") return `${where}: a delete not sent as the signed-in user.`;
    // Only what the same user did earlier in the same request counts.
    const before = log.slice(0, index).filter((earlier) => earlier.requestId === entry.requestId && earlier.tokenKind === "user" && earlier.persona === entry.persona);
    if (!before.some((earlier) => earlier.operation === "listPermissions")) {
      return `${where}: no remove check (listPermissions) by the same user before the delete.`;
    }
    if (!before.some((earlier) => earlier.operation === "getItem" && earlier.itemId === entry.itemId)) {
      return `${where}: no read of the same item by the same user before the delete.`;
    }
  }
  return undefined;
}

/** Throws on the first breach, naming it. */
export function checkServiceCalls(log: readonly GuardedEntry[]): void {
  const breach = findServiceCallBreach(log);
  if (breach) throw new Error(`Service-call guard: ${breach}`);
}
