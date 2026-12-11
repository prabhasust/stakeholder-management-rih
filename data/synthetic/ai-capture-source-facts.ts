// F-020 T017 (FR-035, SIM-DAT-07; data-model section 10.4): what a mail or calendar seed record says about one source, and
// the fingerprint a mock uses to recognise it. Kept apart from the case builder and the seed deriver because both of them
// read it: one file that imports the other would be a circular dependency (mock-boundary T-13).
import { createHash } from "node:crypto";

export interface Party { name: string; address: string }

/** What a source looks like as the mail or calendar seed holds it: enough to fingerprint it and to ask about it. */
export interface SourceFacts {
  kind: "email" | "meeting";
  subject: string;
  /** The sender, or the organiser. */
  party: Party;
  /** The recipients, or the attendees. */
  others: Party[];
  /** The time the source was sent or starts, as an ISO instant. */
  time: string;
  endsAt?: string;
  body: string;
}

/** A Graph time with or without its zone, as an ISO instant. The mock does the same before it fingerprints. */
export const isoInstant = (value: string): string => new Date(/[zZ]|[+-]\d\d:\d\d$/.test(value) ? value : `${value}Z`).toISOString();

/** SIM-DAT-07 and data-model section 10.4: how a mock recognises a known source. */
export function fingerprintOf(source: Pick<SourceFacts, "kind" | "subject" | "time"> & { party: Party }): string {
  return createHash("sha256").update(`${source.kind}\n${source.subject}\n${source.party.address}\n${isoInstant(source.time)}`).digest("hex");
}

type GraphParty = { emailAddress: Party };
const partyOf = (value: GraphParty): Party => ({ name: value.emailAddress.name, address: value.emailAddress.address });

/** Reads a mail seed record or a calendar seed record in Graph form. */
export function sourceFactsOf(record: Record<string, unknown>): SourceFacts {
  const form = record as unknown as GraphForm;
  if (form.start !== undefined) {
    return {
      kind: "meeting", subject: form.subject, party: partyOf(form.organizer!), others: (form.attendees ?? []).map(partyOf),
      time: isoInstant(form.start.dateTime), endsAt: isoInstant(form.end!.dateTime), body: form.body.content,
    };
  }
  return {
    kind: "email", subject: form.subject, party: partyOf(form.from!), others: (form.toRecipients ?? []).map(partyOf),
    time: isoInstant(form.sentDateTime!), body: form.body.content,
  };
}

/** The parts of a Graph message or event this reads (mail-forms.ts, calendar-forms.ts). */
interface GraphForm {
  subject: string;
  body: { content: string };
  from?: GraphParty; toRecipients?: GraphParty[]; sentDateTime?: string;
  organizer?: GraphParty; attendees?: GraphParty[]; start?: { dateTime: string }; end?: { dateTime: string };
}

/** Every source of the mail and calendar seeds, by the Graph id a capture item's source reference holds. */
export function sourcesOfSeeds(records: ReadonlyArray<{ realInterfaceForm: Record<string, unknown> }>): Map<string, SourceFacts> {
  // A fault fixture (a duplicate or a malformed record) has no sender or organiser: it is not a source.
  const sources = records.filter(({ realInterfaceForm: form }) => (form.from ?? form.organizer) !== undefined);
  return new Map(sources.map((record) => [String(record.realInterfaceForm.id), sourceFactsOf(record.realInterfaceForm)]));
}
