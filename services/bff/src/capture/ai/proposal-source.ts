// F-020 T033 (FR-003, FR-004, NFR-PRV-03; P-07, P-12): builds what the assistant is sent for one capture item, read now
// as the user from their own mailbox or calendar. Only the parts the contract lists go: subject, who, when and the body
// as plain text. Never an attachment, never a note (a note is stopped before this runs), never a hub record.
// A body over 32,000 characters is cut as it is written in JSON, so the cut never lands inside an escape, and the request
// says it was cut. A meeting is read only while calendar matching is on for the user (F-018 FR-022).
import type { CaptureParty, CaptureProposalRequest } from "../../../../../connectors/assistant/port";
import type { ConnectorFailureResult } from "../../../../../connectors/shared/result";
import { currentDecision } from "../calendar-matching";
import { cutAsWritten } from "../fit-to-column";
import { instantOf } from "../inbox-items";
import { plainTextOf, type SourceContext } from "../item-source";
import { sourcePeopleOfEvent, sourcePeopleOfMessage, type SourcePerson } from "../source-people";
import { MOST_BODY_SENT } from "./proposal-limits";

const MOST_SUBJECT = 255;
const MOST_NAME = 80;
const MOST_ADDRESS = 254;
const MOST_PARTIES = 25;

type DistributiveOmit<T, Key extends PropertyKey> = T extends unknown ? Omit<T, Key> : never;

/** The request without the two parts the door decides: its identifier and the fields in Suggest mode. */
export type SourceFields = DistributiveOmit<CaptureProposalRequest, "requestIdentifier" | "requestedFields">;

export type ProposalSourceReply =
  /** `bodyText` is the body as sent: spans of the summary are checked against it. `namesText` is all the text a name may occur in. */
  | { kind: "ready"; fields: SourceFields; bodyText: string; namesText: string }
  /** Calendar matching is not on for the user, so their calendar is not read (P-07). */
  | { kind: "opted_out" }
  /** The email or meeting is no longer there for this user. */
  | { kind: "source_gone" }
  /** The mailbox or calendar could not be read now. The item is asked about again at the next opening. */
  | { kind: "unavailable" }
  /** The record store failed while the matching decision was read. */
  | { kind: "failed"; failure: ConnectorFailureResult };

/** Everything the assistant was shown in which it may have read a name: the subject, the people listed and the body. */
function textOfNames(fields: SourceFields): string {
  const parties = fields.sourceKind === "email" ? [fields.from, ...fields.to] : [fields.organiser, ...fields.attendees];
  return [fields.subject, ...parties.map((party) => party.name), fields.body].join("\n");
}

const ready = (fields: SourceFields, body: string): ProposalSourceReply =>
  ({ kind: "ready", fields, bodyText: body, namesText: textOfNames(fields) });

/** The body cut at 32,000 characters as written. `bodyCut` says whether anything was left out. */
function bodyToSend(text: string): { body: string; bodyCut: boolean } {
  const body = cutAsWritten(text, MOST_BODY_SENT);
  return { body, bodyCut: body.length < text.length };
}

/** A person as the contract sends them. An address too long to send is left out, as F-018 leaves it out of the item. */
function partiesOf(people: readonly SourcePerson[]): CaptureParty[] {
  return people.filter((person) => person.workEmail.length <= MOST_ADDRESS)
    .map((person) => ({ name: person.name.slice(0, MOST_NAME), address: person.workEmail }));
}

/** Whether the mailbox or calendar says the original is gone for this user, rather than failing for a while. */
const isGone = (failure: ConnectorFailureResult): boolean => failure.error.category === "not_found" || failure.error.category === "forbidden";

async function emailRequest(context: SourceContext, reference: string): Promise<ProposalSourceReply> {
  if (!context.mail) return { kind: "unavailable" };
  const read = await context.mail.readSavedMessage(reference);
  if (read.status === "failure") return isGone(read) ? { kind: "source_gone" } : { kind: "unavailable" };
  const message = read.value;
  const [first, ...others] = sourcePeopleOfMessage(message);
  const [sender] = partiesOf([first]);
  if (sender === undefined) return { kind: "unavailable" };
  const recipients = partiesOf(others);
  const { body, bodyCut } = bodyToSend(plainTextOf(message.body));
  return ready({
    sourceKind: "email", subject: message.subject.slice(0, MOST_SUBJECT), from: sender, to: recipients.slice(0, MOST_PARTIES),
    sentAt: new Date(message.sentAt).toISOString(), body, bodyCut,
  }, body);
}

async function meetingRequest(context: SourceContext, reference: string): Promise<ProposalSourceReply> {
  const { reader, now, matchingSwitchedOn, calendar } = context;
  const decision = await currentDecision({ reader, now, switchedOn: matchingSwitchedOn });
  if (decision.status === "failure") return { kind: "failed", failure: decision };
  // Checked before the calendar is read, so an opted-out user's calendar is never touched.
  if (decision.value.state !== "on") return { kind: "opted_out" };
  if (!calendar) return { kind: "unavailable" };

  const read = await calendar.readEvent({ eventRef: reference, optInState: "opted_in" });
  if (read.status === "failure") return isGone(read) ? { kind: "source_gone" } : { kind: "unavailable" };
  const event = read.value;
  const startsAt = instantOf(event.start);
  const endsAt = instantOf(event.end);
  const [first, ...others] = sourcePeopleOfEvent(event);
  const [organiser] = partiesOf([first]);
  if (startsAt === undefined || endsAt === undefined || organiser === undefined) return { kind: "unavailable" };
  const attendees = partiesOf(others);
  const { body, bodyCut } = bodyToSend(plainTextOf(event.body));
  return ready({
    sourceKind: "meeting", subject: event.subject.slice(0, MOST_SUBJECT), organiser, attendees: attendees.slice(0, MOST_PARTIES),
    startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString(), body, bodyCut,
  }, body);
}

/** Reads the item's email or meeting as the user. A note is never read here: the door answers it before this runs. */
export function buildProposalSource(context: SourceContext, sourceType: "email" | "calendar-event", reference: string): Promise<ProposalSourceReply> {
  return sourceType === "email" ? emailRequest(context, reference) : meetingRequest(context, reference);
}
