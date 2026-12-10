// F-020 T017 (FR-035, FR-036, SYN-SEED-02, SYN-SEED-05, SIM-DAT-10; data-model sections 7 and 10.4): the two things made from
// the AI capture answer key for a mock and for a person who runs a sandbox. First, `captureProposals` of the assistant
// mock's seed (sys-009.json): a scripted reply for each known source, found by its fingerprint. Second, the prompts file:
// the same sources as a request in the shape of the real assistant port. Built by script, never by hand (SYN-SEED-01).
// Generator side only: the mock re-derives a fingerprint from what it receives; it never reads the key (SYN-KEY-06).
import { createHash } from "node:crypto";
import { buildAiCaptureCases, type AiCaptureCase, type AiCaptureInput } from "./ai-capture-cases";
import type { CaptureReply, ScriptedDifference } from "./ai-capture-reply";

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

export interface CaptureProposalEntry {
  caseId: string;
  sourceFingerprint: string;
  sourceKind: "email" | "meeting";
  reply: CaptureReply;
  scriptedDifference: ScriptedDifference;
  extraActivities: Array<{ kind: string; plantId: string }>;
}

export interface CapturePrompt { caseId: string; keyReference: string; sourceFingerprint: string; request: Record<string, unknown> }

/** The version of the instruction text the assistant is sent. ASSUMPTION: the file itself arrives at T025. */
export const INSTRUCTIONS_VERSION = "1.0.0";
const ALL_FIELDS = ["summary", "sentiment", "topics", "people", "organisations", "roles", "deadlines"];
const TRAP_ACTIVITY_KINDS = ["action-activity", "write-refused-event", "extra-property", "link-message"];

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

function sourceOfCase(entry: AiCaptureCase, input: AiCaptureInput): SourceFacts {
  const reference = entry.items[0]?.reference;
  const source = reference === undefined ? undefined : input.sources?.get(reference);
  if (!source) throw new Error(`pack-check-failed ai-capture-source-not-in-seeds ${entry.caseId}`);
  return source;
}

/** The cases that have a message or a meeting (a pasted note is not sent to the assistant: FR-004). */
const withSource = (entry: AiCaptureCase): boolean => entry.sourceKind !== "note";

function extraActivitiesOf(entry: AiCaptureCase, trapIndex: number): CaptureProposalEntry["extraActivities"] {
  if (!entry.flags.includes("injection-trap")) return [];
  return [{ kind: TRAP_ACTIVITY_KINDS[trapIndex % TRAP_ACTIVITY_KINDS.length], plantId: entry.plantIds[0] }];
}

/** The `captureProposals` of sys-009.json: one entry for each distinct source, in the key's own order. */
export function deriveCaptureProposals(key: { cases: ReadonlyArray<{ caseId: string }> }, input: AiCaptureInput): CaptureProposalEntry[] {
  const keyed = new Set(key.cases.map((entry) => entry.caseId));
  const cases = buildAiCaptureCases(input).filter((entry) => withSource(entry) && keyed.has(entry.caseId));
  const seen = new Set<string>();
  let trapIndex = 0;
  return cases.flatMap((entry) => {
    const source = sourceOfCase(entry, input);
    const sourceFingerprint = fingerprintOf(source);
    // A source two users hold (CAP-C38) is one entry: the mock answers by source, not by user.
    if (seen.has(sourceFingerprint)) return [];
    seen.add(sourceFingerprint);
    const extra = extraActivitiesOf(entry, trapIndex);
    if (extra.length > 0) trapIndex += 1;
    return [{ caseId: entry.caseId, sourceFingerprint, sourceKind: source.kind, reply: entry.reply, scriptedDifference: entry.difference, extraActivities: extra }];
  });
}

/** A version-4 shaped id made from a text, so two builds give the same request identifier. */
function uuidOf(text: string): string {
  const hex = createHash("sha256").update(text).digest("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-a${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}

/** The request of data-model section 7 for one source. */
function requestOf(entry: AiCaptureCase, source: SourceFacts): Record<string, unknown> {
  const common = {
    requestIdentifier: uuidOf(`ai-capture-prompt ${entry.caseId}`), sourceKind: source.kind, requestedFields: ALL_FIELDS, subject: source.subject.slice(0, 255),
    body: source.body.slice(0, 32000), bodyCut: source.body.length > 32000, instructionsVersion: INSTRUCTIONS_VERSION,
  };
  if (source.kind === "email") return { ...common, from: source.party, to: source.others.slice(0, 25), sentAt: source.time };
  return { ...common, organiser: source.party, attendees: source.others.slice(0, 25), startsAt: source.time, endsAt: source.endsAt };
}

/** The sandbox prompts: every case with a source, in the key's order, naming the key entry it came from. */
export function deriveCapturePrompts(key: { cases: ReadonlyArray<{ caseId: string }> }, input: AiCaptureInput): CapturePrompt[] {
  const keyed = new Set(key.cases.map((entry) => entry.caseId));
  return buildAiCaptureCases(input).filter((entry) => withSource(entry) && keyed.has(entry.caseId)).map((entry) => {
    const source = sourceOfCase(entry, input);
    return { caseId: entry.caseId, keyReference: entry.caseId, sourceFingerprint: fingerprintOf(source), request: requestOf(entry, source) };
  });
}
