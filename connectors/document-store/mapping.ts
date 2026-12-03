// The one place Graph names meet hub names (FR-013, SIM-CON-07; data-model §9).
// A stored file is named `{hubDocumentId}--{fileName}`, so the hub can find it again after a repeat (DEC-F007-06) and
// a move can check it removes the right file. Only the fields below are read from a Graph item: anything else Graph
// sends is not passed on.
import type { DocumentRef } from "./port";

/** The fields of one file as the hub sees them. */
export interface HubItemFields {
  ref: DocumentRef;
  hubDocumentId: string;
  /** The name without the `{hubDocumentId}--` prefix and without the extension. */
  title: string;
  /** The extension of the name, with its dot (`.txt`), or "" when the name has none. */
  extension: string;
  webUrl: string;
  /** ISO date (the date part of `fileSystemInfo.createdDateTime`). */
  documentDate: string;
  folderItemId: string;
  folderPath: string;
  size: number;
  quickXorHash: string;
}

/** The part of a Graph `driveItem` the mapping reads and writes (contract schema `DriveItem`). */
export interface GraphDriveItem {
  id: string;
  name: string;
  webUrl?: string;
  size?: number;
  createdDateTime?: string;
  lastModifiedDateTime?: string;
  fileSystemInfo?: { createdDateTime?: string };
  parentReference: { driveId: string; id?: string; path?: string };
  file?: { mimeType?: string; hashes?: { quickXorHash?: string } };
  folder?: { childCount?: number };
  deleted?: { state?: string };
}

const PREFIX_SEPARATOR = "--";

/** The SharePoint file name of a hub document: `{hubDocumentId}--{fileName}`. */
export function graphNameOf(hubDocumentId: string, fileName: string): string {
  return `${hubDocumentId}${PREFIX_SEPARATOR}${fileName}`;
}

/** The `hubDocumentId` a file name starts with, or undefined when the name has no prefix. */
export function hubDocumentIdOf(graphName: string): string | undefined {
  const at = graphName.indexOf(PREFIX_SEPARATOR);
  return at > 0 ? graphName.slice(0, at) : undefined;
}

/** True when the name belongs to this hub document (the delete guard and the staged copy check read this). */
export function nameBelongsTo(graphName: string, hubDocumentId: string): boolean {
  return graphName.startsWith(`${hubDocumentId}${PREFIX_SEPARATOR}`);
}

function splitName(graphName: string): { hubDocumentId: string; title: string; extension: string } {
  const hubDocumentId = hubDocumentIdOf(graphName) ?? "";
  const rest = hubDocumentId === "" ? graphName : graphName.slice(hubDocumentId.length + PREFIX_SEPARATOR.length);
  const dot = rest.lastIndexOf(".");
  return dot > 0 ? { hubDocumentId, title: rest.slice(0, dot), extension: rest.slice(dot) } : { hubDocumentId, title: rest, extension: "" };
}

/** Hub fields -> Graph `driveItem`. */
export function toGraphItem(fields: HubItemFields): GraphDriveItem {
  return {
    id: fields.ref.itemId,
    name: graphNameOf(fields.hubDocumentId, `${fields.title}${fields.extension}`),
    webUrl: fields.webUrl,
    size: fields.size,
    fileSystemInfo: { createdDateTime: `${fields.documentDate}T00:00:00Z` },
    parentReference: { driveId: fields.ref.driveId, id: fields.folderItemId, path: fields.folderPath },
    file: { hashes: { quickXorHash: fields.quickXorHash } },
  };
}

/** Graph `driveItem` -> hub fields. Only the mapped fields are read; nothing else Graph sends is passed on. */
export function fromGraphItem(item: GraphDriveItem): HubItemFields {
  const name = splitName(item.name);
  return {
    ref: { driveId: item.parentReference.driveId, itemId: item.id },
    hubDocumentId: name.hubDocumentId,
    title: name.title,
    extension: name.extension,
    webUrl: item.webUrl ?? "",
    documentDate: (item.fileSystemInfo?.createdDateTime ?? item.createdDateTime ?? "").slice(0, 10),
    folderItemId: item.parentReference.id ?? "",
    folderPath: item.parentReference.path ?? "",
    size: item.size ?? 0,
    quickXorHash: item.file?.hashes?.quickXorHash ?? "",
  };
}
