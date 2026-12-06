// Finds the SharePoint ids of the hub's folders from the folder layout setting (FR-003, FR-037). Graph ids are
// opaque, so a library is found by its name among the site's drives, and a folder by its name in the library's root.
// Every look-up is made as the caller, so a caller only finds what they may see. Only ids are kept between calls,
// never an access decision: the folder check (access-checks.ts) reads the folder as the caller every time.
import type { FolderLayout } from "./folder-layout";
import type { GraphDriveItem, GraphOperations } from "./graph-operations";
import { isFailure } from "./failure";
import type { FolderRef, SensitivityLevel } from "./port";

/** Where an item sits, as the hub reads it: a sensitivity folder, a staging folder, or somewhere the hub does not use. */
export type ItemPlace =
  | { kind: "level-folder"; folder: FolderRef }
  | { kind: "staging-folder"; folder: FolderRef }
  | { kind: "elsewhere" };

const isMissing = (error: unknown): boolean => isFailure(error) && error.category === "not_found";

export class FolderDirectory {
  private readonly driveOfScope = new Map<string, string>();
  private readonly scopeOfDrive = new Map<string, string>();
  private readonly folderIds = new Map<string, string>();

  public constructor(private readonly layout: FolderLayout) {}

  /** Forgets every id, after folder set-up has made new folders. */
  public forget(): void {
    this.driveOfScope.clear();
    this.scopeOfDrive.clear();
    this.folderIds.clear();
  }

  private async learnDrives(graph: GraphOperations): Promise<void> {
    for (const drive of await graph.listDrives(this.layout.siteId)) {
      const scope = this.layout.scopes.find((entry) => entry.libraryName === drive.name)?.scope;
      if (!scope) continue;
      this.driveOfScope.set(scope, drive.id);
      this.scopeOfDrive.set(drive.id, scope);
    }
  }

  /** The drive id of a scope's library, or undefined when the caller cannot see it (or it does not exist). */
  public async driveIdOf(graph: GraphOperations, scope: string): Promise<string | undefined> {
    if (!this.layout.libraryFor(scope)) return undefined;
    if (!this.driveOfScope.has(scope)) await this.learnDrives(graph);
    return this.driveOfScope.get(scope);
  }

  /** The scope of a drive, or undefined for a drive that is not one of the layout's libraries. */
  public async scopeOf(graph: GraphOperations, driveId: string): Promise<string | undefined> {
    if (!this.scopeOfDrive.has(driveId)) await this.learnDrives(graph);
    return this.scopeOfDrive.get(driveId);
  }

  /** The folder of a scope and level, or undefined when the caller cannot see it or it does not exist. */
  public async folderOf(graph: GraphOperations, scope: string, sensitivity: SensitivityLevel): Promise<FolderRef | undefined> {
    const layoutFolder = this.layout.folderFor(scope, sensitivity);
    if (!layoutFolder) return undefined;
    const driveId = await this.driveIdOf(graph, scope);
    if (!driveId) return undefined;
    const key = `${scope}/${sensitivity}`;
    let folderItemId = this.folderIds.get(key);
    if (!folderItemId) {
      try {
        folderItemId = (await graph.getItemByPath(driveId, "root", layoutFolder.folderName)).id;
      } catch (error) {
        if (isMissing(error)) return undefined;
        throw error;
      }
      this.folderIds.set(key, folderItemId);
    }
    return { scope, sensitivity, driveId, folderItemId };
  }

  /** The `_srih-move` sub-folder of a folder (ADR-004), or undefined when it is missing. */
  public async stagingOf(graph: GraphOperations, folder: FolderRef): Promise<GraphDriveItem | undefined> {
    try {
      return await graph.getItemByPath(folder.driveId, folder.folderItemId, this.layout.stagingFolderName);
    } catch (error) {
      if (isMissing(error)) return undefined;
      throw error;
    }
  }

  /**
   * Where an item sits, read from its `parentReference` (data-model §9): its drive gives the scope, and the folder
   * names on its path give the level and whether it is inside a staging folder (DS-07).
   */
  public async placeOf(graph: GraphOperations, item: GraphDriveItem): Promise<ItemPlace> {
    const driveId = item.parentReference.driveId;
    const scope = await this.scopeOf(graph, driveId);
    const names = (item.parentReference.path ?? "").split("root:")[1]?.split("/").filter((name) => name !== "").map(decodeURIComponent) ?? [];
    if (!scope || names.length === 0 || names.length > 2) return { kind: "elsewhere" };
    const level = this.layout.levels.find((candidate) => this.layout.folderFor(scope, candidate)?.folderName === names[0]) as SensitivityLevel | undefined;
    if (!level) return { kind: "elsewhere" };
    if (names.length === 2) {
      if (names[1] !== this.layout.stagingFolderName) return { kind: "elsewhere" };
      const levelFolder = await this.folderOf(graph, scope, level);
      return levelFolder ? { kind: "staging-folder", folder: levelFolder } : { kind: "elsewhere" };
    }
    const folderItemId = item.parentReference.id ?? "";
    this.folderIds.set(`${scope}/${level}`, folderItemId);
    return { kind: "level-folder", folder: { scope, sensitivity: level, driveId, folderItemId } };
  }
}
