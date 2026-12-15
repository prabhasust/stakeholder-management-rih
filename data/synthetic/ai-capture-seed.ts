// F-020 T017 (FR-035, FR-036, SYN-SEED-02, SYN-SEED-05, SIM-DAT-10; data-model sections 7 and 10.4): the two things made from
// the AI capture answer key for a mock and for a person who runs a sandbox. First, `captureProposals` of the assistant
// mock's seed (sys-009.json): a scripted reply for each known source, found by its fingerprint. Second, the prompts file:
// the same sources as a request in the shape of the real assistant port. Built by script, never by hand (SYN-SEED-01).
// Generator side only: the mock re-derives a fingerprint from what it receives; it never reads the key (SYN-KEY-06).
import { createHash } from "node:crypto";
import { buildAiCaptureCases, type AiCaptureCase, type AiCaptureInput } from "./ai-capture-cases";
import type { CaptureReply, ScriptedDifference } from "./ai-capture-reply";
import { fingerprintOf, isoInstant, sourceFactsOf, sourcesOfSeeds, type Party, type SourceFacts } from "./ai-capture-source-facts";

// The source reading lives in its own file so the case builder can use it without a circular import.
export { fingerprintOf, isoInstant, sourceFactsOf, sourcesOfSeeds };
export type { Party, SourceFacts };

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
