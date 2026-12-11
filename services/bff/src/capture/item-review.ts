// The review of one of the user's own items (FR-004, FR-005, FR-011, FR-015, FR-020, FR-045; contract CaptureReview).
// It is built from what was kept at save and from the register as the user may see it now; the mailbox and calendar are
// not read. Opening may close the item: a colleague may have recorded the same email or meeting first (FR-020). All of
// it is one read in the access log, and nothing is returned when that entry cannot be written.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import { failure } from "../access/access-request";
import { interactionTypesOf } from "../interactions/interaction-types";
import { isRemoved } from "../interactions/interaction-view";
import type { UserNotes } from "../onenote/notes-gateway";
import { hubUserNamesOf } from "../register/register-facts";
import type { RegisterReader } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import type { BackendAccessServices } from "../api/me-access-route";
import { closeAsRecorded, findRecorded, type Recorded } from "./already-recorded";
import { sensitivityChoicesOf } from "./capture-access";
import { withIdentityLock } from "./capture-locks";
import { asOneCaptureRead, type CaptureRecording } from "./capture-logging";
import { ownItem } from "./capture-records";
import { ONENOTE_PAGE, readPageOf, titleOf } from "./onenote-page";
import type { ListedFile, ListedPeople, ProposedFields } from "./fit-to-column";
import { proposePeople, type ProposedPerson } from "./people-matching";
import { automaticReplyPrefixes, marksOf, type ReviewMark } from "./review-marks";

/** The note text is not among them: it is read on its own, only for a user who holds the column profile. */
const ITEM_FIELDS = [
  "sourceType", "status", "proposedMatches", "proposedSummaryAndFields", "sharedIdentity", "interaction", "scope", "sensitivity",
  "sourceReference", "sourceTitle", "sourceChangedAt",
];
const CLOSED_INTERACTION_FIELDS = ["status", "state", "removal", "responsiblePerson", "subject", "occurredAt"];

export interface ReviewContext extends CaptureRecording {
  /** The user's sign-in address, so their own entry among the people is known to be them. */
  userAddress: string;
  /** F-020: the log writer, which closes an item's AI suggestion rows when the item is closed as already recorded. */
  access?: Pick<BackendAccessServices, "aiLogWriter">;
  /** The user's own OneNote notebooks, read to open a OneNote item (F-033). */
  notes?: UserNotes;
}

/** The contract's CaptureReview: the parts this module reads again after building it are typed. */
interface Review extends Record<string, unknown> {
  people: ProposedPerson[];
  marks: ReviewMark[];
}

const notFound = (): ReadResult<never> => ({ ok: false, failure: failure("openCaptureItem", "not_found") });

/** The contract's ProposedAttachment. */
export const proposedAttachment = (file: ListedFile) => ({
  attachmentKey: file.key, name: file.name, sizeBytes: file.size, storable: file.not === null, notSavedReason: file.not,
  // A picture inside the message is usually a signature or a logo.
  tickedByDefault: file.not === null && !file.inline,
});

/** The type to pre-select: the one proposed at save, unless the settings no longer offer it. */
async function offeredType(reader: RegisterReader, code: string | null): Promise<string | null> {
  if (code === null) return null;
  const type = (await interactionTypesOf(reader)).get(code);
  return type && !type.retired ? code : null;
}

/**
 * The review of a pasted note adds its text. Reading it opens an opinion field, so it is part of the request's one
 * access-log entry (FR-042). Without the column profile the text is not read at all, and the item can only be dismissed.
 */
async function withNote(reader: RegisterReader, review: Review): Promise<ReadResult<Review>> {
  const user = await reader.user();
  if (!user.holdsColumnProfile) {
    return { ok: true, value: { ...review, canConfirm: false, marks: [...review.marks, "note_masked"] } };
  }
  const read = await ownItem(reader.request, String(review.id), ["noteText"]);
  if (read.status === "failure") return { ok: false, failure: read };
  return { ok: true, value: { ...review, noteText: read.value.noteText ?? null } };
}

async function reviewOf({ reader, userAddress }: ReviewContext, item: StoredRecord): Promise<ReadResult<Review>> {
  const fields = JSON.parse(String(item.proposedSummaryAndFields)) as ProposedFields;
  const listed = JSON.parse(String(item.proposedMatches || '{"people":[],"notListed":0}')) as ListedPeople;
  const people = await proposePeople(reader, listed.people, Date.parse(fields.occurredAt), userAddress);
  if (!people.ok) return people;
  const prefixes = await automaticReplyPrefixes(reader);
  if (!prefixes.ok) return prefixes;
  const sourceType = String(item.sourceType);
  const user = await reader.user();
  return {
    ok: true,
    value: {
      id: item.id, version: item.version, status: "new", sourceType, title: fields.title,
      interactionType: await offeredType(reader, fields.interactionType),
      occurredAt: fields.occurredAt, endsAt: fields.endsAt,
      people: people.value, notListedCount: listed.notListed,
      attachments: fields.attachments.map(proposedAttachment), filesNotListedCount: fields.filesNotListed,
      noteText: null,
      marks: marksOf({ sourceType, title: fields.title, people: people.value, storedMarks: fields.storedMarks }, prefixes.value),
      canConfirm: true,
      scopeChoices: user.scopes, sensitivityChoices: sensitivityChoicesOf(user),
    },
  };
}

/** The contract's AlreadyRecorded. */
const alreadyRecordedOf = ({ kind, interaction, owner }: Recorded) => ({ kind, interactionId: interaction.id, owner });

/**
 * The review of a OneNote page (F-033 FR-019). The page is read now as its owner, so its title and changed time are as they
 * are in OneNote, and nothing of it is kept on the item. The page's text is opinion text, so without the column profile it
 * is not read and the item can only be dismissed, as a pasted note is. A page that cannot be read leaves the stored title and
 * time, and the item cannot be confirmed.
 */
async function pageReview(context: ReviewContext, item: StoredRecord): Promise<ReadResult<Record<string, unknown>>> {
  const { reader, notes } = context;
  const user = await reader.user();
  const base = {
    id: item.id, version: item.version, status: "new", sourceType: ONENOTE_PAGE, interactionType: null, endsAt: null,
    people: [], notListedCount: 0, attachments: [], filesNotListedCount: 0, noteText: null,
    scopeChoices: user.scopes, sensitivityChoices: sensitivityChoicesOf(user),
  };
  // Import always sets the changed time; the epoch only stops an item a person edited by hand from failing the whole review.
  const keptTime = Date.parse(String(item.sourceChangedAt));
  const kept = { title: String(item.sourceTitle ?? ""), occurredAt: new Date(Number.isNaN(keptTime) ? 0 : keptTime).toISOString() };
  if (!user.holdsColumnProfile) return { ok: true, value: { ...base, ...kept, marks: ["note_masked"], canConfirm: false } };
  const read = notes ? await readPageOf(notes, String(item.sourceReference)) : undefined;
  if (read?.status !== "success") return { ok: true, value: { ...base, ...kept, marks: [], canConfirm: false } };
  return { ok: true, value: { ...base, title: titleOf(read.value), occurredAt: new Date(read.value.changedAt).toISOString(), marks: [], canConfirm: true } };
}

/** A waiting item's review, closed or held back when a colleague has already recorded its email or meeting. */
async function openWaiting(context: ReviewContext, item: StoredRecord): Promise<ReadResult<Record<string, unknown>>> {
  if (item.sourceType === ONENOTE_PAGE) return pageReview(context, item);
  const review = await reviewOf(context, item);
  if (!review.ok) return review;
  if (item.sourceType === "note") return withNote(context.reader, review.value);
  if (!item.sharedIdentity) return review;
  const matched = review.value.people.flatMap((person) => person.personId ?? []);
  const found = await findRecorded(context.reader, String(item.sharedIdentity), matched);
  if (!found.ok) return found;
  const recorded = found.value;
  if (!recorded) return review;

  const held = { ...review.value, canConfirm: false, alreadyRecorded: alreadyRecordedOf(recorded) };
  if (recorded.kind === "needs_owner") {
    return { ok: true, value: { ...held, marks: [...held.marks, "already_recorded_needs_owner"] } };
  }
  const closed = await closeAsRecorded(context, item, recorded.interaction.id, context.access ?? {});
  return closed.status === "failure" ? { ok: false, failure: closed } : { ok: true, value: { ...held, status: "confirmed" } };
}

/**
 * The answer for an item closed earlier against a colleague's interaction, so opening it twice says the same thing. The
 * item holds no values any more, so the title and time are the interaction's. The user's own confirmed items, and one
 * whose interaction they may no longer open, are `not_found`.
 */
async function openClosed({ reader }: ReviewContext, item: StoredRecord): Promise<ReadResult<Record<string, unknown>>> {
  const read = await reader.readOne("interaction", String(item.interaction), CLOSED_INTERACTION_FIELDS);
  if (!read.ok) return read;
  const interaction = read.value;
  const user = await reader.user();
  if (!interaction || isRemoved(interaction) || interaction.responsiblePerson === user.hubUserId) return notFound();

  const ownerId = String(interaction.responsiblePerson);
  const names = await hubUserNamesOf(reader, [ownerId]);
  if (!names.ok) return names;
  return {
    ok: true,
    value: {
      id: item.id, version: item.version, status: "confirmed", sourceType: item.sourceType, title: interaction.subject,
      occurredAt: interaction.occurredAt, people: [], attachments: [], marks: [], canConfirm: false,
      alreadyRecorded: alreadyRecordedOf({ kind: "closed", interaction, owner: names.value(ownerId) }),
      scopeChoices: [], sensitivityChoices: [],
    },
  };
}

async function openNow(context: ReviewContext, itemId: string): Promise<ReadResult<Record<string, unknown>>> {
  const readItem = () => ownItem(context.reader.request, itemId, ITEM_FIELDS);
  const open = async (): Promise<ReadResult<Record<string, unknown>>> => {
    const item = await readItem();
    if (item.status === "failure") return { ok: false, failure: item };
    if (item.value.status === "new") return openWaiting(context, item.value);
    return item.value.status === "confirmed" && item.value.interaction ? openClosed(context, item.value) : notFound();
  };
  const first = await readItem();
  if (first.status === "failure") return { ok: false, failure: first };
  // `open` reads the item again inside the lock: someone may have closed or confirmed it while this call waited.
  return first.value.sharedIdentity ? withIdentityLock(String(first.value.sharedIdentity), open) : open();
}

/**
 * Opens one item. Another user's item, a made-up id and a dismissed item are the same `not_found`, so the reply never
 * says an item exists.
 */
export async function openItem(context: ReviewContext, itemId: string): Promise<ReadResult<Record<string, unknown>>> {
  const opened = await asOneCaptureRead(context.reader, "openCaptureItem", () => openNow(context, itemId), (reply) => reply.ok);
  // The access log itself failing arrives as a bare failure rather than a read result.
  return "ok" in opened ? opened : { ok: false, failure: opened as ConnectorFailureResult };
}
