// What the documents mock holds for one run (mock-specification.md "State per run"): one site, one drive per scope, a
// folder per sensitivity level with its `_srih-move` sub-folder, the files of the seed, folder permissions, copy monitors
// and a change sequence for getDelta. All in memory; a reset builds the store again from the seed (SIM-MCK-06).
// The store keeps the data; who may do what is in access-rules.ts.
import { randomBytes } from "node:crypto";
import type { FolderLayout } from "../../connectors/document-store/folder-layout";
import { quickXorHash } from "../../connectors/document-store/quick-xor-hash";
import { documentFileText } from "../../data/synthetic/documents-seed";
import type { MockSeed } from "../shared/seed-loader";

const DAY = 24 * 60 * 60 * 1000;
export const ROOT_ID = "root";
export const STAGING_FOLDER_NAME = "_srih-move";

export interface StoredDrive {
  id: string;
  scope: string;
  name: string;
}

export interface FolderPermission {
  id: string;
  role: "read" | "write";
  groupId: string;
}

export interface StoredFolder {
  id: string;
  driveId: string;
  name: string;
  parentId: string;
  /** The sensitivity folder this folder is, or sits in; undefined for a folder made outside the layout. */
  level: string | undefined;
  isStaging: boolean;
  createdAt: number;
  /** Set on a sensitivity folder and on a folder made by folder set-up; a staging folder inherits its parent's. */
  permissions: FolderPermission[];
}

export interface StoredFile {
  id: string;
  driveId: string;
  parentId: string;
  name: string;
  bytes: Buffer;
  createdAt: number;
  modifiedAt: number;
  sensitivityLabelId: string | undefined;
  /** The file's SharePoint list item fields (`listItem.fields`), set by updateListItemFields; undefined until then. */
  listItemFields?: Record<string, string | number | boolean>;
  /** The change sequence number of the last change, for getDelta. */
  changedAt: number;
}

export interface CopyMonitor {
  id: string;
  sourceId: string;
  targetDriveId: string;
  targetFolderId: string;
  name: string;
  startedAt: number;
  /** The new item, once the copy is complete. */
  resultId: string | undefined;
}

export interface DownloadAddress {
  id: string;
  fileId: string;
  expiresAt: number;
}

// A seed document item as the documents seed contract gives it (data-model §6).
interface SeedDocument {
  itemId: string;
  scope: string;
  sensitivity: string;
  graphItemId?: string;
  fileName?: string;
  sensitivityLabelId?: string;
  dateOffset?: number;
  mockSeedForm: Record<string, unknown>;
}

const isFixture = (record: SeedDocument): boolean => typeof record.mockSeedForm.faultFixtureId === "string";

/** A random id Graph would accept (letters, digits, `!`, `_`, `-`). */
export function newItemId(prefix: string): string {
  return `${prefix}-${randomBytes(8).toString("hex")}`;
}

export class DocumentsStore {
  public readonly siteId: string;
  public readonly drives = new Map<string, StoredDrive>();
  public readonly folders = new Map<string, StoredFolder>();
  public readonly files = new Map<string, StoredFile>();
  public readonly monitors = new Map<string, CopyMonitor>();
  public readonly downloads = new Map<string, DownloadAddress>();
  /** The malformed body of the `bad_data` fault and the item the `duplicate` fault repeats (SYN 9.6 fixtures). */
  public readonly malformedPayload: string;
  public readonly duplicateOfItemId: string | undefined;
  public readonly seedPackVersion: string;
  private changeSequence = 0;

  public constructor(seed: MockSeed, simulationNow: Date, public readonly layout: FolderLayout) {
    this.siteId = layout.siteId;
    this.seedPackVersion = seed.packVersion ?? "";
    const now = simulationNow.getTime();
    for (const scope of layout.scopes) this.addScope(scope.scope, scope.libraryName, now);

    const records = (seed.records ?? []) as readonly SeedDocument[];
    const fixtures = records.filter(isFixture);
    this.malformedPayload = String(fixtures.find((fixture) => fixture.mockSeedForm.fault === "malformed")?.mockSeedForm.payload ?? "{");
    const duplicateOf = fixtures.find((fixture) => fixture.mockSeedForm.fault === "duplicate")?.mockSeedForm.duplicateOf;
    this.duplicateOfItemId = typeof duplicateOf === "string" ? `sim-${duplicateOf}` : undefined;

    for (const record of records.filter((item) => !isFixture(item))) {
      const folder = this.levelFolder(`drive-${record.scope}`, record.sensitivity);
      if (!folder) continue;
      // The seed's offsets are whole days from T; T is the run's time (SYN-SEED-03, SYN-TIM-01).
      const createdAt = now + (record.dateOffset ?? 0) * DAY;
      const bytes = Buffer.from(documentFileText(record.mockSeedForm), "utf8");
      this.addFile({
        id: record.graphItemId ?? `sim-${record.itemId}`,
        driveId: folder.driveId,
        parentId: folder.id,
        name: record.fileName ?? `${record.itemId}.txt`,
        bytes,
        createdAt,
        modifiedAt: createdAt,
        sensitivityLabelId: record.sensitivityLabelId,
      });
    }
  }

  /** A library for a scope, with one folder per level, each with its staging sub-folder and the level's write group. */
  private addScope(scope: string, libraryName: string, now: number): void {
    const driveId = `drive-${scope}`;
    this.drives.set(driveId, { id: driveId, scope, name: libraryName });
    for (const level of this.layout.levels) {
      const layoutFolder = this.layout.folderFor(scope, level);
      if (!layoutFolder) continue;
      const id = `folder-${scope}-${level}`;
      this.folders.set(id, {
        id, driveId, name: layoutFolder.folderName, parentId: ROOT_ID, level, isStaging: false, createdAt: now,
        permissions: [{ id: `perm-${id}-write`, role: "write", groupId: layoutFolder.groupId }],
      });
      const stagingId = `${id}-move`;
      this.folders.set(stagingId, {
        id: stagingId, driveId, name: STAGING_FOLDER_NAME, parentId: id, level, isStaging: true, createdAt: now, permissions: [],
      });
    }
  }

  private nextChange(): number {
    this.changeSequence += 1;
    return this.changeSequence;
  }

  public currentChange(): number {
    return this.changeSequence;
  }

  /** The sensitivity folder of a drive and level. */
  public levelFolder(driveId: string, level: string): StoredFolder | undefined {
    return [...this.folders.values()].find((folder) => folder.driveId === driveId && folder.level === level && !folder.isStaging && folder.parentId === ROOT_ID);
  }

  /** The folder whose permissions apply to an item: the sensitivity folder it is in, or the folder itself. */
  public permissionFolderOf(parentId: string): StoredFolder | undefined {
    let folder = this.folders.get(parentId);
    while (folder?.isStaging) folder = this.folders.get(folder.parentId);
    return folder;
  }

  public file(id: string): StoredFile | undefined {
    return this.files.get(id);
  }

  /**
   * Told of each file made during the run (an upload or a finished copy), not of the seeded ones. The server uses it
   * so the SYS-010 mock of the same run knows the new item and can label it (F-007 T099).
   */
  public onFileAdded: ((file: StoredFile) => void) | undefined;

  public addFile(file: Omit<StoredFile, "changedAt">): StoredFile {
    const stored = { ...file, changedAt: this.nextChange() };
    this.files.set(stored.id, stored);
    this.onFileAdded?.(stored);
    return stored;
  }

  public childrenOf(driveId: string, parentId: string): Array<StoredFolder | StoredFile> {
    const folders = [...this.folders.values()].filter((folder) => folder.driveId === driveId && folder.parentId === parentId);
    const files = [...this.files.values()].filter((file) => file.driveId === driveId && file.parentId === parentId);
    return [...folders, ...files];
  }

  public findChild(driveId: string, parentId: string, name: string): StoredFolder | StoredFile | undefined {
    return this.childrenOf(driveId, parentId).find((item) => item.name === name);
  }

  /** Moves a file to another folder of the same drive; the id stays the same (Graph PATCH parentReference). */
  public moveFile(file: StoredFile, parentId: string, now: number): StoredFile {
    file.parentId = parentId;
    file.modifiedAt = now;
    file.changedAt = this.nextChange();
    return file;
  }

  /** Sets a file's list item fields; a field already there with another name is kept, as Graph's PATCH does. */
  public setListItemFields(file: StoredFile, fields: Record<string, string | number | boolean>, now: number): StoredFile {
    file.listItemFields = { ...file.listItemFields, ...fields };
    file.modifiedAt = now;
    file.changedAt = this.nextChange();
    return file;
  }

  public removeFile(id: string): void {
    this.files.delete(id);
  }

  public addFolder(driveId: string, parentId: string, name: string, now: number): StoredFolder {
    const parentLevel = this.folders.get(parentId)?.level;
    const folder: StoredFolder = { id: newItemId("folder"), driveId, name, parentId, level: parentLevel, isStaging: false, createdAt: now, permissions: [] };
    this.folders.set(folder.id, folder);
    return folder;
  }

  /** A document library made by folder set-up (createLibrary): a new drive with an empty root. */
  public addLibrary(displayName: string): StoredDrive {
    const id = newItemId("drive");
    const drive = { id, scope: "", name: displayName };
    this.drives.set(id, drive);
    return drive;
  }

  /** Gives a group a role on a folder; the same group and role twice is one permission. */
  public grant(folder: StoredFolder, groupId: string, role: "read" | "write"): FolderPermission {
    const existing = folder.permissions.find((permission) => permission.groupId === groupId && permission.role === role);
    if (existing) return existing;
    const permission = { id: newItemId("perm"), role, groupId };
    folder.permissions.push(permission);
    return permission;
  }

  /** Files changed after a change number, in change order (getDelta). */
  public filesChangedAfter(change: number): StoredFile[] {
    return [...this.files.values()].filter((file) => file.changedAt > change).sort((a, b) => a.changedAt - b.changedAt);
  }

  public addMonitor(monitor: Omit<CopyMonitor, "id" | "resultId">): CopyMonitor {
    const created = { ...monitor, id: randomBytes(16).toString("hex"), resultId: undefined };
    this.monitors.set(created.id, created);
    return created;
  }

  /** Makes the copy a monitor stands for, once; returns the new item, or undefined when the source has gone. */
  public completeCopy(monitor: CopyMonitor, now: number): StoredFile | undefined {
    if (monitor.resultId) return this.files.get(monitor.resultId);
    const source = this.files.get(monitor.sourceId);
    if (!source) return undefined;
    const copy = this.addFile({
      id: newItemId("sim"),
      driveId: monitor.targetDriveId,
      parentId: monitor.targetFolderId,
      name: monitor.name,
      bytes: Buffer.from(source.bytes),
      createdAt: now,
      modifiedAt: now,
      sensitivityLabelId: source.sensitivityLabelId,
    });
    monitor.resultId = copy.id;
    return copy;
  }

  /** A one-time download address for a file, valid for 60 seconds of the run's time. */
  public addDownload(fileId: string, now: number): DownloadAddress {
    const download = { id: randomBytes(24).toString("hex"), fileId, expiresAt: now + 60_000 };
    this.downloads.set(download.id, download);
    return download;
  }

  /** Uses a download address: it works once and only before it expires (contract getPreAuthenticatedContent). */
  public takeDownload(id: string, now: number): StoredFile | undefined {
    const download = this.downloads.get(id);
    this.downloads.delete(id);
    if (!download || download.expiresAt < now) return undefined;
    return this.files.get(download.fileId);
  }

  public hashOf(file: StoredFile): string {
    return quickXorHash(file.bytes);
  }
}
