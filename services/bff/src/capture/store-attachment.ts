// One attempt to store one kept file (FR-021, FR-023, FR-024; data-model §11 and §12). The file is read again from the
// user's own mailbox and stored through F-007, which puts it in the folder of the interaction's team and level as they
// are now, and labels it. Capture keeps none of the content and makes no label call of its own: a missing label is tried
// again by storing again under the same id, which finds the same file.
import type { ChangeSetWrite, StoredRecord } from "../../../../connectors/record-store/port";
import type { DocumentPointer } from "../../../../connectors/document-store/port";
import {
  afterFailure, afterMailFailure, endRow, openInteractionOf, rowUpdate, writeLogged, type AttachmentContext, type AttachmentState,
} from "./waiting-row";

/** What F-007 is told the file is. The hub's own document record calls it correspondence. */
const STORE_TYPE = "formal-letter";
const RECORD_TYPE = "Correspondence";
const MOST_FILE_NAME = 120;
const MOST_TITLE = 200;
/** Canberra keeps Sydney's time; `en-CA` writes a date as YYYY-MM-DD. */
const CANBERRA_DATE = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney" });

/** The attachment's name without the characters a document library refuses, cut so its ending is kept. */
export function libraryNameOf(name: string): string {
  const safe = name.replace(/[/\\:*?"<>|]/g, "-");
  if (safe.length <= MOST_FILE_NAME) return safe || "attachment";
  const ending = /\.[A-Za-z0-9]{1,10}$/.exec(safe)?.[0] ?? "";
  return safe.slice(0, MOST_FILE_NAME - ending.length) + ending;
}

/**
 * The one change set of a stored file: its document record, the link to the interaction, and the waiting row done with.
 * The record's id is the row's `hubDocumentId`, so an attempt whose answer was lost cannot make a second one.
 */
async function recordDocument(
  context: AttachmentContext, row: StoredRecord, interaction: StoredRecord, pointer: DocumentPointer,
): Promise<AttachmentState> {
  const id = String(row.hubDocumentId);
  const user = await context.reader.user();
  const writes: ChangeSetWrite[] = [
    {
      action: "create", table: "document", id,
      fields: {
        title: pointer.title, url: pointer.webUrl, driveId: pointer.ref.driveId, driveItemId: pointer.ref.itemId,
        documentType: RECORD_TYPE, sensitivityLabel: pointer.sensitivityLabelId ?? "", documentDate: pointer.documentDate,
        scope: interaction.scope, sensitivity: interaction.sensitivity, responsiblePerson: user.hubUserId,
      },
    },
    { action: "associate", table: "interaction", id: interaction.id, relationship: "documents", targetId: id },
    rowUpdate(row, { attachmentState: "stored", attempts: Number(row.attempts) + 1, state: "archived" }),
  ];
  const written = await writeLogged(context, writes, { table: "document", id });
  return written.status === "failure" ? afterFailure(context, row, written.error) : "stored";
}

/** Tries one file once, writes on its row what happened, and returns the state the file is in now. */
export async function tryStore(context: AttachmentContext, row: StoredRecord): Promise<AttachmentState> {
  const found = await openInteractionOf(context, row);
  if ("failure" in found) return afterFailure(context, row, found.failure);
  if (!found.interaction) return endRow(context, row, "interaction_closed");
  const { mail, documents } = context;
  if (!mail || !documents) return afterFailure(context, row, { category: "unavailable" });

  const message = await mail.readSavedMessage(String(row.messageRef));
  if (message.status === "failure") return afterMailFailure(context, row, message.error);
  const file = await mail.readAttachment(String(row.messageRef), String(row.attachmentRef));
  if (file.status === "failure") return afterMailFailure(context, row, file.error);

  const stored = await documents.storeDocument({
    parent: { table: "interaction", recordId: found.interaction.id },
    hubDocumentId: String(row.hubDocumentId),
    fileName: libraryNameOf(String(row.attachmentName)),
    title: String(row.attachmentName).slice(0, MOST_TITLE),
    documentType: STORE_TYPE,
    documentDate: CANBERRA_DATE.format(new Date(message.value.receivedAt)),
    content: file.value.content,
  });
  if (stored.status === "failure") return afterFailure(context, row, stored.error);
  if (stored.value.outcome === "stored_label_not_applied") {
    return afterFailure(context, row, { category: stored.value.labelFailure ?? "unavailable" }, "label_not_applied");
  }
  return recordDocument(context, row, found.interaction, stored.value.pointer);
}
