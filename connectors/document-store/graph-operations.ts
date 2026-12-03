// One function per contract operation the connector calls (contracts/document-store-graph.openapi.yaml). Each builds
// the Graph address, sends it through the caller's `send` (which adds the token, the request id, the retry rule and
// turns an error status into a failure), and checks the reply body against the contract before reading it.
// This is the only file that knows Graph addresses.
import { checkReply, type GraphReply, type GraphRequest } from "./graph-client";
import { makeFailure } from "./failure";
import type { GraphDriveItem } from "./mapping";

export type { GraphDriveItem } from "./mapping";

/** What an operation asks `send` for: everything but the caller's token, the request id and the time limit. */
export type OperationRequest = Pick<GraphRequest, "method" | "path" | "query" | "json" | "bytes"> & { needsToken?: boolean };

/** Sends one operation as the caller; throws a failure for an error status. */
export type Send = (operationId: string, request: OperationRequest) => Promise<GraphReply>;

export interface GraphDrive { id: string; name: string }

export interface GraphPermission {
  id: string;
  roles: string[];
  inheritedFrom?: { id?: string };
  grantedToV2?: { group?: { id: string; displayName?: string }; user?: { id?: string } };
}

/** A file's list item fields: column name to a plain value (contract schema ListItemFields). */
export type ListItemFields = Record<string, string | number | boolean>;

export interface CopyStatus { status: "notStarted" | "inProgress" | "completed" | "failed"; resourceId?: string }

const segment = encodeURIComponent;
const itemPath = (driveId: string, itemId: string): string => `/v1.0/drives/${segment(driveId)}/items/${segment(itemId)}`;

/** A header SharePoint sends with a 202 or a 302: the address to go to next. */
function locationOf(reply: GraphReply): string {
  const location = reply.headers.location;
  const value = Array.isArray(location) ? location[0] : location;
  if (typeof value !== "string" || !value.startsWith("https://")) throw makeFailure("bad_data");
  return value;
}

/** The `$skiptoken` of an `@odata.nextLink`, so the caller's cursor never holds an address. */
function skipTokenOf(link: unknown): string | undefined {
  return typeof link === "string" ? (new URL(link).searchParams.get("$skiptoken") ?? undefined) : undefined;
}

export interface GraphOperations {
  listDrives(siteId: string): Promise<GraphDrive[]>;
  getItem(driveId: string, itemId: string): Promise<GraphDriveItem>;
  getItemByPath(driveId: string, parentId: string, name: string): Promise<GraphDriveItem>;
  listChildren(driveId: string, folderId: string, top: number, skipToken?: string): Promise<{ items: GraphDriveItem[]; nextSkipToken?: string }>;
  /** Asks for a file's content and returns the short-lived address it is at. The address is never returned, logged or kept. */
  getItemContent(driveId: string, itemId: string): Promise<string>;
  /** Follows that address once, with no token (it needs none, by design). */
  getPreAuthenticatedContent(address: string): Promise<Buffer>;
  uploadSmallFile(driveId: string, folderId: string, name: string, bytes: Buffer): Promise<GraphDriveItem>;
  moveItem(driveId: string, itemId: string, targetFolderId: string): Promise<GraphDriveItem>;
  /** Sets a stored file's SharePoint list item fields (`listItem.fields`). */
  updateListItemFields(driveId: string, itemId: string, fields: ListItemFields): Promise<ListItemFields>;
  /** Starts a copy and returns the monitor address. */
  copyItem(driveId: string, itemId: string, target: { driveId: string; id: string }, name: string): Promise<string>;
  getCopyStatus(monitorAddress: string): Promise<CopyStatus>;
  deleteItem(driveId: string, itemId: string): Promise<void>;
  listPermissions(driveId: string, itemId: string): Promise<GraphPermission[]>;
  createLibrary(siteId: string, displayName: string): Promise<{ driveId: string }>;
  createFolder(driveId: string, parentId: string, name: string): Promise<GraphDriveItem>;
  grantFolderPermission(driveId: string, folderId: string, groupId: string, role: "read" | "write"): Promise<void>;
}

export function createGraphOperations(send: Send): GraphOperations {
  const json = async <T>(operationId: string, request: OperationRequest): Promise<T> => {
    const reply = await send(operationId, request);
    return checkReply(operationId, reply.status, reply.body) as T;
  };

  return {
    async listDrives(siteId) {
      return (await json<{ value: GraphDrive[] }>("listDrives", { method: "GET", path: `/v1.0/sites/${segment(siteId)}/drives` })).value;
    },
    getItem: (driveId, itemId) => json("getItem", { method: "GET", path: itemPath(driveId, itemId) }),
    getItemByPath: (driveId, parentId, name) => json("getItemByPath", { method: "GET", path: `${itemPath(driveId, parentId)}:/${segment(name)}:` }),
    async listChildren(driveId, folderId, top, skipToken) {
      const query: Record<string, string> = { $top: String(top) };
      if (skipToken) query.$skiptoken = skipToken;
      const page = await json<{ value: GraphDriveItem[]; "@odata.nextLink"?: string }>("listChildren", { method: "GET", path: `${itemPath(driveId, folderId)}/children`, query });
      return { items: page.value, nextSkipToken: skipTokenOf(page["@odata.nextLink"]) };
    },
    async getItemContent(driveId, itemId) {
      const reply = await send("getItemContent", { method: "GET", path: `${itemPath(driveId, itemId)}/content` });
      if (reply.status !== 302) throw makeFailure("bad_data");
      checkReply("getItemContent", reply.status, reply.body);
      return locationOf(reply);
    },
    async getPreAuthenticatedContent(address) {
      const reply = await send("getPreAuthenticatedContent", { method: "GET", path: address, needsToken: false });
      if (reply.status !== 200) throw makeFailure("bad_data");
      return reply.bytes;
    },
    uploadSmallFile: (driveId, folderId, name, bytes) => json("uploadSmallFile", {
      method: "PUT", path: `${itemPath(driveId, folderId)}:/${segment(name)}:/content`, query: { "@microsoft.graph.conflictBehavior": "fail" }, bytes,
    }),
    moveItem: (driveId, itemId, targetFolderId) => json("moveItem", { method: "PATCH", path: itemPath(driveId, itemId), json: { parentReference: { id: targetFolderId } } }),
    updateListItemFields: (driveId, itemId, fields) => json("updateListItemFields", { method: "PATCH", path: `${itemPath(driveId, itemId)}/listItem/fields`, json: fields }),
    async copyItem(driveId, itemId, target, name) {
      const reply = await send("copyItem", { method: "POST", path: `${itemPath(driveId, itemId)}/copy`, json: { parentReference: target, name } });
      checkReply("copyItem", reply.status, reply.body);
      return locationOf(reply);
    },
    getCopyStatus: (monitorAddress) => json("getCopyStatus", { method: "GET", path: monitorAddress, needsToken: false }),
    async deleteItem(driveId, itemId) {
      const reply = await send("deleteItem", { method: "DELETE", path: itemPath(driveId, itemId) });
      checkReply("deleteItem", reply.status, reply.body);
    },
    async listPermissions(driveId, itemId) {
      return (await json<{ value: GraphPermission[] }>("listPermissions", { method: "GET", path: `${itemPath(driveId, itemId)}/permissions` })).value;
    },
    async createLibrary(siteId, displayName) {
      const list = await json<{ drive?: { id?: string } }>("createLibrary", {
        method: "POST", path: `/v1.0/sites/${segment(siteId)}/lists`, json: { displayName, list: { template: "documentLibrary" } },
      });
      if (!list.drive?.id) throw makeFailure("bad_data");
      return { driveId: list.drive.id };
    },
    createFolder: (driveId, parentId, name) => json("createFolder", {
      method: "POST", path: `${itemPath(driveId, parentId)}/children`, json: { name, folder: {}, "@microsoft.graph.conflictBehavior": "fail" },
    }),
    async grantFolderPermission(driveId, folderId, groupId, role) {
      await json("grantFolderPermission", {
        method: "POST", path: `${itemPath(driveId, folderId)}/invite`,
        json: { recipients: [{ objectId: groupId }], roles: [role], requireSignIn: true, sendInvitation: false },
      });
    },
  };
}
