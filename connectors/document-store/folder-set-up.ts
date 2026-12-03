// Folder set-up for one scope, as the hub service identity (FR-008, FR-037; ADR-003). It is the only part of the
// connector that is given the service credential, and it is safe to run again:
//   - it creates only what is missing: the scope's library, one folder per level, each folder's `_srih-move`
//     sub-folder, and the level's one group on a folder it has just created;
//   - it never changes a permission that is already there: a folder held by another group, or by more than its one
//     group, is reported as drift for a person to look at.
// Scopes, folder names and groups come from the layout setting, so a scope added there is set up with no code change.
import type { FolderLayout, LayoutScope } from "./folder-layout";
import type { GraphDriveItem, GraphOperations } from "./graph-operations";
import type { DriftItem, FolderRef, FolderSetUpReport, SensitivityLevel } from "./port";

/** The size of one page when a library's root or a folder is read; set-up folders hold a handful of children. */
const PAGE_SIZE = 100;

export interface FolderSetUpParts {
  /** Graph as the service, with the read retry, for the look-ups. */
  reads: GraphOperations;
  /** Graph as the service, with the write retry, for what set-up creates. */
  writes: GraphOperations;
  layout: FolderLayout;
}

/** Sets up one scope from the layout setting and reports what it created, what was already there, and drift. */
export async function setUpScope(parts: FolderSetUpParts, scope: LayoutScope): Promise<FolderSetUpReport> {
  const report: FolderSetUpReport = { layoutVersion: parts.layout.version, created: [], unchanged: [], drift: [] };
  const { driveId, isNew } = await libraryOf(parts, scope);
  const rootChildren = isNew ? [] : await childrenOf(parts.reads, driveId, "root");

  for (const level of parts.layout.levels as SensitivityLevel[]) {
    const layoutFolder = parts.layout.folderFor(scope.scope, level);
    if (!layoutFolder) continue;
    const where = { scope: scope.scope, sensitivity: level };
    const found = rootChildren.find((child) => child.folder && child.name === layoutFolder.folderName);

    if (!found) {
      // A missing folder in a library that was already there is drift: someone removed it. It is made again.
      if (!isNew) report.drift.push({ kind: "folder_missing", folder: where, expected: layoutFolder.folderName, found: "none" });
      const made = await parts.writes.createFolder(driveId, "root", layoutFolder.folderName);
      await parts.writes.createFolder(driveId, made.id, parts.layout.stagingFolderName);
      await parts.writes.grantFolderPermission(driveId, made.id, layoutFolder.groupId, "write");
      report.created.push(folderRef(where, driveId, made.id));
      continue;
    }

    const folder = folderRef(where, driveId, found.id);
    const children = await childrenOf(parts.reads, driveId, found.id);
    if (!children.some((child) => child.folder && child.name === parts.layout.stagingFolderName)) {
      report.drift.push({ kind: "staging_folder_missing", folder: where, expected: parts.layout.stagingFolderName, found: "none" });
      await parts.writes.createFolder(driveId, found.id, parts.layout.stagingFolderName);
    }
    report.drift.push(...await permissionDrift(parts.reads, folder, layoutFolder.groupId));
    report.unchanged.push(folder);
  }
  return report;
}

/** The scope's library: found by its name among the site's drives, or created when it is missing. */
async function libraryOf(parts: FolderSetUpParts, scope: LayoutScope): Promise<{ driveId: string; isNew: boolean }> {
  const drive = (await parts.reads.listDrives(parts.layout.siteId)).find((candidate) => candidate.name === scope.libraryName);
  if (drive) return { driveId: drive.id, isNew: false };
  return { driveId: (await parts.writes.createLibrary(parts.layout.siteId, scope.libraryName)).driveId, isNew: true };
}

async function childrenOf(reads: GraphOperations, driveId: string, folderId: string): Promise<GraphDriveItem[]> {
  return (await reads.listChildren(driveId, folderId, PAGE_SIZE)).items;
}

/**
 * What differs from "held by its one group, with write": the expected group missing (`group_differs`, naming who holds
 * it instead), or any other group or user holding it as well (`extra_permission`). Nothing is changed.
 */
async function permissionDrift(reads: GraphOperations, folder: FolderRef, groupId: string): Promise<DriftItem[]> {
  const where = { scope: folder.scope, sensitivity: folder.sensitivity };
  const holders = (await reads.listPermissions(folder.driveId, folder.folderItemId))
    .filter((permission) => permission.inheritedFrom?.id === undefined)
    .map((permission) => permission.grantedToV2?.group?.id ?? permission.grantedToV2?.user?.id ?? permission.id);
  if (!holders.includes(groupId)) return [{ kind: "group_differs", folder: where, expected: groupId, found: holders.join(",") || "none" }];
  return holders.filter((holder) => holder !== groupId).map((holder) => ({ kind: "extra_permission" as const, folder: where, expected: groupId, found: holder }));
}

function folderRef(where: { scope: string; sensitivity: SensitivityLevel }, driveId: string, folderItemId: string): FolderRef {
  return { ...where, driveId, folderItemId };
}
