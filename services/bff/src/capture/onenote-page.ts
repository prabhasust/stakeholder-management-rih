// A OneNote page as a capture item's source (F-033 FR-017, FR-019, FR-042; ADR-F033-05, CR-F033-03). The item keeps the page's
// reference, title and changed time only. The page is read again, as its owner, each time it is opened or confirmed; its text
// is shown or stored as a document and kept nowhere else.
//
// Confirm stores the page once as a document through F-007 under the new interaction. The document's id comes from the item's
// id, so a repeat of the confirm finds the same document and makes no second.
import { createHash } from "node:crypto";
import type { PageContent } from "../../../../connectors/onenote-notes/port";
import type { ChangeSetWrite } from "../../../../connectors/record-store/port";
import type { UserDocuments } from "../documents/documents-gateway";
import type { UserNotes } from "../onenote/notes-gateway";
import { libraryNameOf } from "./store-attachment";
import { writeLogged, type AttachmentContext } from "./waiting-row";

export const ONENOTE_PAGE = "onenote-page";

/** What F-007 is told the page is. ASSUMPTION: a page of notes is stored as a briefing note until the types name one for pages. */
const STORE_TYPE = "briefing-note";
const RECORD_TYPE = "OneNote page";
const MOST_TITLE = 200;
/** Canberra keeps Sydney's time; `en-CA` writes a date as YYYY-MM-DD. */
const CANBERRA_DATE = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney" });

/** What happened to the page's document: the contract's attachment states the confirm reply may name. */
export type PageDocumentState = "stored" | "retries_used_up";

/** The page, read now as its owner. A reference the user does not own is `not_found`, as a missing one is. */
export const readPageOf = (notes: UserNotes, reference: string) => notes.readPage(reference);

/** The same id for the same item every time, so a repeated confirm cannot make a second document. */
export function pageDocumentIdOf(itemId: string): string {
  const hex = createHash("sha256").update(`${itemId}:onenote-document`).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-8${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

/** The title the page is shown and stored under. */
export const titleOf = (page: Pick<PageContent, "title">): string => page.title.slice(0, MOST_TITLE);

/** The page as the text the document holds: its title, then its text. */
const documentTextOf = (page: PageContent): string => `${titleOf(page)}\n\n${page.text}\n`;

export interface PageDocumentContext extends AttachmentContext {
  documents?: UserDocuments;
}

/**
 * Stores the page as one document under the interaction, then writes the hub's document record and its link to the interaction
 * in one change set. If either step fails the interaction stays confirmed and the page is reported as not stored: the page is
 * still the user's in OneNote, and no retry row is made for a page.
 */
export async function storePageDocument(
  context: PageDocumentContext, input: { itemId: string; interactionId: string; page: PageContent },
): Promise<PageDocumentState> {
  const { documents, reader } = context;
  const { itemId, interactionId, page } = input;
  if (!documents) return "retries_used_up";
  const id = pageDocumentIdOf(itemId);
  const stored = await documents.storeDocument({
    parent: { table: "interaction", recordId: interactionId }, hubDocumentId: id,
    fileName: `${libraryNameOf(titleOf(page))}.txt`, title: titleOf(page), documentType: STORE_TYPE,
    documentDate: CANBERRA_DATE.format(new Date(page.changedAt)), content: Buffer.from(documentTextOf(page), "utf8"),
  });
  if (stored.status === "failure") return "retries_used_up";

  const interaction = await reader.request.store.readRecord("interaction", interactionId, ["scope", "sensitivity"]);
  if (interaction.status === "failure") return "retries_used_up";
  const user = await reader.user();
  const { pointer } = stored.value;
  const writes: ChangeSetWrite[] = [
    {
      action: "create", table: "document", id,
      fields: {
        title: pointer.title, url: pointer.webUrl, driveId: pointer.ref.driveId, driveItemId: pointer.ref.itemId,
        documentType: RECORD_TYPE, sensitivityLabel: pointer.sensitivityLabelId ?? "", documentDate: pointer.documentDate,
        scope: interaction.value.scope, sensitivity: interaction.value.sensitivity, responsiblePerson: user.hubUserId,
      },
    },
    { action: "associate", table: "interaction", id: interactionId, relationship: "documents", targetId: id },
  ];
  const written = await writeLogged(context, writes, { table: "document", id });
  return written.status === "failure" ? "retries_used_up" : "stored";
}
