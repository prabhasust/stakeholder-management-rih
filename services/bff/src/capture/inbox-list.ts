// The capture inbox: the user's own new items, newest first, and how many there are (FR-013, FR-045; contract
// CaptureItemPage and CaptureCount). Built from what the items keep, so no mailbox or calendar is read. The note text is
// never asked for.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorResult } from "../../../../connectors/shared/result";
import type { RegisterReader } from "../register/register-reads";
import { asOneCaptureRead } from "./capture-logging";
import { ownItems } from "./capture-records";
import { ONENOTE_PAGE } from "./onenote-page";
import type { ProposedFields } from "./fit-to-column";
import { automaticReplyPrefixes, marksOf } from "./review-marks";

/** The only marks a line of the list shows; the others need the register, which only the review reads. */
const LIST_MARKS = ["automatic_reply", "meeting_cancelled"];
/** The count stops here and says there are more. */
const MOST_COUNTED = 999;

const DATE_PARTS = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Sydney", day: "numeric", month: "short", year: "numeric" });

/** "27 Nov 2026" in Canberra time, as the web app writes dates (apps/web/src/shared/format/date-time.ts). */
function canberraDate(instant: string): string {
  const parts = Object.fromEntries(DATE_PARTS.formatToParts(new Date(instant)).map((part) => [part.type, part.value]));
  return `${parts.day} ${parts.month} ${parts.year}`;
}

function summaryOf(item: StoredRecord, prefixes: readonly string[]) {
  if (item.sourceType === ONENOTE_PAGE) {
    // A OneNote item keeps its title and changed time and nothing to propose, so it has no marks (F-033).
    return { id: item.id, sourceType: ONENOTE_PAGE, title: String(item.sourceTitle ?? ""), date: String(item.sourceChangedAt ?? item.createdOn), marks: [] as string[] };
  }
  const fields = JSON.parse(String(item.proposedSummaryAndFields)) as ProposedFields;
  const sourceType = String(item.sourceType);
  // A note has no subject of its own, and its first words are not shown outside the review.
  const title = sourceType === "note" ? `Notes added ${canberraDate(String(item.createdOn))}` : fields.title;
  const marks = marksOf({ sourceType, title: fields.title, people: [], storedMarks: fields.storedMarks }, prefixes);
  return { id: item.id, sourceType, title, date: fields.occurredAt, marks: marks.filter((mark) => LIST_MARKS.includes(mark)) };
}

export interface InboxPage {
  items: Array<ReturnType<typeof summaryOf>>;
  /** The store's cursor; the door signs it before it leaves the backend. */
  nextCursor?: string;
}

export function readInboxPage(reader: RegisterReader, pageSize: number, cursor?: string): Promise<ConnectorResult<InboxPage>> {
  return asOneCaptureRead(reader, "listCaptureItems", async (): Promise<ConnectorResult<InboxPage>> => {
    const page = await ownItems(reader.request, {
      where: { status: "new" }, orderBy: { field: "createdOn", direction: "desc" },
      fields: ["sourceType", "proposedSummaryAndFields", "createdOn", "sourceTitle", "sourceChangedAt"], pageSize, cursor,
    });
    if (page.status === "failure") return page;
    const prefixes = await automaticReplyPrefixes(reader);
    if (!prefixes.ok) return prefixes.failure;
    const items = page.value.records.map((item) => summaryOf(item, prefixes.value));
    return { ...page, value: { items, nextCursor: page.value.nextCursor } };
  }, (reply) => reply.status === "success");
}

export interface InboxCount {
  newCount: number;
  more: boolean;
}

export function countNewItems(reader: RegisterReader): Promise<ConnectorResult<InboxCount>> {
  return asOneCaptureRead(reader, "getCaptureCount", async (): Promise<ConnectorResult<InboxCount>> => {
    let counted = 0;
    let cursor: string | undefined;
    for (;;) {
      const page = await ownItems(reader.request, { where: { status: "new" }, fields: ["status"], pageSize: 100, cursor });
      if (page.status === "failure") return page;
      counted += page.value.records.length;
      cursor = page.value.nextCursor;
      if (cursor === undefined || counted > MOST_COUNTED) {
        return { ...page, value: { newCount: Math.min(counted, MOST_COUNTED), more: counted > MOST_COUNTED } };
      }
    }
  }, (reply) => reply.status === "success");
}
