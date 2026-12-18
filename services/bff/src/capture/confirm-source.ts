// What a confirm may keep as the interaction's source, and which files it keeps (FR-016, FR-021, FR-030). An email is
// read again now, as the user, so the files are matched against the message as it is. A meeting keeps the item's own
// reference and the calendar is not read. A note has no source.
import type { PageContent } from "../../../../connectors/onenote-notes/port";
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { ATTACHMENT_NOT_LISTED, SOURCE_GONE, SOURCE_UNAVAILABLE } from "../api/capture-refusals";
import type { RegisterDoorOutcome } from "../api/register-door-call";
import type { SourceAcceptance } from "../interactions/confirmed-write";
import type { UserNotes } from "../onenote/notes-gateway";
import type { UserMail } from "../outlook/mail-gateway";
import type { AttachmentChoice } from "./confirm-request";
import type { KeptFile } from "./confirm-writes";
import { attachmentKeyOf, listedFileOf } from "./fit-to-column";
import { ONENOTE_PAGE, readPageOf } from "./onenote-page";

const MOST_ATTACHMENTS = 250;

export interface ConfirmedSource {
  acceptance: SourceAcceptance;
  keptFiles: KeptFile[];
  /** A OneNote page read for this confirm, which is stored as a document once the interaction is saved. */
  page?: PageContent;
}

type Checked = ConfirmedSource | { refusal: RegisterDoorOutcome };

/** The choices must name every file that can be stored, once each, and nothing else. */
function namesExactly(choices: readonly AttachmentChoice[], storable: readonly KeptFile[]): boolean {
  const chosen = new Set(choices.map((choice) => choice.attachmentKey));
  return choices.length === storable.length && chosen.size === storable.length && storable.every((file) => chosen.has(file.key));
}

async function emailSource(mail: UserMail | undefined, reference: string, choices: readonly AttachmentChoice[]): Promise<Checked> {
  if (!mail) return { refusal: SOURCE_UNAVAILABLE };
  const read = await mail.readSavedMessage(reference);
  if (read.status === "failure") {
    const gone = read.error.category === "not_found" || read.error.category === "forbidden";
    return { refusal: gone ? SOURCE_GONE : SOURCE_UNAVAILABLE };
  }
  const { attachments } = read.value;
  if (attachments.length > MOST_ATTACHMENTS) return { refusal: SOURCE_UNAVAILABLE };
  const storable = attachments.filter((file) => listedFileOf(file).not === null)
    .map((file) => ({ key: attachmentKeyOf(file.attachmentRef), attachmentRef: file.attachmentRef, name: file.name }));
  if (!namesExactly(choices, storable)) return { refusal: ATTACHMENT_NOT_LISTED };
  const kept = new Set(choices.filter((choice) => choice.keep).map((choice) => choice.attachmentKey));
  return {
    // The read just made is F-016's own test of a chosen email: the user can open it now.
    acceptance: { kind: "checked-by-f016", source: { sourceType: "email", id: reference } },
    keptFiles: storable.filter((file) => kept.has(file.key)),
  };
}

/**
 * A OneNote page is read again now as its owner, so a page that is gone or no longer theirs stops the confirm before anything
 * is written. The page is held for the document the confirm stores after the interaction is saved (F-033 FR-019).
 */
async function pageSource(notes: UserNotes | undefined, reference: string, choices: readonly AttachmentChoice[]): Promise<Checked> {
  if (choices.length > 0) return { refusal: ATTACHMENT_NOT_LISTED };
  if (!notes) return { refusal: SOURCE_UNAVAILABLE };
  const read = await readPageOf(notes, reference);
  if (read.status === "failure") {
    const gone = read.error.category === "not_found" || read.error.category === "forbidden";
    return { refusal: gone ? SOURCE_GONE : SOURCE_UNAVAILABLE };
  }
  return { acceptance: { kind: "own-capture-item", sourceType: ONENOTE_PAGE, reference }, keptFiles: [], page: read.value };
}

/** @param item the confirming user's own waiting item, so its reference is one they saved or were offered */
export async function confirmedSourceOf(
  sources: { mail?: UserMail; notes?: UserNotes }, item: StoredRecord, choices: readonly AttachmentChoice[],
): Promise<Checked> {
  const reference = String(item.sourceReference);
  if (item.sourceType === "email") return emailSource(sources.mail, reference, choices);
  if (item.sourceType === ONENOTE_PAGE) return pageSource(sources.notes, reference, choices);
  if (choices.length > 0) return { refusal: ATTACHMENT_NOT_LISTED };
  const acceptance: SourceAcceptance = item.sourceType === "calendar-event"
    ? { kind: "own-capture-item", sourceType: "calendar-event", reference }
    : { kind: "note" };
  return { acceptance, keptFiles: [] };
}
