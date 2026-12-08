// The review of one of the user's own new items (FR-004, FR-005, FR-011, FR-015, FR-045; contract CaptureReview). It is
// built from what was kept at save and from the register as the user may see it now; the mailbox and calendar are not
// read. All of it is one read in the access log, and nothing is returned when that entry cannot be written.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import { failure } from "../access/access-request";
import { interactionTypesOf } from "../interactions/interaction-types";
import type { RegisterReader } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import { sensitivityChoicesOf } from "./capture-access";
import { asOneCaptureRead } from "./capture-logging";
import { ownItem } from "./capture-records";
import type { ListedFile, ListedPeople, ProposedFields } from "./fit-to-column";
import { proposePeople } from "./people-matching";
import { automaticReplyPrefixes, marksOf } from "./review-marks";

/** Only these are asked for, so the note text is not read here. */
const ITEM_FIELDS = ["sourceType", "status", "proposedMatches", "proposedSummaryAndFields"];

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

async function reviewOf(reader: RegisterReader, item: StoredRecord): Promise<ReadResult<Record<string, unknown>>> {
  const fields = JSON.parse(String(item.proposedSummaryAndFields)) as ProposedFields;
  const listed = JSON.parse(String(item.proposedMatches || '{"people":[],"notListed":0}')) as ListedPeople;
  const people = await proposePeople(reader, listed.people, Date.parse(fields.occurredAt));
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

/**
 * Opens one item. Another user's item, a made-up id and (for now) a closed item are the same `not_found`, so the reply
 * never says an item exists.
 */
export async function openItem(reader: RegisterReader, itemId: string): Promise<ReadResult<Record<string, unknown>>> {
  const opened = await asOneCaptureRead(reader, "openCaptureItem", async () => {
    const item = await ownItem(reader.request, itemId, ITEM_FIELDS);
    if (item.status === "failure") return { ok: false as const, failure: item };
    return item.value.status === "new" ? reviewOf(reader, item.value) : notFound();
  }, (reply) => reply.ok);
  // The access log itself failing arrives as a bare failure rather than a read result.
  return "ok" in opened ? opened : { ok: false, failure: opened as ConnectorFailureResult };
}
