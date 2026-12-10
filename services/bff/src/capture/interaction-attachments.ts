// What an interaction's page shows of its files (FR-021, FR-024): the documents the user may open, and the user's own
// kept files that are not stored. The caller has already checked that the user may open the interaction.
import { documentPageAddressOf } from "../documents/document-address";
import type { RegisterReader } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import { ownWaitingAttachments } from "./capture-records";

const MOST_DOCUMENTS = 250;
const KEY_LENGTH = 16;

export interface AttachmentStatusList {
  attachments: Array<{ name: string; state: string }>;
  /** Files that have no row of their own yet, so no name to show (data-model §9.2). */
  moreFiles?: { count: number; state: string };
}

/** The user's own files of this interaction that are not stored. A stored file's row is archived, so it is not read. */
export async function attachmentStatusOf(reader: RegisterReader, interactionId: string): Promise<ReadResult<AttachmentStatusList>> {
  const status: AttachmentStatusList = { attachments: [] };
  let cursor: string | undefined;
  do {
    const page = await ownWaitingAttachments(reader.request, {
      where: { interaction: interactionId }, fields: ["attachmentName", "attachmentState", "pendingFileKeys"], pageSize: 100, cursor,
    });
    if (page.status === "failure") return { ok: false, failure: page };
    for (const row of page.value.records) {
      const state = String(row.attachmentState);
      if (row.pendingFileKeys) status.moreFiles = { count: String(row.pendingFileKeys).length / KEY_LENGTH, state };
      else status.attachments.push({ name: String(row.attachmentName), state });
    }
    cursor = page.value.nextCursor;
  } while (cursor !== undefined);
  return { ok: true, value: status };
}

/** The interaction's documents that were stored with their label. One the user may not open is left out by F-006. */
export async function documentsOf(reader: RegisterReader, interactionId: string) {
  const related = await reader.request.store.listRelated("interaction", interactionId, "documents", { fields: ["title"] });
  if (related.status === "failure") return { ok: false as const, failure: related };
  const ids = related.value.records.map((record) => record.id).slice(0, MOST_DOCUMENTS);
  const read = await reader.listIn("document", "id", ids, {
    fields: ["title", "driveId", "driveItemId", "documentDate", "sensitivityLabel", "scope", "sensitivity"],
  });
  if (!read.ok) return read;
  const documents = read.value.filter((row) => row.sensitivityLabel)
    .map((row) => ({
      id: row.id, title: String(row.title), sensitivity: String(row.sensitivity), documentDate: String(row.documentDate),
      // F-024 CR-F024-06: the row opens the hub's document page, which decides again who may open it.
      openUrl: documentPageAddressOf({ driveId: String(row.driveId), itemId: String(row.driveItemId) }),
    }))
    .sort((first, second) => first.title.localeCompare(second.title));
  return { ok: true as const, value: { documents } };
}
