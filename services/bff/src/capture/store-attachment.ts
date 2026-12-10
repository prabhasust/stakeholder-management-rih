// One attempt to store one kept file (FR-021, FR-023, FR-024; data-model §11 and §12). The file is read again from the
// user's own mailbox and stored through F-007, which puts it in the folder of the interaction's team and level as they
// are now, and labels it. Capture keeps none of the content and makes no label call of its own: a missing label is tried
// again by storing again under the same id, which finds the same file.
// F-024 CR-F024-05: the file becomes a document like any other. Its record names the interaction as its parent, holds the
// file's name and size and its label state, and the retention label of the interaction's mapping goes in the same store
// call. With no mapping the file is stored with its sensitivity label only and its label state is `not_applied`.
import type { ChangeSetWrite, StoredRecord } from "../../../../connectors/record-store/port";
import type { DocumentPointer } from "../../../../connectors/document-store/port";
import { readDocumentSettings } from "../documents/document-settings";
import type { GatewayStoreInput } from "../documents/documents-gateway";
import {
  afterFailure, afterMailFailure, endRow, openInteractionOf, rowUpdate, writeLogged, type AttachmentContext, type AttachmentState,
} from "./waiting-row";

/** What F-007 is told the file is. The hub's own document record calls it correspondence. */
const STORE_TYPE = "formal-letter";
const RECORD_TYPE = "Correspondence";
const MOST_FILE_NAME = 120;
const MOST_TITLE = 200;
/**
 * How long the label connector (CON-12, through F-007's store step) asks a caller to wait once its 10 requests a second
 * are used. Each stored file makes two label requests, the sensitivity label and then the retention label, so the 10
 * files tried at confirm need 20 in a row. Waiting this long once lets a throttled file be labelled in the same
 * attempt instead of at the next retry (coordinator under DLG-001, 10 Dec 2026, T048).
 */
const LABEL_LIMIT_WAIT_MILLISECONDS = 1_000;
/** Canberra keeps Sydney's time; `en-CA` writes a date as YYYY-MM-DD. */
const CANBERRA_DATE = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney" });

/** The attachment's name without the characters a document library refuses, cut so its ending is kept. */
function libraryNameOf(name: string): string {
  const safe = name.replace(/[/\\:*?"<>|]/g, "-");
  if (safe.length <= MOST_FILE_NAME) return safe || "attachment";
  const ending = /\.[A-Za-z0-9]{1,10}$/.exec(safe)?.[0] ?? "";
  return safe.slice(0, MOST_FILE_NAME - ending.length) + ending;
}

/** What the store step was given and stored, for the document record. */
interface StoredFile {
  pointer: DocumentPointer;
  fileName: string;
  fileSize: number;
  /** The retention label sent with the file, or undefined when the interaction kind has no mapping. */
  retentionLabelName: string | undefined;
}

/**
 * The one change set of a stored file: its document record, the link to the interaction, and the waiting row done with.
 * The record's id is the row's `hubDocumentId`, so an attempt whose answer was lost cannot make a second one.
 * The `documents` link stays, because F-016's and F-018's own readers find an interaction's files through it.
 */
async function recordDocument(
  context: AttachmentContext, row: StoredRecord, interaction: StoredRecord, file: StoredFile,
): Promise<AttachmentState> {
  const id = String(row.hubDocumentId);
  const user = await context.reader.user();
  const { pointer } = file;
  const writes: ChangeSetWrite[] = [
    {
      action: "create", table: "document", id,
      fields: {
        title: pointer.title, url: pointer.webUrl, driveId: pointer.ref.driveId, driveItemId: pointer.ref.itemId,
        documentType: RECORD_TYPE, sensitivityLabel: pointer.sensitivityLabelId ?? "", documentDate: pointer.documentDate,
        scope: interaction.scope, sensitivity: interaction.sensitivity, responsiblePerson: user.hubUserId,
        parentTable: "srih_interaction", parentRecord: interaction.id, fileName: file.fileName, fileSize: file.fileSize,
        ...(file.retentionLabelName === undefined
          ? { labelState: "not_applied" }
          : { labelState: "applied", retentionLabel: file.retentionLabelName }),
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
  // The interaction's retention label, read now as the user; settings that cannot be read are tried again later.
  const settings = await readDocumentSettings(context.reader);
  if (!settings.ok) return afterFailure(context, row, settings.failure.error);
  const retentionLabelName = settings.value?.mappings.find((mapping) => mapping.parentTable === "interaction")?.retentionLabelName;

  const fileName = libraryNameOf(String(row.attachmentName));
  const storeRequest: GatewayStoreInput = {
    parent: { table: "interaction", recordId: found.interaction.id },
    hubDocumentId: String(row.hubDocumentId),
    fileName,
    title: String(row.attachmentName).slice(0, MOST_TITLE),
    documentType: STORE_TYPE,
    documentDate: CANBERRA_DATE.format(new Date(message.value.receivedAt)),
    content: file.value.content,
    ...(retentionLabelName === undefined ? {} : { retentionLabelName }),
  };
  let stored = await documents.storeDocument(storeRequest);
  // The label connector was busy: wait for it once, then store again. The same id finds the same file, so the second
  // store only labels it. A second throttled reply is left to the next retry, like any other label failure.
  if (stored.status === "success" && stored.value.labelFailure === "throttled") {
    await new Promise((resolve) => setTimeout(resolve, LABEL_LIMIT_WAIT_MILLISECONDS));
    stored = await documents.storeDocument(storeRequest);
  }
  if (stored.status === "failure") return afterFailure(context, row, stored.error);
  if (stored.value.outcome === "stored_label_not_applied") {
    return afterFailure(context, row, { category: stored.value.labelFailure ?? "unavailable" }, "label_not_applied");
  }
  return recordDocument(context, row, found.interaction, {
    pointer: stored.value.pointer, fileName, fileSize: file.value.content.length, retentionLabelName,
  });
}
