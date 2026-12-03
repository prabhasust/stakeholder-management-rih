// Exactly-once store (FR-010; research R-04, DEC-F007-06). A file is named `{hubDocumentId}--{fileName}` and uploaded
// with `conflictBehavior=fail`, so a second upload of the same document is refused with 409 instead of making a
// second file. On that 409 the file already there is read: when it holds the same bytes (same size and quickXorHash),
// an earlier attempt stored it and this call succeeds; otherwise it is a different file with the same name: conflict.
import { isFailure, makeFailure } from "./failure";
import type { GraphDriveItem, GraphOperations } from "./graph-operations";
import { quickXorHash } from "./quick-xor-hash";

/** True when the stored item holds exactly these bytes. */
export function holdsSameContent(item: GraphDriveItem, bytes: Buffer): boolean {
  return item.size === bytes.length && item.file?.hashes?.quickXorHash === quickXorHash(bytes);
}

/** Uploads the file once; returns the item stored now or by an earlier attempt. */
export async function storeOnce(graph: GraphOperations, folder: { driveId: string; folderItemId: string }, graphName: string, bytes: Buffer): Promise<GraphDriveItem> {
  try {
    return await graph.uploadSmallFile(folder.driveId, folder.folderItemId, graphName, bytes);
  } catch (error) {
    if (!isFailure(error) || error.category !== "conflict") throw error;
  }
  const existing = await graph.getItemByPath(folder.driveId, folder.folderItemId, graphName);
  if (holdsSameContent(existing, bytes)) return existing;
  throw makeFailure("conflict");
}
