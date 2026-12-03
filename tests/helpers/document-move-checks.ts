// What the move tests read after a move (T-MOV-01 to T-MOV-13): where the file can be reached, by every route the hub
// has, and which Graph calls a move made, in order, from the mock's request log. Every check reads what a caller sees
// or what the mock holds; nothing reaches into the connector.
import { vi } from "vitest";
import type { DocumentRef, MoveRequest, SensitivityLevel } from "../../connectors/document-store/port";
import type { DocumentsRequestLogEntry } from "../../mocks/document-store/server";
import { newRequestId, storeRequestFor, type ConnectorHarness } from "./document-store-harness";

/** Look-ups a move makes to find ids; the order tests leave them out and compare the rest. */
const LOOK_UPS = new Set(["listDrives", "getItemByPath", "listChildren"]);

export interface StoredForMove {
  hubDocumentId: string;
  ref: DocumentRef;
  scope: string;
  sensitivity: SensitivityLevel;
}

/** Stores a small file as a persona in a folder, ready to be moved. */
export async function storeForMove(
  harness: ConnectorHarness, personaId: string, scope: string, sensitivity: SensitivityLevel, requestIdentifier?: string,
): Promise<StoredForMove> {
  const request = storeRequestFor(scope, sensitivity);
  const result = await harness.connector.storeDocument(harness.as(personaId, requestIdentifier), request);
  if (result.status !== "success") throw new Error(`The file could not be stored for the move test: ${result.error.category}.`);
  return { hubDocumentId: request.hubDocumentId, ref: result.value.pointer.ref, scope, sensitivity };
}

/** A move request for a stored file to a target whose parent now has the same scope and level. */
export function moveRequestFor(stored: StoredForMove, scope: string, sensitivity: SensitivityLevel, overrides: Partial<MoveRequest> = {}): MoveRequest {
  return {
    hubDocumentId: stored.hubDocumentId,
    from: stored.ref,
    parentNow: { scope, sensitivity },
    target: { scope, sensitivity },
    ...overrides,
  };
}

/** The mock-log entries of one request id. */
export function entriesOf(harness: ConnectorHarness, requestIdentifier: string): DocumentsRequestLogEntry[] {
  return harness.log().filter((entry) => entry.requestId === requestIdentifier);
}

/** The Graph operations one request id made, in order, without the id look-ups. */
export function operationsOf(harness: ConnectorHarness, requestIdentifier: string): string[] {
  return entriesOf(harness, requestIdentifier).filter((entry) => !LOOK_UPS.has(entry.operation)).map((entry) => entry.operation);
}

export interface HeldFile {
  id: string;
  driveId: string;
  /** Where the mock holds it: `scope/level`, with `staged:` in front when it is inside that folder's `_srih-move`. */
  place: string;
}

/** The files the mock holds whose name starts with the hub document id (the old item, the staged copy, the new item). */
export function filesOf(harness: ConnectorHarness, hubDocumentId: string): HeldFile[] {
  const store = harness.store();
  return [...store.files.values()]
    .filter((file) => file.name.startsWith(`${hubDocumentId}--`))
    .map((file) => {
      const level = store.permissionFolderOf(file.parentId)?.level ?? "unknown";
      const scope = store.drives.get(file.driveId)?.scope ?? "unknown";
      const staged = store.folders.get(file.parentId)?.isStaging === true;
      return { id: file.id, driveId: file.driveId, place: `${staged ? "staged:" : ""}${scope}/${level}` };
    });
}

/**
 * Where a viewer reaches the file by any route: the folder list, the details, the download, or the direct link (the
 * reference a link names, which opens the details). Each answer is the place (`scope/level`, or `staged:scope/level`)
 * where the mock holds the item that came back. A staged copy is tried too: it must come back by no route.
 */
export async function reachablePlaces(
  harness: ConnectorHarness,
  hubDocumentId: string,
  folders: ReadonlyArray<{ scope: string; sensitivity: SensitivityLevel }>,
  viewer = "SEED-USER-004",
): Promise<string[]> {
  const found = new Set<string>();
  const files = filesOf(harness, hubDocumentId);
  const placeOf = new Map(files.map((file) => [file.id, file.place]));
  for (const folder of folders) {
    const listed = await harness.connector.listDocuments(harness.as(viewer, newRequestId("probe")), harness.folder(folder.scope, folder.sensitivity), { size: 100 });
    if (listed.status !== "success") continue;
    for (const document of listed.value.documents) {
      const place = placeOf.get(document.ref.itemId);
      if (place) found.add(place);
    }
  }
  for (const file of files) {
    const ref = { driveId: file.driveId, itemId: file.id };
    const details = await harness.connector.readDocumentDetails(harness.as(viewer, newRequestId("probe")), ref);
    if (details.status === "success") found.add(file.place);
    const download = await harness.connector.downloadDocument(harness.as(viewer, newRequestId("probe")), ref);
    if (download.status === "success") found.add(file.place);
  }
  return [...found].sort();
}

/**
 * After a move that failed until its budget ended, the connector's breaker may be open (FR-010). Under fake time this
 * moves the clock past the breaker's 30,000 ms and lets one health read close it, so the probe that follows is not
 * refused by the breaker. Call it before going back to real time: real time is earlier than the fake clock.
 */
export async function letBreakerClose(harness: ConnectorHarness): Promise<void> {
  await vi.advanceTimersByTimeAsync(30_000);
  await harness.connector.health();
}

/** The `at` times of one operation in a request's log entries, as waits between tries. */
export function waitsBetween(entries: readonly DocumentsRequestLogEntry[], operation: string): number[] {
  const times = entries.filter((entry) => entry.operation === operation).map((entry) => entry.at);
  return times.slice(1).map((time, index) => time - times[index]);
}
