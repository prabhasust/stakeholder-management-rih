// F-030 (FR-001 to FR-009; data-model sections 3 and 4): reads what one pack needs, as the signed-in user, and builds its "From records"
// lines. Generate, review and export all call this, so a line is made the same way each time and a review can compare it with the seal.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { addDaysTo, canberraDateOf } from "../../../../packages/commitment-rules";
import type { RegisterReader } from "../register/register-reads";
import type { SectionLines, Source } from "./pack-types";
import { historyFromRecordsLines } from "./sections/history-from-records";
import { keyContactLines } from "./sections/key-contacts";
import { approvedPositionLines, currentIssueLines, openCommitmentLines, riskLines } from "./sections/linked-records";
import { pointsToNoteLines } from "./sections/points-to-note";
import { interactionsInFrame, recentInteractionLines } from "./sections/recent-interactions";
import { sourceOf } from "./sections/sources";
import { readSubject, readWorld, type BriefingAsk, type BriefingWorld, type SubjectKind } from "./subject-reads";

export const TIME_FRAMES = ["last-6-weeks", "last-3-months", "last-6-months", "last-12-months", "last-24-months"] as const;
export type TimeFrame = (typeof TIME_FRAMES)[number];
const FRAME_DAYS: Record<TimeFrame, number> = { "last-6-weeks": 42, "last-3-months": 91, "last-6-months": 182, "last-12-months": 365, "last-24-months": 730 };

/** The sections' lines, built from what was read. Relationship history is from records while the AI lines are shut. */
export function sectionLinesOf(world: BriefingWorld): SectionLines {
  const inFrame = interactionsInFrame(world);
  return {
    "relationship-history": historyFromRecordsLines(inFrame),
    "key-contacts": keyContactLines(world),
    "current-issues": currentIssueLines(world),
    "risks": riskLines(world),
    "approved-positions": approvedPositionLines(world),
    "open-commitments": openCommitmentLines(world),
    "recent-interactions": recentInteractionLines(world, inFrame),
    "points-to-note": pointsToNoteLines(world),
  };
}

export const titleOfSubject = (kind: SubjectKind, row: StoredRecord): string =>
  String((kind === "person" ? row.fullName : kind === "organisation" ? row.name : row.title) ?? "").slice(0, 300);

export interface PackInputs {
  subject: StoredRecord;
  title: string;
  subjectSource: Source;
  lines: SectionLines;
  readCapReached: boolean;
  now: Date;
}

/** What a meeting pack is made from: the event's id and subject, and the people its invitees matched (at most 50, T027). */
export interface MeetingAsk { eventId: string; title: string; invitees: StoredRecord[]; timeFrame: TimeFrame; roleIds: string[]; callerOid: string }

/**
 * Reads the world of a meeting: the union over the matched invitees, each record listed once. The meeting has no record of its own, so
 * its place (the source the pack's highest sensitivity and export right start from) is the first matched invitee's; with none matched
 * it is the general level of the network scope, and the pack's sections all say "None recorded" (FR-003).
 * ASSUMPTION: the placeholder source of a meeting with no match carries the caller's own id, so the seal's `drawnOn` holds only ids.
 */
export async function readMeetingPackInputs(reader: RegisterReader, ask: MeetingAsk, now: Date): Promise<PackInputs> {
  const today = canberraDateOf(now);
  const title = ask.title.slice(0, 255);
  const subject: StoredRecord = { id: ask.eventId, version: "" };
  const read: BriefingAsk = { kind: "meeting", id: ask.eventId, from: addDaysTo(today, -FRAME_DAYS[ask.timeFrame]), today, roleIds: ask.roleIds };
  const world = await readWorld(reader, read, subject, ask.invitees);
  const first = ask.invitees[0];
  const subjectSource: Source = first !== undefined ? sourceOf("person", first) : { table: "person", id: ask.callerOid, title, sensitivity: "general", scope: "network" };
  return { subject, title, subjectSource, lines: sectionLinesOf(world), readCapReached: world.readCapReached, now };
}

/** Reads the subject and its world as the user. Undefined when the subject is missing or the user may not open it (the door says 404). */
export async function readPackInputs(
  reader: RegisterReader, ask: { kind: SubjectKind; id: string; timeFrame: TimeFrame; roleIds: string[] }, now: Date,
): Promise<PackInputs | undefined> {
  const subject = await readSubject(reader, ask.kind, ask.id);
  if (subject === undefined) return undefined;
  const today = canberraDateOf(now);
  const read: BriefingAsk = { kind: ask.kind, id: subject.id, from: addDaysTo(today, -FRAME_DAYS[ask.timeFrame]), today, roleIds: ask.roleIds };
  const world = await readWorld(reader, read, subject);
  return { subject, title: titleOfSubject(ask.kind, subject), subjectSource: sourceOf(ask.kind, subject), lines: sectionLinesOf(world), readCapReached: world.readCapReached, now };
}
