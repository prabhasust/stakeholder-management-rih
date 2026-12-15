// The original beside the review (FR-007, FR-014, FR-022; contract CaptureSource): read now, as the user, from their
// own mailbox or calendar, shown as plain text and never kept. A meeting is read only while calendar matching is on for
// the user. The one thing that may be written is the "cancelled" mark of a meeting.
import type { CalendarEvent } from "../../../../connectors/outlook-calendar/port";
import type { SavedMessage } from "../../../../connectors/outlook-mail/port";
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorFailureResult, ConnectorResult } from "../../../../connectors/shared/result";
import { currentDecision } from "./calendar-matching";
import { markMeetingCancelled } from "./cancelled-meetings";
import { asOneCaptureRead } from "./capture-logging";
import { ownItem } from "./capture-records";
import { listedFileOf, type ProposedFields } from "./fit-to-column";
import { instantOf } from "./inbox-items";
import { proposedAttachment } from "./item-review";
import { ONENOTE_PAGE, readPageOf, titleOf } from "./onenote-page";
import type { SaveContext } from "./save-to-inbox";

const MOST_SUBJECT = 200;
const MOST_FROM = 320;
const MOST_BODY = 100_000;
const MOST_ATTACHMENTS = 250;

export type SourceContext = Omit<SaveContext, "userAddress">;

export interface CaptureSource {
  outcome: "opened" | "matching_off" | "source_gone" | "unavailable" | "no_source";
  [detail: string]: unknown;
}

export type SourceReply =
  | { kind: "source"; source: CaptureSource }
  /** The item is no longer waiting. */
  | { kind: "closed" }
  /** The item is not there, or the record store or the access log failed. */
  | { kind: "failed"; failure: ConnectorFailureResult };

const shown = (source: CaptureSource): SourceReply => ({ kind: "source", source });

const ENTITIES: Record<string, string> = { lt: "<", gt: ">", quot: '"', "#39": "'", nbsp: " ", amp: "&" };

/** The body as text. The web app shows it as text too, so nothing left of a tag can ever run. */
export function plainTextOf(body: { format: "text" | "html"; content: string }): string {
  if (body.format === "text") return body.content.slice(0, MOST_BODY);
  const text = body.content
    .replace(/<(head|script|style)\b[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<br\s*\/?>|<\/(p|div|li|tr|h[1-6])\s*>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&(lt|gt|quot|#39|nbsp|amp);/g, (_entity, name: string) => ENTITIES[name])
    .replace(/\n{2,}/g, "\n")
    .trim();
  return text.slice(0, MOST_BODY);
}

const openedEmail = (message: SavedMessage): CaptureSource => ({
  outcome: "opened",
  subject: message.subject.slice(0, MOST_SUBJECT),
  from: (message.sender.name || message.sender.workEmail).slice(0, MOST_FROM),
  sentAt: new Date(message.sentAt).toISOString(),
  bodyText: plainTextOf(message.body),
  // The mail connector gives no web address for a message.
  openInOutlookUrl: null,
  attachments: message.attachments.map(listedFileOf).map(proposedAttachment),
});

const openedMeeting = (event: CalendarEvent): CaptureSource => ({
  outcome: "opened",
  subject: event.subject.slice(0, MOST_SUBJECT),
  start: instantOf(event.start)?.toISOString(),
  end: instantOf(event.end)?.toISOString(),
  bodyText: plainTextOf(event.body),
  openInOutlookUrl: null,
});

async function emailSource(context: SourceContext, reference: string): Promise<SourceReply> {
  if (!context.mail) return shown({ outcome: "unavailable" });
  const read = await context.mail.readSavedMessage(reference);
  if (read.status === "failure") {
    const gone = read.error.category === "not_found" || read.error.category === "forbidden";
    return shown({ outcome: gone ? "source_gone" : "unavailable" });
  }
  if (read.value.attachments.length > MOST_ATTACHMENTS) return shown({ outcome: "unavailable" });
  return shown(openedEmail(read.value));
}

async function meetingOriginal(context: SourceContext, item: StoredRecord): Promise<SourceReply> {
  const { reader, now, matchingSwitchedOn, calendar } = context;
  const decision = await currentDecision({ reader, now, switchedOn: matchingSwitchedOn });
  if (decision.status === "failure") return { kind: "failed", failure: decision };
  if (decision.value.state !== "on") return shown({ outcome: "matching_off" });
  if (!calendar) return shown({ outcome: "unavailable" });

  const read = await calendar.readEvent({ eventRef: String(item.sourceReference), optInState: "opted_in" });
  // A meeting that is gone is "unavailable" too: the words for `source_gone` are about an email.
  if (read.status === "failure") return shown({ outcome: "unavailable" });
  const fields = JSON.parse(String(item.proposedSummaryAndFields)) as ProposedFields;
  if (read.value.isCancelled && !fields.storedMarks.includes("meeting_cancelled")) {
    // If the mark cannot be written the original is still shown, and the next look tries again.
    await markMeetingCancelled(context, item, fields);
  }
  return shown(openedMeeting(read.value));
}

/**
 * A OneNote page, read now as its owner and shown as plain text, never kept (F-033 FR-019, FR-042). The page's text is opinion
 * text, so a user without the column profile is shown nothing of it. A page that is gone is `source_gone`.
 */
async function pageSource(context: SourceContext, reference: string): Promise<SourceReply> {
  const { notes, reader } = context;
  if (!notes) return shown({ outcome: "unavailable" });
  if (!(await reader.user()).holdsColumnProfile) return shown({ outcome: "no_source" });
  const read = await readPageOf(notes, reference);
  if (read.status === "failure") {
    const gone = read.error.category === "not_found" || read.error.category === "forbidden";
    return shown({ outcome: gone ? "source_gone" : "unavailable" });
  }
  return shown({ outcome: "opened", subject: titleOf(read.value), bodyText: read.value.text.slice(0, MOST_BODY), openInOutlookUrl: null });
}

export async function viewItemSource(context: SourceContext, itemId: string): Promise<SourceReply> {
  const { reader } = context;
  const found: ConnectorResult<StoredRecord> = await asOneCaptureRead(reader, "getCaptureItemSource",
    () => ownItem(reader.request, itemId, ["sourceType", "status", "sourceReference", "proposedSummaryAndFields"]),
    (read) => read.status === "success");
  if (found.status === "failure") return { kind: "failed", failure: found };
  const item = found.value;
  if (item.status !== "new") return { kind: "closed" };
  if (item.sourceType === "email") return emailSource(context, String(item.sourceReference));
  if (item.sourceType === "calendar-event") return meetingOriginal(context, item);
  if (item.sourceType === ONENOTE_PAGE) return pageSource(context, String(item.sourceReference));
  return shown({ outcome: "no_source" });
}
