// The Graph operations the documents mock serves (contracts/document-store-graph.openapi.yaml), each judged for the
// caller by the access rules (access-rules.ts) against the run's store (store.ts). The HTTP side (tokens, faults, the
// request log) is in server.ts; this file only answers one call.
import {
  hasReaderIn, mayOpen, mayWrite, readerGroupOf,
  type DocumentsPersona, type ReadOnlyFolders,
} from "./access-rules";
import { failedStepReply, graphError, type FailStep, type MockReply, type MoveDelay } from "./faults";
import { newItemId, ROOT_ID, type DocumentsStore, type StoredFile, type StoredFolder } from "./store";

const SIMPLE_UPLOAD_LIMIT = 4 * 1024 * 1024;
const DEFAULT_PAGE_SIZE = 50;
const MAX_PAGE_SIZE = 100;
const FILE_NAME = /^[^/\\:*?"<>|]{1,160}$/;
const GRAPH_ID = /^[A-Za-z0-9!_-]{1,128}$/;
// The same reply for an item the caller may not open and one that does not exist (DS-09).
const NOT_FOUND_MESSAGE = "The resource could not be found.";

/** Everything one operation needs about the call. */
export interface OperationContext {
  store: DocumentsStore;
  /** The user persona, or undefined for the service identity. */
  persona: DocumentsPersona | undefined;
  /** Every user persona of the run, to decide where a reader group shows (DS-10). */
  runPersonas: readonly DocumentsPersona[];
  readOnly: ReadOnlyFolders;
  failStep: FailStep;
  moveDelay: MoveDelay;
  /** The run's time, in milliseconds. */
  now: number;
  /** `https://127.0.0.1:{port}`, for the addresses the mock gives out. */
  origin: string;
}

/** An operation's reply and, for the audit event, the file it acted on. */
export interface OperationResult {
  reply: MockReply;
  file?: StoredFile;
}

export const notFound = (): MockReply => graphError(404, "itemNotFound", NOT_FOUND_MESSAGE);
const forbidden = (message: string): MockReply => graphError(403, "accessDenied", message);
const badRequest = (message: string): MockReply => graphError(400, "invalidRequest", message);
const conflict = (): MockReply => graphError(409, "nameAlreadyExists", "An item with this name already exists in the folder.");
const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);

// --- who may see what ---------------------------------------------------------------------------------------------

function scopeOf(context: OperationContext, driveId: string): string {
  return context.store.drives.get(driveId)?.scope ?? "";
}

/** The level that decides access to an item: its sensitivity folder's (a staging folder and its files take their parent's). */
function levelOf(context: OperationContext, parentOrFolderId: string): string | undefined {
  return context.store.permissionFolderOf(parentOrFolderId)?.level;
}

function folderVisible(context: OperationContext, folder: StoredFolder): boolean {
  if (!context.persona) return true;
  return mayOpen(context.persona, scopeOf(context, folder.driveId), levelOf(context, folder.id));
}

function fileVisible(context: OperationContext, file: StoredFile): boolean {
  if (!context.persona) return true;
  return mayOpen(context.persona, scopeOf(context, file.driveId), levelOf(context, file.parentId));
}

function mayWriteIn(context: OperationContext, driveId: string, folderId: string): boolean {
  return context.persona !== undefined && mayWrite(context.persona, scopeOf(context, driveId), levelOf(context, folderId), context.readOnly);
}

/** A drive's root is visible when the caller may open any folder in it. */
function driveVisible(context: OperationContext, driveId: string): boolean {
  if (!context.store.drives.has(driveId)) return false;
  if (!context.persona) return true;
  const persona = context.persona;
  return context.store.layout.levels.some((level) => mayOpen(persona, scopeOf(context, driveId), level));
}

function visibleFolder(context: OperationContext, driveId: string, id: string): StoredFolder | undefined {
  const folder = context.store.folders.get(id);
  return folder && folder.driveId === driveId && folderVisible(context, folder) ? folder : undefined;
}

function visibleFile(context: OperationContext, driveId: string, id: string): StoredFile | undefined {
  const file = context.store.file(id);
  return file && file.driveId === driveId && fileVisible(context, file) ? file : undefined;
}

// --- the shapes Graph returns -------------------------------------------------------------------------------------

function folderPath(context: OperationContext, parentId: string): string {
  const names: string[] = [];
  let folder = context.store.folders.get(parentId);
  while (folder) {
    names.unshift(folder.name);
    folder = context.store.folders.get(folder.parentId);
  }
  return names.join("/");
}

function webUrlOf(context: OperationContext, driveId: string, path: string): string {
  const library = encodeURIComponent(context.store.drives.get(driveId)?.name ?? driveId);
  return `https://simulated.invalid/sites/${context.store.siteId}/${library}/${path.split("/").map(encodeURIComponent).join("/")}`;
}

function parentReference(context: OperationContext, driveId: string, parentId: string): Record<string, string> {
  const path = folderPath(context, parentId);
  return { driveId, id: parentId, path: `/drives/${driveId}/root:${path ? `/${path}` : ""}` };
}

export function fileItem(context: OperationContext, file: StoredFile): Record<string, unknown> {
  const path = folderPath(context, file.parentId);
  return {
    id: file.id,
    name: file.name,
    webUrl: webUrlOf(context, file.driveId, `${path}/${file.name}`),
    size: file.bytes.length,
    createdDateTime: new Date(file.createdAt).toISOString(),
    lastModifiedDateTime: new Date(file.modifiedAt).toISOString(),
    fileSystemInfo: { createdDateTime: new Date(file.createdAt).toISOString() },
    parentReference: parentReference(context, file.driveId, file.parentId),
    file: { mimeType: "text/plain", hashes: { quickXorHash: context.store.hashOf(file) } },
  };
}

function folderItem(context: OperationContext, folder: StoredFolder): Record<string, unknown> {
  return {
    id: folder.id,
    name: folder.name,
    webUrl: webUrlOf(context, folder.driveId, folderPath(context, folder.id)),
    createdDateTime: new Date(folder.createdAt).toISOString(),
    lastModifiedDateTime: new Date(folder.createdAt).toISOString(),
    parentReference: folder.parentId === ROOT_ID ? { driveId: folder.driveId, id: ROOT_ID } : parentReference(context, folder.driveId, folder.parentId),
    folder: { childCount: context.store.childrenOf(folder.driveId, folder.id).length },
  };
}

function rootItem(context: OperationContext, driveId: string): Record<string, unknown> {
  return {
    id: ROOT_ID,
    name: "root",
    webUrl: webUrlOf(context, driveId, ""),
    parentReference: { driveId },
    folder: { childCount: context.store.childrenOf(driveId, ROOT_ID).length },
  };
}

function itemOf(context: OperationContext, item: StoredFolder | StoredFile): Record<string, unknown> {
  return "bytes" in item ? fileItem(context, item) : folderItem(context, item);
}

// --- read operations ----------------------------------------------------------------------------------------------

export function listDrives(context: OperationContext, siteId: string): OperationResult {
  if (siteId !== context.store.siteId) return { reply: notFound() };
  const drives = [...context.store.drives.values()].filter((drive) => driveVisible(context, drive.id));
  return {
    reply: {
      status: 200,
      body: { value: drives.map((drive) => ({ id: drive.id, name: drive.name, driveType: "documentLibrary", webUrl: webUrlOf(context, drive.id, "") })) },
    },
  };
}

export function getItem(context: OperationContext, driveId: string, itemId: string): OperationResult {
  if (itemId === ROOT_ID) return driveVisible(context, driveId) ? { reply: { status: 200, body: rootItem(context, driveId) } } : { reply: notFound() };
  const file = visibleFile(context, driveId, itemId);
  if (file) return { reply: { status: 200, body: fileItem(context, file) }, file };
  const folder = visibleFolder(context, driveId, itemId);
  return folder ? { reply: { status: 200, body: folderItem(context, folder) } } : { reply: notFound() };
}

/** One page of a folder's children the caller may see. The `duplicate` fault repeats one item in the page. */
export function listChildren(context: OperationContext, driveId: string, folderId: string, query: URLSearchParams, duplicateOne: boolean): OperationResult {
  const isRoot = folderId === ROOT_ID;
  if (isRoot ? !driveVisible(context, driveId) : !visibleFolder(context, driveId, folderId)) return { reply: notFound() };
  const top = Number(query.get("$top") ?? DEFAULT_PAGE_SIZE);
  if (!Number.isInteger(top) || top < 1 || top > MAX_PAGE_SIZE) return { reply: badRequest("$top must be a whole number from 1 to 100.") };
  const skipText = query.get("$skiptoken");
  const skip = skipText === null ? 0 : Number(/^offset-(\d+)$/.exec(skipText)?.[1] ?? Number.NaN);
  if (!Number.isInteger(skip)) return { reply: badRequest("The paging marker is not valid.") };

  const children = context.store.childrenOf(driveId, folderId)
    .filter((item) => ("bytes" in item ? fileVisible(context, item) : folderVisible(context, item)));
  const page = children.slice(skip, skip + top).map((item) => itemOf(context, item));
  if (duplicateOne && page.length > 0) {
    // The duplicate fixture names the item it repeats; when that item is not on this page, the first one is repeated.
    page.push({ ...(page.find((item) => item.id === context.store.duplicateOfItemId) ?? page[0]) });
  }
  const body: Record<string, unknown> = { value: page };
  if (skip + top < children.length) {
    body["@odata.nextLink"] = `${context.origin}/v1.0/drives/${driveId}/items/${folderId}/children?$top=${top}&$skiptoken=offset-${skip + top}`;
  }
  return { reply: { status: 200, body } };
}

export function getItemByPath(context: OperationContext, driveId: string, parentId: string, name: string): OperationResult {
  const parentVisible = parentId === ROOT_ID ? driveVisible(context, driveId) : visibleFolder(context, driveId, parentId) !== undefined;
  if (!parentVisible) return { reply: notFound() };
  const child = context.store.findChild(driveId, parentId, name);
  if (!child) return { reply: notFound() };
  if ("bytes" in child) return fileVisible(context, child) ? { reply: { status: 200, body: fileItem(context, child) } } : { reply: notFound() };
  return folderVisible(context, child) ? { reply: { status: 200, body: folderItem(context, child) } } : { reply: notFound() };
}

/** A 302 to a one-time address that serves the bytes unchanged (DS-08). */
export function getItemContent(context: OperationContext, driveId: string, itemId: string): OperationResult & { downloadId?: string } {
  const file = visibleFile(context, driveId, itemId);
  if (!file) return { reply: notFound() };
  const download = context.store.addDownload(file.id, context.now);
  return { reply: { status: 302, headers: { Location: `${context.origin}/download/${download.id}` } }, file, downloadId: download.id };
}

export function listPermissions(context: OperationContext, driveId: string, itemId: string): OperationResult {
  const file = visibleFile(context, driveId, itemId);
  const folder = file ? undefined : visibleFolder(context, driveId, itemId);
  if (!file && !folder) return { reply: notFound() };
  const holder = context.store.permissionFolderOf(file ? file.parentId : itemId);
  if (!holder) return { reply: notFound() };
  const scope = scopeOf(context, driveId);
  const permissions: Array<Record<string, unknown>> = holder.permissions.map((permission) => ({
    id: permission.id,
    roles: [permission.role],
    grantedToV2: { group: { id: permission.groupId } },
  }));
  // DS-10: where the run makes a persona read-only, the folder also shows a reader group holding it with role read.
  if (holder.level && hasReaderIn(context.runPersonas, scope, holder.level, context.readOnly)) {
    permissions.push({ id: `perm-${holder.id}-read`, roles: ["read"], grantedToV2: { group: { id: readerGroupOf(scope, holder.level) } } });
  }
  // A file and a staging folder have no permission of their own: each one shown is inherited (DS-02).
  const inherited = file !== undefined || folder?.id !== holder.id;
  return {
    reply: { status: 200, body: { value: inherited ? permissions.map((permission) => ({ ...permission, inheritedFrom: { id: holder.id } })) : permissions } },
  };
}

/** Changed files of a drive the caller may see, after the change number in `token` (all of them without one). */
export function getDelta(context: OperationContext, driveId: string, query: URLSearchParams): OperationResult {
  if (!driveVisible(context, driveId)) return { reply: notFound() };
  const sinceText = query.get("token");
  const since = sinceText === null ? 0 : Number(sinceText);
  if (!Number.isInteger(since) || since < 0) return { reply: badRequest("The change marker is not valid.") };
  const changed = context.store.filesChangedAfter(since).filter((file) => file.driveId === driveId && fileVisible(context, file));
  return {
    reply: {
      status: 200,
      body: {
        value: changed.map((file) => fileItem(context, file)),
        "@odata.deltaLink": `${context.origin}/v1.0/drives/${driveId}/root/delta?token=${context.store.currentChange()}`,
      },
    },
  };
}

// --- write operations (as the user) -------------------------------------------------------------------------------

export function uploadSmallFile(context: OperationContext, driveId: string, parentId: string, name: string, query: URLSearchParams, bytes: Buffer): OperationResult {
  if (query.get("@microsoft.graph.conflictBehavior") !== "fail") return { reply: badRequest("@microsoft.graph.conflictBehavior must be fail.") };
  if (!FILE_NAME.test(name)) return { reply: badRequest("The file name is not valid.") };
  const folder = visibleFolder(context, driveId, parentId);
  if (!folder) return { reply: notFound() };
  if (!mayWriteIn(context, driveId, parentId)) return { reply: forbidden("The caller may not add files to this folder.") };
  if (bytes.length > SIMPLE_UPLOAD_LIMIT) return { reply: graphError(413, "invalidRequest", "The file is larger than 4 MiB.") };
  if (context.store.findChild(driveId, parentId, name)) return { reply: conflict() };
  const file = context.store.addFile({
    id: newItemId("sim"),
    driveId,
    parentId,
    name,
    bytes: Buffer.from(bytes),
    createdAt: context.now,
    modifiedAt: context.now,
    sensitivityLabelId: undefined,
  });
  return { reply: { status: 201, body: fileItem(context, file) }, file };
}

const FIELD_NAME = /^[A-Za-z][A-Za-z0-9_]{0,63}$/;
const MAX_FIELDS = 20;
const MAX_FIELD_TEXT = 255;

/** The body of updateListItemFields when it fits the contract's ListItemFields; undefined otherwise. */
function listItemFieldsOf(body: unknown): Record<string, string | number | boolean> | undefined {
  if (!isObject(body)) return undefined;
  const entries = Object.entries(body);
  if (entries.length === 0 || entries.length > MAX_FIELDS) return undefined;
  for (const [name, value] of entries) {
    if (!FIELD_NAME.test(name)) return undefined;
    const plain = typeof value === "number" || typeof value === "boolean" || (typeof value === "string" && value.length <= MAX_FIELD_TEXT);
    if (!plain) return undefined;
  }
  return body as Record<string, string | number | boolean>;
}

/** Sets a file's list item fields (Graph PATCH listItem/fields). The user needs write in the file's folder (DS-01, DS-06). */
export function updateListItemFields(context: OperationContext, driveId: string, itemId: string, body: unknown): OperationResult {
  const fields = listItemFieldsOf(body);
  if (!fields) return { reply: badRequest("The body must be 1 to 20 fields, each a plain value.") };
  const file = visibleFile(context, driveId, itemId);
  if (!file) return { reply: notFound() };
  if (!mayWriteIn(context, driveId, file.parentId)) return { reply: forbidden("The caller may not change items in this folder.") };
  context.store.setListItemFields(file, fields, context.now);
  return { reply: { status: 200, body: { ...file.listItemFields } }, file };
}

/** A same-drive move (keeps the id). Out of a staging folder into its parent is the move's "promote" step. */
export function moveItem(context: OperationContext, driveId: string, itemId: string, body: unknown): OperationResult {
  const targetId = isObject(body) && isObject(body.parentReference) ? body.parentReference.id : undefined;
  if (typeof targetId !== "string" || !GRAPH_ID.test(targetId) || Object.keys(body as object).length !== 1) {
    return { reply: badRequest("The body must be { parentReference: { id } }.") };
  }
  const file = visibleFile(context, driveId, itemId);
  if (!file) return { reply: notFound() };
  const target = visibleFolder(context, driveId, targetId);
  if (!target) return { reply: notFound() };
  // DS-10: the user must hold write where the file is and where it goes.
  if (!mayWriteIn(context, driveId, file.parentId) || !mayWriteIn(context, driveId, target.id)) {
    return { reply: forbidden("The caller may not move items out of or into this folder.") };
  }
  const source = context.store.folders.get(file.parentId);
  const isPromote = source?.isStaging === true && source.parentId === target.id;
  if (isPromote && context.failStep.shouldFail("promote")) return { reply: failedStepReply("promote") };
  if (context.moveDelay.holdsMove(file.id, context.now)) return { reply: graphError(503, "serviceNotAvailable", "The move has not finished yet.") };
  if (context.store.findChild(driveId, target.id, file.name)) return { reply: conflict() };
  context.store.moveFile(file, target.id, context.now);
  return { reply: { status: 200, body: fileItem(context, file) }, file };
}

/** Starts a copy into another drive's folder; the monitor address reports it (contract copyItem, getCopyStatus). */
export function copyItem(context: OperationContext, driveId: string, itemId: string, body: unknown): OperationResult {
  const reference = isObject(body) && isObject(body.parentReference) ? body.parentReference : undefined;
  const name = isObject(body) ? body.name : undefined;
  if (!reference || typeof reference.driveId !== "string" || typeof reference.id !== "string" || typeof name !== "string" || !FILE_NAME.test(name)) {
    return { reply: badRequest("The body must be { parentReference: { driveId, id }, name }.") };
  }
  const file = visibleFile(context, driveId, itemId);
  if (!file) return { reply: notFound() };
  const target = visibleFolder(context, reference.driveId, reference.id);
  if (!target) return { reply: notFound() };
  if (!mayWriteIn(context, target.driveId, target.id)) return { reply: forbidden("The caller may not add files to this folder.") };
  if (context.failStep.shouldFail("copy")) return { reply: failedStepReply("copy") };
  if (context.store.findChild(target.driveId, target.id, name)) return { reply: conflict() };
  const monitor = context.store.addMonitor({ sourceId: file.id, targetDriveId: target.driveId, targetFolderId: target.id, name, startedAt: context.now });
  if (context.moveDelay.hasPassedSince(monitor.startedAt, context.now)) context.store.completeCopy(monitor, context.now);
  return { reply: { status: 202, headers: { Location: `${context.origin}/monitor/${monitor.id}` } }, file };
}

/** DS-06: only a user who holds write in the item's folder removes it; the service never does (checked in server.ts). */
export function deleteItem(context: OperationContext, driveId: string, itemId: string): OperationResult {
  const file = visibleFile(context, driveId, itemId);
  if (!file) return { reply: notFound() };
  if (!mayWriteIn(context, driveId, file.parentId)) return { reply: forbidden("The caller may not remove items from this folder.") };
  if (context.failStep.shouldFail("remove_old_item")) return { reply: failedStepReply("remove_old_item") };
  context.store.removeFile(file.id);
  return { reply: { status: 204 }, file };
}

// --- folder set-up (as the service) -------------------------------------------------------------------------------

export function createLibrary(context: OperationContext, siteId: string, body: unknown): OperationResult {
  if (siteId !== context.store.siteId) return { reply: notFound() };
  const displayName = isObject(body) ? body.displayName : undefined;
  const list = isObject(body) ? body.list : undefined;
  if (typeof displayName !== "string" || displayName.length < 1 || displayName.length > 100 || !isObject(list) || list.template !== "documentLibrary") {
    return { reply: badRequest("The body must be { displayName, list: { template: documentLibrary } }.") };
  }
  if ([...context.store.drives.values()].some((drive) => drive.name === displayName)) return { reply: conflict() };
  const drive = context.store.addLibrary(displayName);
  return { reply: { status: 201, body: { id: `list-${drive.id}`, displayName, drive: { id: drive.id } } } };
}

export function createFolder(context: OperationContext, driveId: string, parentId: string, body: unknown): OperationResult {
  const name = isObject(body) ? body.name : undefined;
  if (typeof name !== "string" || !FILE_NAME.test(name) || !isObject(body) || !isObject(body.folder) || body["@microsoft.graph.conflictBehavior"] !== "fail") {
    return { reply: badRequest("The body must be { name, folder: {}, @microsoft.graph.conflictBehavior: fail }.") };
  }
  if (!context.store.drives.has(driveId) || (parentId !== ROOT_ID && !context.store.folders.has(parentId))) return { reply: notFound() };
  if (context.store.findChild(driveId, parentId, name)) return { reply: conflict() };
  const folder = context.store.addFolder(driveId, parentId, name, context.now);
  return { reply: { status: 201, body: folderItem(context, folder) } };
}

/** Gives a group a role on a folder. A file is refused (DS-02): it has no permission of its own. */
export function grantFolderPermission(context: OperationContext, driveId: string, itemId: string, body: unknown): OperationResult {
  const recipients = isObject(body) && Array.isArray(body.recipients) ? body.recipients : [];
  const roles = isObject(body) && Array.isArray(body.roles) ? body.roles : [];
  const groupId = isObject(recipients[0]) ? recipients[0].objectId : undefined;
  const role = roles[0];
  const wellFormed = recipients.length === 1 && roles.length === 1 && typeof groupId === "string" && groupId.length > 0
    && (role === "read" || role === "write") && isObject(body) && body.requireSignIn === true && body.sendInvitation === false;
  if (!wellFormed) return { reply: badRequest("The body must name one group and one role, read or write.") };
  if (context.store.file(itemId)?.driveId === driveId) return { reply: badRequest("A file has no permission of its own; give the permission on its folder.") };
  const folder = context.store.folders.get(itemId);
  if (!folder || folder.driveId !== driveId) return { reply: notFound() };
  const permission = context.store.grant(folder, groupId as string, role as "read" | "write");
  return { reply: { status: 200, body: { value: [{ id: permission.id, roles: [permission.role], grantedToV2: { group: { id: permission.groupId } } }] } } };
}
