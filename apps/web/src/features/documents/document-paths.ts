// F-024 (FR-017, CR-F024-06): the address of a document's page in the web app. Every way into a document opens this page,
// which asks the backend again whether the user may open it: the link is never the access control.

/** The document page `/documents/{driveId}/{itemId}`; each part is encoded, so an id can never change the path. */
export const documentPagePathOf = (driveId: string, itemId: string): string =>
  `/documents/${encodeURIComponent(driveId)}/${encodeURIComponent(itemId)}`;

const DOCUMENT_PAGE = /^\/documents\/([^/]+)\/([^/]+)$/;

/** The drive and item a document page address names, or undefined when the address is not one. */
export function documentPageOf(path: string): { driveId: string; itemId: string } | undefined {
  const match = DOCUMENT_PAGE.exec(path);
  if (!match) return undefined;
  try {
    return { driveId: decodeURIComponent(match[1]), itemId: decodeURIComponent(match[2]) };
  } catch {
    return undefined;
  }
}

/** Whether an address the backend gave is a hub document page, so it opens inside the app. */
export const isDocumentPagePath = (address: unknown): address is string =>
  typeof address === "string" && address.startsWith("/documents/");
