// The access checks the connector makes before it writes anything (FR-003, FR-005, FR-006; data-model §5):
//   DS-04  the folder check comes first, made as the user: a folder they may not open, or one that does not exist,
//          is "not allowed" on a store, a move and a preview, and "not found" on a read, so no answer says which
//   DS-03  the target folder's scope and level equal the parent's, and there is exactly one parent
//   DS-05  a move needs the user to open both the old and the target folder
//   DS-10  the remove check: a move needs the user to be allowed to remove items from the old folder
// Real SharePoint has no rule for DS-03, DS-04 and DS-05, so the connector makes them; SharePoint (and the mock) still
// apply their own folder permissions to every request.
import { isFailure, makeFailure, type DocumentStoreFailure } from "./failure";
import type { FolderDirectory } from "./folder-directory";
import type { GraphOperations, GraphPermission } from "./graph-operations";
import type { FolderRef, ParentRecord, SensitivityLevel } from "./port";

/** The answer to a folder the user may not open: forbidden for a write or a preview, not_found for a read. */
export type RefusalKind = "forbidden" | "not_found";

/** The message of a refused remove check (port contract). */
export const REMOVE_NOT_PERMITTED_MESSAGE = "not permitted: you may not remove this file from its current folder";

const refusal = (kind: RefusalKind): DocumentStoreFailure => makeFailure(kind);

/**
 * The folder check, as the user: finds the folder of a scope and level and reads it. A folder the user may not open
 * and a folder that does not exist get the same refusal (DS-04, DS-09).
 */
export async function openFolder(graph: GraphOperations, directory: FolderDirectory, scope: string, sensitivity: SensitivityLevel, kind: RefusalKind): Promise<FolderRef> {
  const folder = await directory.folderOf(graph, scope, sensitivity);
  if (!folder) throw refusal(kind);
  await checkFolderOpens(graph, folder, kind);
  return folder;
}

/** Reads a folder the caller names, as the user; a hidden or missing folder gets the refusal of `kind`. */
export async function checkFolderOpens(graph: GraphOperations, folder: FolderRef, kind: RefusalKind): Promise<void> {
  try {
    const item = await graph.getItem(folder.driveId, folder.folderItemId);
    if (!item.folder) throw refusal(kind);
  } catch (error) {
    if (isFailure(error) && error.category === "not_found") throw refusal(kind);
    throw error;
  }
}

/** DS-03: exactly one parent. A list is accepted only to refuse it when it holds none or more than one. */
export function exactlyOneParent(parent: ParentRecord | readonly ParentRecord[] | undefined): ParentRecord {
  const parents = Array.isArray(parent) ? parent : parent === undefined ? [] : [parent];
  if (parents.length !== 1) throw makeFailure("bad_data", { fieldName: "parent" });
  return parents[0] as ParentRecord;
}

/** DS-03: the target's scope and level equal the parent's; the field that differs is named. */
export function checkTargetMatchesParent(parent: { scope: string; sensitivity: string }, target: { scope: string; sensitivity: string }): void {
  if (parent.scope !== target.scope) throw makeFailure("bad_data", { fieldName: "target.scope" });
  if (parent.sensitivity !== target.sensitivity) throw makeFailure("bad_data", { fieldName: "target.sensitivity" });
}

/**
 * DS-10, the remove check: true when a `write` or `owner` permission on the folder is held by one of the user's
 * groups (the token's `groups` claim). **Proposal**, [Confirm] DEC-F007-11: nested groups and group overage are not
 * read here.
 */
export function groupsMayRemove(permissions: readonly GraphPermission[], userGroups: readonly string[]): boolean {
  return permissions.some((permission) => {
    const groupId = permission.grantedToV2?.group?.id;
    const writes = permission.roles.includes("write") || permission.roles.includes("owner");
    return writes && groupId !== undefined && userGroups.includes(groupId);
  });
}

/** Reads the old folder's permissions as the user and refuses the move if the user may not remove from it (DS-10). */
export async function checkMayRemove(graph: GraphOperations, oldFolder: { driveId: string; folderItemId: string }, userGroups: readonly string[]): Promise<void> {
  const permissions = await graph.listPermissions(oldFolder.driveId, oldFolder.folderItemId);
  if (!groupsMayRemove(permissions, userGroups)) {
    throw makeFailure("forbidden", { details: { reason: "remove_not_permitted", message: REMOVE_NOT_PERMITTED_MESSAGE } });
  }
}
