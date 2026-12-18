// F-024 (FR-017, CR-F024-06): the hub address of a document's page. Every way into a document (View source, a person's
// linked documents, a capture attachment, the assistant's source link) hands out this address, never the file's own
// SharePoint address, so the page decides again who may open it and a hidden document gives the one 404.

/** The page address `/documents/{driveId}/{itemId}`; each part is encoded, so an id can never change the path. */
export function documentPageAddressOf(document: { driveId: string; itemId: string }): string {
  return `/documents/${encodeURIComponent(document.driveId)}/${encodeURIComponent(document.itemId)}`;
}
